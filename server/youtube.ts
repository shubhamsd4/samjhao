import type { Moment, Source } from '../shared/types.ts';
import { canHear, hearVideo } from './heard-video.ts';

export function videoId(link: string): string | null {
  try {
    const u = new URL(/^https?:/i.test(link.trim()) ? link.trim() : 'https://' + link.trim());
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    const id = host === 'youtu.be' ? u.pathname.slice(1).split('/')[0]
      : host === 'youtube.com' || host === 'youtube-nocookie.com' ? u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/]+)/)?.[1] : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}

/** Joins caption fragments into sentence-sized moments that can be quoted and played. */
export function toMoments(events: { start: number; end: number; text: string }[], sourceId: string): Moment[] {
  const out: Moment[] = [];
  let cur: { start: number; end: number; text: string } | null = null;
  const push = () => { if (cur?.text) out.push({ id: `${sourceId}m${out.length + 1}`, ...cur }); cur = null; };
  for (const e of events) {
    const text = e.text.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    if (cur && e.start - cur.end > 3) push();
    cur = cur ? { start: cur.start, end: Math.max(cur.end, e.end), text: `${cur.text} ${text}` } : { start: e.start, end: e.end, text };
    const long = cur.end - cur.start;
    if ((/[.?!।]["”’]?$/.test(text) && long >= 6) || long >= 16) push();
  }
  push();
  return out;
}

const AGENT = 'com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip';

const source = (id: string, sourceId: string, name: string, events: { start: number; end: number; text: string }[]): Source => {
  const moments = toMoments(events, sourceId);
  if (moments.length < 3) throw new Final('This video has too little speech to teach from. Try another one.');
  return { id: sourceId, kind: 'video', name, pages: [], moments, videoId: id };
};
const heard = async (id: string, sourceId: string) => { const v = await hearVideo(id); return source(id, sourceId, v.title, v.said); };

const PRIVATE = 'This video is private or can’t be opened.';
/** What YouTube says when it is the video, and not the server asking for it. The wording for servers changes, so everything else is taken for that. */
const GONE = /\bprivate\b|removed|terminated|deleted|no longer available/i;

export async function readVideo(id: string, sourceId: string): Promise<Source> {
  let why: Error;
  try { return await captions(id, sourceId); } catch (e) { why = e as Error; }
  if (why instanceof Final) throw why;
  console.error(`YouTube ${id}: ${why.message}`);
  // Google's own model may open any public video, and says so when it is not public.
  if (canHear()) return heard(id, sourceId);
  throw why instanceof NoWords ? why : new Error('YouTube videos can’t be read here right now. Type the topic or add a PDF, and the lesson starts from that.');
}
/** True of the video itself, so there is no other way to read it. */
class Final extends Error {}
class NoWords extends Error {}

async function captions(id: string, sourceId: string): Promise<Source> {
  const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': AGENT }, signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({ videoId: id, context: { client: { clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 30, hl: 'en' } } }),
  });
  if (!res.ok) throw new Error(`answered ${res.status}`);
  const data = await res.json() as any, play = data.playabilityStatus;
  if (play?.status !== 'OK') {
    const reason = `${play?.reason ?? ''} ${play?.messages?.join(' ') ?? ''}`.trim();
    if (GONE.test(reason)) throw new Final(PRIVATE);
    throw new Error(`${play?.status ?? 'no status'}: ${reason || 'no reason'}`);
  }
  const tracks: any[] = data.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  // Best first: written captions in the language that was spoken, then automatic ones, then anything.
  const spoken = tracks.find((t) => t.kind === 'asr')?.languageCode?.split('-')[0];
  const rank = (t: any) => (t.kind === 'asr' ? 1 : 2) + (spoken && t.languageCode.startsWith(spoken) ? 4 : 0) + (/^en/.test(t.languageCode) ? 1.5 : /^hi/.test(t.languageCode) ? 1 : 0);
  const track = tracks.sort((a, b) => rank(b) - rank(a))[0];
  if (!track) throw new NoWords('This video has no captions, so there is nothing to teach from. Try another one.');
  const url = new URL(track.baseUrl);
  if (!url.hostname.endsWith('.youtube.com')) throw new Error('This video’s captions can’t be read.');
  url.searchParams.set('fmt', 'json3');
  const caps = await (await fetch(url, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(20_000) })).json() as any;
  const events = (caps.events ?? []).filter((e: any) => e.segs).map((e: any) => ({
    start: e.tStartMs / 1000, end: (e.tStartMs + (e.dDurationMs ?? 2000)) / 1000, text: e.segs.map((s: any) => s.utf8).join(''),
  }));
  // Automatic captions overlap on screen; end each one where the next begins.
  events.forEach((e: any, i: number) => { if (events[i + 1]) e.end = Math.min(e.end, Math.max(e.start + 0.2, events[i + 1].start)); });
  if (!events.length) throw new Error('its captions came back empty');
  return source(id, sourceId, data.videoDetails?.title ?? 'YouTube video', events);
}
