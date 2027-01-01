import { guard, record } from './budget.ts';
import { ours } from './env.ts';

// YouTube gives its captions to people, not to servers, so online a video is read through Google's own Gemini API, which may open any public one.
// Each model allows 15 requests a minute without paying, so there are few pieces, and a second model for when the first is full.
const FIRST = 'gemini-3.5-flash-lite', SECOND = 'gemini-3.1-flash-lite', PRICE = { in: 0.3, out: 2.5 }; // dollars per million tokens, the dearer of the two
const MAX = 2 * 3600, PIECE = 240, PIECES = 6;
const HEARD_PER_SECOND = 32; // tokens of sound
const BUSY = 'This video could not be read just now. Try again in a minute.';

export interface Said { start: number; end: number; text: string }
export const canHear = () => !!ours('GEMINI_API_KEY');

/** Pieces that are read at the same time. A long video gets longer pieces, not more of them. */
export function pieces(length: number): [number, number][] {
  const n = Math.min(PIECES, Math.max(1, Math.ceil(length / PIECE))), each = Math.ceil(length / n);
  return Array.from({ length: n }, (_, i): [number, number] => [i * each, Math.min(length, (i + 1) * each)]).filter(([a, b]) => b > a);
}

const seconds = (at: string) => (/^\d+(:\d{1,2}){1,2}$/.test(at) ? at.split(':').reduce((n, x) => n * 60 + Number(x), 0) : NaN);
/** Only the start of a sentence is known. It ends where the next one begins, or sooner when it is short. */
export function timed(rows: { at: string; text: string }[], from: number, to: number): Said[] {
  const said = rows.map((r) => ({ start: seconds(r.at), text: r.text.trim() })).filter((r) => r.text && r.start >= from - 1 && r.start <= to + 1).sort((a, b) => a.start - b.start);
  return said.map((r, i) => ({ ...r, end: Math.max(r.start + 0.5, Math.min(said[i + 1]?.start ?? to, r.start + Math.max(2, r.text.split(/\s+/).length * 0.7))) }));
}

/** Worth asking again, after this many seconds. */
class Later extends Error { constructor(readonly wait: number, why: string) { super(why); } }

async function ask(what: 'countTokens' | 'generateContent', model: string, body: object): Promise<any> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:${what}`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': ours('GEMINI_API_KEY') }, body: JSON.stringify(body), signal: AbortSignal.timeout(75_000),
  }).catch((e: Error) => { throw new Later(1, e.message); });
  if (res.ok) return res.json();
  const why = await res.text();
  if (res.status === 429 || res.status >= 500) throw new Later(Number(why.match(/"retryDelay":\s*"([\d.]+)s"/)?.[1] ?? 2), `${res.status} ${why.match(/"quotaId":\s*"([^"]+)"/)?.[1] ?? ''}`);
  console.error(`Gemini ${what}: ${res.status} ${why.slice(0, 300)}`);
  throw new Error(res.status === 400 || res.status === 403 || res.status === 404 ? 'This video can’t be opened. It has to be public.' : BUSY);
}
/** The other model is asked at once when one is full or gives nothing usable. After that it waits as long as Google says, up to half a minute. */
async function trying<T>(f: (model: string) => Promise<T>): Promise<T> {
  let wait = 0;
  for (const [i, model] of [FIRST, SECOND, FIRST, SECOND].entries()) {
    if (i === 2) await new Promise((r) => setTimeout(r, Math.min(30, wait + 1) * 1000));
    try { return await f(model); } catch (e) {
      if (!(e instanceof Later)) throw e;
      console.error(`Gemini ${model}: ${e.message}`);
      wait = Math.max(wait, e.wait);
    }
  }
  throw new Error(BUSY);
}

async function piece(uri: string, from: number, to: number, model: string): Promise<Said[]> {
  const r = await ask('generateContent', model, {
    contents: [{ parts: [
      { fileData: { fileUri: uri }, videoMetadata: { startOffset: `${from}s`, endOffset: `${to}s`, fps: 0.1 } },
      { text: 'Transcribe everything that is said, word for word, in the language and script it is spoken in. One item per sentence. at: when the sentence starts, as MM:SS in the video. If nobody speaks, give an empty list.' },
    ] }],
    generationConfig: {
      mediaResolution: 'MEDIA_RESOLUTION_LOW', responseMimeType: 'application/json',
      responseSchema: { type: 'ARRAY', items: { type: 'OBJECT', properties: { at: { type: 'STRING' }, text: { type: 'STRING' } }, required: ['at', 'text'] } },
    },
  });
  const u = r.usageMetadata ?? {};
  record('gemini:video', { usd: ((u.promptTokenCount ?? 0) * PRICE.in + ((u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0)) * PRICE.out) / 1e6 });
  const end = r.candidates?.[0];
  if (end?.finishReason !== 'STOP') throw new Later(1, `stopped: ${end?.finishReason ?? r.promptFeedback?.blockReason}`);
  const rows = JSON.parse(end.content?.parts?.map((p: any) => p.text ?? '').join('') || '[]') as { at: string; text: string }[], said = timed(rows, from, to);
  // Words with impossible times were made up, which happens when nobody speaks.
  if (rows.length && !said.length) console.error(`Gemini ${model}: times outside ${from}-${to}`);
  return said;
}

/** What is said in a public video, and when. */
export async function hearVideo(id: string): Promise<{ title: string; said: Said[] }> {
  const uri = `https://www.youtube.com/watch?v=${id}`;
  const [about, size] = await Promise.all([
    fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(uri)}`, { signal: AbortSignal.timeout(20_000) })
      .then(async (r) => (r.ok ? ((await r.json()) as { title?: string }) : null)).catch(() => null), // read at once: its time limit also ends an answer that is still waiting to be read
    trying((m) => ask('countTokens', m, { contents: [{ parts: [{ fileData: { fileUri: uri } }] }] })),
  ]);
  // YouTube may refuse a server this too. Whether the video is public was just settled by Google's model, so only its name is missing.
  if (!about) console.error(`YouTube ${id}: gave no title`);
  const length = Math.floor((size.promptTokensDetails?.find((d: any) => d.modality === 'AUDIO')?.tokenCount ?? 0) / HEARD_PER_SECOND);
  if (!length) throw new Error('This video has no sound, so there is nothing to teach from. Try another one.');
  if (length > MAX) throw new Error('This video is longer than 2 hours. Try a shorter one.');
  guard(0.01 + length * 0.00005);
  const said = await Promise.all(pieces(length).map(([a, b]) => trying((m) => piece(uri, a, b, m))));
  return { title: about?.title ?? 'YouTube video', said: said.flat() };
}
