import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { DATA, env } from './env.ts';
import { guard, record } from './budget.ts';
import { step } from './smith.ts';
import { net, unreached } from './net.ts';
import { voiceOf } from '../shared/teachers.ts';
import { language, spokenIn, type Lang } from '../shared/languages.ts';
import type { Block, Box, Page } from '../shared/types.ts';

const BASE = 'https://api.sarvam.ai';
export const sarvamKey = () => env('SARVAM_API_KEY');
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `patience` is how long to wait for a reply to start. Live answers use a short one and try again. */
export async function call(url: string, init: RequestInit, tries = 4, patience = 90_000): Promise<Response> {
  let waited = false;
  for (let n = 1; ; n++) {
    let res: Response | undefined, failure: unknown;
    try {
      res = await fetch(BASE + url, { ...init, headers: { 'api-subscription-key': sarvamKey(), ...init.headers }, signal: AbortSignal.timeout(patience) });
      if (res.ok) return res;
    } catch (e) { failure = e; }
    const retry = !res || res.status === 429 || res.status >= 500;
    if (!retry || n >= tries) {
      if (res) throw new Error(`Sarvam ${url} answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
      // There is no way out just now. It is asked again once there is.
      if (!waited && tries > 1 && unreached(failure)) { waited = true; n = 0; await net.open(60_000); continue; }
      throw failure;
    }
    await res?.body?.cancel();
    console.warn(`Sarvam ${url}: ${res?.status ?? 'no answer'}, trying again`);
    await wait(res?.status === 429 ? 1500 * n : 300 * 2 ** n);
  }
}

export const json = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

export interface Ask { system: string; user: string; schema: object; maxTokens?: number; model?: string; label?: string; temperature?: number }

/**
 * Asks Sarvam 105B for JSON that follows a schema.
 * Thinking stays off: with a schema it returns placeholders ("...") or runs on until max_tokens.
 */
export const chat = <T>(a: Ask): Promise<T> => step(a.label ?? 'chat', { kind: 'llm', by: 'sarvam', model: a.model ?? 'sarvam-105b', in: asked(a) }, async (end) => {
  const model = a.model ?? 'sarvam-105b';
  let last = '';
  end.inr = 0; end.tokens = { in: 0, out: 0, read: 0 };
  for (let n = 0; n < 3; n++) {
    guard();
    const res = await call('/v2/chat/completions', json({
      model, max_tokens: a.maxTokens ?? 4000, temperature: (a.temperature ?? 0.3) + n * 0.2,
      reasoning_effort: 'none',
      response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema: a.schema } },
      messages: [{ role: 'system', content: a.system }, { role: 'user', content: a.user }],
    }));
    const out = await res.json() as any;
    const u = out.usage ?? {}, cached = u.prompt_tokens_details?.cached_tokens ?? 0;
    const inr = ((u.prompt_tokens - cached) * 10 + cached * 0.25 + u.completion_tokens * 25) / 1e6;
    record(`sarvam:${a.label ?? 'chat'}`, { inr });
    last = out.choices?.[0]?.message?.content ?? '';
    // Every try costs, so they are added up.
    end.inr! += inr; end.tokens!.in += u.prompt_tokens ?? 0; end.tokens!.out += u.completion_tokens ?? 0; end.tokens!.read! += cached;
    end.out = answered(last);
    try { return JSON.parse(last) as T; } catch { /* cut off or malformed: ask again */ }
  }
  throw new Error(`Sarvam did not return usable JSON (${a.label}): ${last.slice(0, 120)}`);
});

const asked = (a: Omit<Ask, 'schema'>) => ({ messages: [{ role: 'system', content: a.system }, { role: 'user', content: a.user }] });
const answered = (text: string) => ({ messages: [{ role: 'assistant', content: text }] });

/** Streams a plain-text reply, one finished line at a time. Quicker and steadier than a schema for live answers. */
export const lines = (a: Omit<Ask, 'schema'>, onLine: (line: string) => void): Promise<void> => step(a.label ?? 'lines', { kind: 'llm', by: 'sarvam', model: 'sarvam-105b', in: asked(a) }, async (end) => {
  guard();
  const res = await call('/v2/chat/completions', json({
    model: 'sarvam-105b', max_tokens: a.maxTokens ?? 600, temperature: a.temperature ?? 0.2, reasoning_effort: 'none', stream: true, stream_options: { include_usage: true },
    messages: [{ role: 'system', content: a.system }, { role: 'user', content: a.user }],
  }), 3, 20_000);
  const text = new TextDecoder();
  let wire = '', row = '', got = 0, whole = '', usage: any;
  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    wire += text.decode(chunk, { stream: true });
    const events = wire.split('\n');
    wire = events.pop()!;
    for (const e of events) {
      if (!e.startsWith('data:') || e.includes('[DONE]')) continue;
      const d = JSON.parse(e.slice(5));
      usage = d.usage ?? usage;
      const piece = d.choices?.[0]?.delta?.content ?? '';
      if (piece) end.first?.();
      got += piece.length; whole += piece;
      row += piece;
      const rows = row.split('\n');
      row = rows.pop()!;
      rows.forEach((r) => r.trim() && onLine(r.trim()));
    }
  }
  if (row.trim()) onLine(row.trim());
  const inTokens = usage?.prompt_tokens ?? (a.system.length + a.user.length) / 3, outTokens = usage?.completion_tokens ?? got / 2;
  end.inr = (inTokens * 10 + outTokens * 25) / 1e6; end.tokens = { in: Math.round(inTokens), out: Math.round(outTokens) }; end.out = answered(whole);
  record(`sarvam:${a.label ?? 'lines'}`, { inr: end.inr });
});

/** A line that is being spoken into being: whoever needs it can read along from the start. */
interface Live { chunks: Buffer[]; done: boolean; error?: Error; wake: Set<() => void> }
const live = new Map<string, Live>();
const clipAt = (key: string) => path.join(DATA, 'speech', key + '.mp3');

/** Starts making the speech for a line, unless it is on disk or already being made. Returns its key. Each line is only paid for once. */
export function startSpeech(text: string, lang: string, who?: string): string {
  lang = spokenIn(text, language(lang).id);
  const l = language(lang), v = voiceOf(l.id, who);
  const key = createHash('sha256').update([v.speaker, v.pace, v.pitch, l.tts, text].join('|')).digest('hex').slice(0, 32), file = clipAt(key);
  if (live.has(key) || fs.existsSync(file)) return key;
  guard();
  const at: Live = { chunks: [], done: false, wake: new Set() };
  live.set(key, at);
  const tell = () => { const w = [...at.wake]; at.wake.clear(); w.forEach((f) => f()); };
  step('voice', { kind: 'llm', by: 'sarvam', model: 'bulbul:v4-flash', in: { text } }, async (end) => {
    const res = await call('/text-to-speech/stream', json({
      model: 'bulbul:v4-flash', text: text.slice(0, 2400), language_code: l.tts, speaker: v.speaker, pace: v.pace, ...(v.pitch ? { pitch: v.pitch } : {}),
      speech_sample_rate: 24000, output_audio_codec: 'mp3', output_audio_bitrate: '64k', enable_preprocessing: true,
    }));
    for await (const b of res.body as unknown as AsyncIterable<Uint8Array>) { end.first?.(); at.chunks.push(Buffer.from(b)); tell(); }
    end.inr = (text.length / 1000) * 2;
    record('sarvam:speech', { inr: end.inr });
    if (!at.chunks.length) throw new Error('No speech came back.');
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    await fs.promises.writeFile(file + '.part' + process.pid, Buffer.concat(at.chunks));
    await fs.promises.rename(file + '.part' + process.pid, file);
  }).catch((e) => { at.error = e; console.error('speech:', e.message); }).finally(() => { at.done = true; live.delete(key); tell(); });
  return key;
}
/** The speech for a key, piece by piece as it is made. Null when there is no such line. */
export function readSpeech(key: string): AsyncGenerator<Buffer> | null {
  const at = live.get(key);
  if (!at) return fs.existsSync(clipAt(key)) ? (async function* () { yield await fs.promises.readFile(clipAt(key)); })() : null;
  return (async function* () {
    for (let k = 0; ; ) {
      while (k < at.chunks.length) yield at.chunks[k++];
      if (at.error) throw at.error;
      if (at.done) return;
      await new Promise<void>((r) => at.wake.add(r));
    }
  })();
}
/** The whole speech for one line. Speed is changed in the browser. */
export async function speech(text: string, lang: string, who?: string): Promise<Buffer> {
  const all: Buffer[] = [];
  for await (const b of readSpeech(startSpeech(text, lang, who))!) all.push(b);
  return Buffer.concat(all);
}

export type Question = { type: 'noul'; instructions: string } | { type: 'choice'; instructions: string; criteria: Record<string, string> };
/** Quick decisions about a text, with a probability for each: yes/no questions, or one choice out of several. */
export const prism = (state: string, questions: Record<string, Question>): Promise<Record<string, any>> => step('prism', { kind: 'llm', by: 'sarvam', model: 'sarvam-prism', in: { state, questions } }, async (end) => {
  guard();
  const res = await call('/v2/systemone', json({ model: 'sarvam-prism', state, questions }), 3, 6000);
  const out = await res.json() as any;
  end.inr = (out.usage.input_tokens * 4) / 1e6; end.tokens = { in: out.usage.input_tokens, out: 0 }; end.out = { answers: out.answers };
  record('sarvam:prism', { inr: end.inr });
  return out.answers;
});

export type Seen = Question | { type: 'score'; instructions: string; criteria: string[] };
/** The same quick decisions about a text and pictures together. A late answer is of no use here, so it is tried only once. */
/** A glance that takes longer than this is about a moment that has passed. The next one is worth more than waiting for it. */
const SEEN_LATE = 2500;
/** Most answers are there by now. Now and then one takes many times as long for no reason of its own, so then the same is asked once more, and whichever comes first counts. */
const SEEN_SLOW = 650;
/** The first good answer of one or two tries. It fails only when both do. */
export function soonest<T>(ask: () => Promise<T>, slow: number, again: () => void = () => {}): Promise<T> {
  return new Promise((ok, no) => {
    let open = 0, more = true;
    const go = () => { open++; ask().then((x) => { more = false; clearTimeout(t); ok(x); }, (e) => { open--; if (more) next(); else if (!open) no(e); }); };
    const next = () => { if (!more) return; more = false; clearTimeout(t); again(); go(); }, t = setTimeout(next, slow);
    go();
  });
}
export const clef = (state: string, images: string[], questions: Record<string, Seen>): Promise<Record<string, any>> => step('clef', { kind: 'llm', by: 'sarvam', model: 'clef', in: { state, questions, images: images.length } }, async (end) => {
  guard();
  const body = json({ model: 'clef', state, images: images.map((x) => `data:image/jpeg;base64,${x}`), questions }), one = async () => (await call('/v2/systemone', body, 1, SEEN_LATE)).json() as Promise<any>;
  let sent = 1;
  const out = await soonest(one, SEEN_SLOW, () => { sent++; });
  // One that was overtaken is paid for as well.
  end.inr = (sent * out.usage.input_tokens * 20) / 1e6; end.tokens = { in: out.usage.input_tokens, out: 0 }; end.out = { answers: out.answers };
  record('sarvam:clef', { inr: end.inr });
  return out.answers;
});

const DONE = new Set(['completed', 'partially_completed', 'failed', 'rejected']);
const MAX_PER_JOB = 20;

async function parseChunk(bytes: Uint8Array, lang: string): Promise<any[]> {
  guard(0.15);
  const form = new FormData();
  form.append('file', new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'part.pdf');
  if (lang) form.append('language', lang);
  form.append('output_format', 'json');
  const job = await (await call('/doc-ai/v1/job/parse', { method: 'POST', body: form })).json() as any;
  const until = Date.now() + 240_000;
  let st: any;
  do {
    if (Date.now() > until) throw new Error('Reading this PDF took too long. Try a shorter one.');
    await wait(900);
    st = await (await call(`/doc-ai/v1/job/${job.job_id}/status`, {})).json();
  } while (!DONE.has(st.status));
  record('sarvam:parse', { inr: 0.5 * (st.usage?.pages_processed ?? 0) });
  if (st.status === 'failed' || st.status === 'rejected') throw new Error('Sarvam could not read this PDF.');
  const res = await (await call(`/doc-ai/v1/job/${job.job_id}/results`, {})).json() as any;
  return res.documents?.[0]?.pages ?? [];
}

const plain = (s: string) => s.replace(/<\/t[dh]>\s*<t[dh][^>]*>/g, ' | ').replace(/<\/tr>/g, ' ; ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const HIDDEN = new Set(['page-number', 'header', 'footer', 'folio', 'advertisement']);

interface Cut { total: number; /** Null means the whole file. */ parts: { from: number; bytes: Uint8Array | null }[] }
let splitting: Promise<unknown> = Promise.resolve();
/** One file at a time, because each needs a lot of memory. A file that takes longer than `ms` is damaged. */
export function split(bytes: Uint8Array, most: number, ms = 30_000): Promise<Cut> {
  const mine = splitting.then(() => new Promise<Cut>((done, fail) => {
    const w = new Worker(new URL('./split.mjs', import.meta.url), { workerData: { bytes, most, each: MAX_PER_JOB }, execArgv: [], env: {}, resourceLimits: { maxOldGenerationSizeMb: 256 } });
    let first = true;
    // Only what happens first counts: ending the thread is itself an exit.
    const over = (f: () => void) => { if (!first) return; first = false; clearTimeout(t); void w.terminate().then(f, f); };
    const t = setTimeout(() => over(() => fail(new Error('The PDF could not be cut into parts in time.'))), ms);
    w.once('message', (c: Cut) => over(() => done(c))); w.once('error', (e) => over(() => fail(e))); w.once('exit', () => over(() => fail(new Error('The PDF could not be opened.'))));
  }));
  splitting = mine.catch(() => {});
  return mine;
}

export async function readPdf(bytes: Uint8Array, sourceId: string, maxPages: number): Promise<{ pages: Page[]; total: number }> {
  const { total, parts: cuts } = await split(bytes, maxPages);
  const parts = await Promise.all(cuts.map(async ({ from, bytes: part }) => {
    const chunk = part ?? bytes;
    return (await parseChunk(chunk, '')).map((p) => ({ ...p, page_num: p.page_num + from }));
  }));
  const all = parts.flat().sort((a, b) => a.page_num - b.page_num).map((p): Page => {
    const blocks = [...(p.blocks ?? [])].sort((a: any, b: any) => a.reading_order - b.reading_order);
    const printed = blocks.find((b: any) => b.layout_tag === 'page-number' && /^\s*\d{1,4}\s*$/.test(b.text));
    return {
      num: p.page_num, label: printed ? printed.text.trim() : '', ratio: p.image_height / p.image_width || 1.414,
      blocks: blocks.filter((b: any) => !HIDDEN.has(b.layout_tag) && b.text?.trim() && b.bbox_norm)
        .map((b: any, i: number): Block => ({ id: `${sourceId}p${p.page_num}b${i + 1}`, tag: b.layout_tag, text: plain(b.text), box: b.bbox_norm as Box })),
    };
  });
  return { pages: labelPages(all), total };
}

/** Uses the page numbers printed in the book when they agree with each other, and the file's own count when they don't. */
export function labelPages(pages: Page[]): Page[] {
  const gaps = new Set(pages.filter((p) => p.label).map((p) => Number(p.label) - p.num));
  const gap = gaps.size === 1 ? [...gaps][0] : 0;
  return pages.map((p) => ({ ...p, label: String(p.num + Math.max(gap, 0)) }));
}

const RATE = 16000;
/** Cuts a recording into parts of at most 28 seconds, each at the quietest moment nearby, so no word is split. */
export function cutAtQuiet(pcm: Int16Array, rate = RATE): [number, number][] {
  const out: [number, number][] = [], win = rate / 10;
  for (let from = 0; from < pcm.length;) {
    if (pcm.length - from <= 28 * rate) { out.push([from, pcm.length]); break; }
    // The last part is never left so short that nothing can be heard in it.
    let best = Infinity, at = from + 28 * rate;
    const latest = Math.min(from + 28 * rate, pcm.length - 5 * rate);
    for (let w = from + 16 * rate; w + 2 * win <= latest; w += win) {
      let sum = 0;
      for (let i = w; i < w + 2 * win; i++) sum += Math.abs(pcm[i]);
      if (sum < best) { best = sum; at = w + win; }
    }
    out.push([from, at]);
    from = at;
  }
  return out;
}
export function wav(pcm: Int16Array, rate = RATE): Buffer {
  const h = Buffer.alloc(44), n = pcm.byteLength;
  h.write('RIFF', 0); h.writeUInt32LE(36 + n, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n, 40);
  return Buffer.concat([h, Buffer.from(pcm.buffer, pcm.byteOffset, n)]);
}

/** Two or three sentences at a time, with the time shared out by length. */
export function timed(text: string, start: number, end: number): { start: number; end: number; text: string }[] {
  const bits = text.trim().split(/(?<=[.?!।])\s+/).filter(Boolean), groups: string[] = [];
  for (const x of bits) { if (groups.length && (groups.at(-1)! + x).length < 160) groups[groups.length - 1] += ' ' + x; else groups.push(x); }
  let at = start; const per = (end - start) / Math.max(1, groups.join('').length);
  return groups.map((t) => { const from = at; at += t.length * per; return { start: from, end: at, text: t }; });
}

/** What someone said to the chat box, as they would have typed it: no "um", and only the corrected version. Up to 30 seconds. Nothing heard comes back empty. */
export const dictate = (clip: Blob, lang: Lang): Promise<string> => step('dictate', { kind: 'tool', by: 'sarvam', model: 'dictate-v1', in: { lang, bytes: clip.size } }, async (end) => {
  guard(0.01);
  const { stt, sttMode } = language(lang), form = new FormData();
  form.append('file', clip, 'said'); form.append('language_code', stt); form.append('mode', sttMode);
  form.append('style', JSON.stringify({ rules: 'The speaker is telling a tutor what they want to learn. When they correct themselves, write only what they settled on, and leave out what they took back and the words they took it back with. Keep everything else as they said it, in the same language. Do not answer it.' }));
  // When it can't be tidied, the plain words come back.
  const out = await (await call('/v2/dictate', { method: 'POST', body: form }, 2, 25_000)).json() as { text: string; degraded: string | null; usage?: { audio_duration_s: number } };
  end.inr = ((out.usage?.audio_duration_s ?? 0) / 60) * 0.5; record('sarvam:dictate', { inr: end.inr });
  const text = out.text.replace(/\s+/g, ' ').trim();
  end.out = { text };
  return text;
});

/** Turns a person's recording into text with times. The language is recognised by itself. */
export async function hearRecording(pcm: Int16Array): Promise<{ start: number; end: number; text: string }[]> {
  const parts = cutAtQuiet(pcm), out: { start: number; end: number; text: string }[][] = [];
  guard((parts.length * 0.5 * 0.49) / 85 + 0.01);
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let i = next++; i < parts.length; i = next++) {
      const [a, b] = parts[i], form = new FormData();
      form.append('file', new Blob([wav(pcm.slice(a, b)) as BlobPart], { type: 'audio/wav' }), 'part.wav');
      form.append('model', 'saaras:v4'); form.append('mode', 'transcribe'); form.append('language_code', 'unknown');
      const text = String(((await (await call('/speech-to-text', { method: 'POST', body: form })).json()) as any).transcript ?? '').trim();
      record('sarvam:recording', { inr: ((b - a) / RATE / 60) * 0.49 });
      out[i] = timed(text, a / RATE, b / RATE);
    }
  }));
  return out.flat();
}
