/** How long the learner waits: from the end of their speech to the first sound of the answer. Real Chrome, real listening, real models, real teacher's voice.
 * Not real: the learner is a computer-made voice, played straight into the microphone channel, so there is no room, echo or noise. About 15 cents.
 * `npx tsx e2e/speed.ts <url> <name of this run>` */
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { DATA } from '../server/env.ts';
import { speech } from '../server/sarvam.ts';
const [url = 'http://localhost:3250', run = 'run'] = process.argv.slice(2), AT_ONCE = 3;
const ASKS: [string, string[]][] = [
  ['from the page', ['Glass mein light ki speed kitni hoti hai?', 'Refractive index ka matlab kya hota hai?', 'Paani ka refractive index kitna hai?', 'Light sabse tez kahan chalti hai?', 'Diamond mein light kitni slow ho jaati hai?']],
  ['beyond the page', ['Photosynthesis kya hota hai?', 'Aasmaan neela kyun dikhta hai?', 'Rainbow kaise banta hai?', 'Chand par light ko pahunchne mein kitna time lagta hai?', 'Newton kaun the?']],
  ['steering', ['Mujhe cricket ke examples se samjhao.', 'Thoda aur aasaan bhasha mein samjhao na.', 'Ab se English mein padhao please.', 'Kahaani banakar samjhao yaar.', 'Zyada detail mein samjhao mujhe.']],
];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const LESSONS = path.join(DATA, 'lessons'), CLIPS = path.join(DATA, 'speech'), mine: string[] = [];
const light = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../evals/fixtures/light.json'), 'utf8'));
const old = new Set(fs.readdirSync(CLIPS)), started = Date.now();
/** The learner's clip, cut off exactly where the last sound ends. */
async function learner(text: string) {
  const at = path.join(import.meta.dirname, '../evals/out', 'say-' + createHash('md5').update(text).digest('hex').slice(0, 10)); fs.mkdirSync(path.dirname(at), { recursive: true });
  if (text.includes('|') && !fs.existsSync(at + '.wav')) { const [a, b] = text.split('|'); const parts: string[] = []; for (const x of [a, b]) { const f = `${at}-${parts.length}.wav`; fs.writeFileSync(f, Buffer.from(await learner(x), 'base64')); parts.push(f); } execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', parts[0], '-i', parts[1], '-filter_complex', '[0]apad=pad_dur=0.5[a];[a][1]concat=n=2:v=0:a=1', at + '.wav']); }
  if (!fs.existsSync(at + '.wav')) { fs.writeFileSync(at + '.mp3', await speech(text, 'hinglish', 'zoya')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', at + '.mp3', '-af', 'areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse', '-ac', '1', '-ar', '48000', at + '.wav']); }
  return fs.readFileSync(at + '.wav').toString('base64');
}
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
interface Row { kind: string; ask: string; stop: number; words: number; answer: number; voice: number; total: number; filler: number; heard: string; reply: string; ahead: string; gaps: number; early: boolean }
async function once(kind: string, ask: string): Promise<Row> {
  const id = randomUUID().slice(0, 12); mine.push(id);
  fs.writeFileSync(path.join(LESSONS, id + '.json'), JSON.stringify({ ...light, id, teacher: 'meera' }));
  const clip = await learner(ask), page = await (await browser.createBrowserContext()).newPage(); await page.setViewport({ width: 1200, height: 800 });
  try {
    await page.evaluateOnNewDocument(() => {
      (globalThis as any).__name = (f: unknown) => f; localStorage.setItem('samjhao:lang', 'hinglish'); localStorage.setItem('samjhao:met:meera', '1');
      const w = window as any, log: any[] = (w.__log = []), note = (what: string, more: object = {}) => log.push({ t: performance.now(), what, ...more });
      let ctx: AudioContext, out: MediaStreamAudioDestinationNode;
      navigator.mediaDevices.getUserMedia = async () => { ctx = new AudioContext(); out = ctx.createMediaStreamDestination(); const hush = ctx.createConstantSource(); hush.offset.value = 0.0002; hush.connect(out); hush.start(); return out.stream; };
      w.__say = async (b64: string) => { const buf = await ctx.decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer), s = ctx.createBufferSource(); s.buffer = buf; s.connect(out); s.start(); note('talking'); s.onended = () => note('stopped'); };
      const Real = window.WebSocket;
      w.WebSocket = new Proxy(Real, { construct(T, a: any) { const s = new T(a[0], a[1]); if (String(a[0]).includes('/api/listen')) s.addEventListener('message', (e: MessageEvent) => { const m = JSON.parse(e.data); note(m.event, { text: m.text }); }); return s; } });
      const real = window.fetch, texts = new Map<string, string>();
      window.fetch = async (u: any, o: any) => {
        const at = String(u?.url ?? u), said = at.endsWith('/api/speech') ? JSON.parse(o.body).text : '';
        if (at.endsWith('/reply')) note('asked');
        const r = await real(u, o);
        if (at.endsWith('/reply')) { const [a, b] = r.body!.tee(); (async () => { const d = b.pipeThrough(new TextDecoderStream()).getReader(); let t = ''; for (;;) { const x = await d.read(); if (x.done) break; t += x.value; const lines = t.split('\n'); t = lines.pop()!; lines.filter(Boolean).forEach((l) => { const p = JSON.parse(l); note('part', { part: p.part, say: p.line?.say, reply: p.reply }); }); } })(); return new Response(a, r); }
        if (at.endsWith('/ahead')) note('ahead', { text: JSON.parse(o.body).heard });
        if (said) { if (r.headers.get('x-clip')) texts.set(`${location.origin}/api/speech/${r.headers.get('x-clip')}`, said); const res = new Response(r.clone().body, r); (res as any).blob = async () => { const b = await r.blob(); note('clip', { text: said }); (b as any).__text = said; return b; }; return res; }
        return r;
      };
      const make = URL.createObjectURL.bind(URL), lead = new Map<string, number>();
      URL.createObjectURL = (b: any) => { const x = make(b); if (b.__text) { texts.set(x, b.__text); b.arrayBuffer().then((d: ArrayBuffer) => new OfflineAudioContext(1, 1, 24000).decodeAudioData(d)).then((d: AudioBuffer) => { const c = d.getChannelData(0); let i = 0; while (i < c.length && Math.abs(c[i]) < 0.012) i++; lead.set(b.__text, (i / d.sampleRate) * 1000); }); } return x; };
      const Au = window.Audio; w.Audio = function () { const a = new Au(); a.addEventListener('playing', () => { const src = a.src; if (!texts.has(src)) return; const t = performance.now(); log.push({ t, what: 'sound', text: texts.get(src), get lead() { return lead.get(texts.get(src)!) ?? 0; } }); }); a.addEventListener('waiting', () => { if (a.currentTime > 0.05) note('gap'); }); return a; };
    });
    await page.setRequestInterception(true);
    // Work that goes on in the background is left out: it isn't part of this wait, and it costs money.
    page.on('request', (r) => { const p = new URL(r.url()).pathname; /\/(draw|next|look|log|guess|stuck|judge|home)(\/|$)/.test(p) && p.startsWith('/api') ? r.respond({ status: 503, contentType: 'application/json', body: '{"error":"off"}' }) : r.continue(); });
    await page.goto(`${url}/#/lesson/${id}`); await page.waitForSelector('.big'); await sleep(300); await page.click('.big');
    const line = light.steps[0].slide.lines[1].say;
    await page.waitForFunction((x) => (window as any).__log.some((l: any) => l.what === 'sound' && l.text === x), { timeout: 30_000 }, line); await sleep(500);
    await page.evaluate((c) => (window as any).__say(c), clip);
    await page.waitForFunction(() => { const l = (window as any).__log, first = l.find((x: any) => x.what === 'part' && (x.part === 'line' || x.part === 'making')); return l.some((x: any) => x.what === 'part' && x.part === 'end' && !first) || (first && l.some((x: any) => x.what === 'sound' && x.t > first.t && (!first.say || x.text === first.say))); }, { timeout: 25_000, polling: 100 }).catch(() => {});
    await sleep(1500); // the whole clip is needed to see how much quiet it starts with
    const log = await page.evaluate(() => (window as any).__log.map((x: any) => ({ ...x })) as any[]), at = (f: (x: any) => boolean) => log.find(f);
    const stopped = at((x) => x.what === 'stopped')!.t, after = (f: (x: any) => boolean) => at((x) => x.t > stopped - 50 && f(x));
    const asked = after((x) => x.what === 'asked'), final = log.filter((x) => x.what === 'transcript.final' && (!asked || x.t <= asked.t)).at(-1), end = after((x) => x.what === 'vad.speech_end') ?? final, first = after((x) => x.what === 'part' && x.part === 'line');
    const sound = first && log.find((x) => x.what === 'sound' && x.t > first.t - 5 && x.text === first.say), filler = log.find((x) => x.what === 'sound' && x.t > stopped && (!sound || x.t < sound.t));
    if (process.env.RAW) console.log(ask, log.filter((x) => x.t > stopped - (process.env.EXTRA ? 4000 : 300) && x.what !== 'transcript.partial').slice(0, 22).map((x) => `${Math.round(x.t - stopped)} ${x.what} ${x.part ?? ''} ${(x.text ?? x.say ?? '')}`));
    if (!sound) throw new Error(`no spoken answer: ${JSON.stringify(log.filter((x) => x.t > stopped).slice(0, 6).map((x) => [Math.round(x.t - stopped), x.what, x.text ?? x.part ?? '']))}`);
    const heard = sound.t + sound.lead - stopped;
    return { kind, ask, stop: end.t - stopped, words: final.t - end.t, answer: first.t - final.t, voice: sound.t + sound.lead - first.t, total: heard, filler: filler ? filler.t + filler.lead - stopped : NaN, heard: final.text, reply: first.say, ahead: log.filter((x) => x.what === 'ahead').at(-1)?.text ?? '', gaps: log.filter((x) => x.what === 'gap' && x.t > first.t).length, early: log.some((x) => x.what === 'ahead') };
  } finally { await page.close(); }
}
// `EXTRA="a|b"` times one request with half a second of silence between its two parts.
if (process.env.EXTRA) { ASKS.length = 0; ASKS.push(['with a pause', [process.env.EXTRA]]); }
const jobs = ASKS.flatMap(([k, qs]) => qs.map((q) => [k, q] as const)).filter(([, q]) => !process.env.ONLY || q.includes(process.env.ONLY)), rows: Row[] = [], lost: string[] = [];
await Promise.all(Array.from({ length: AT_ONCE }, async (_, n) => { await sleep(n * 1200); for (let j; (j = jobs.shift()); ) try { rows.push(await once(...j)); } catch (e) { lost.push(`${j[1]}: ${(e as Error).message.slice(0, 400)}`); } }));
await browser.close();
const mid = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return Math.round(s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2); };
console.log('median ms          stop-seen  transcript  answer  voice | TOTAL  slowest');
for (const k of [...ASKS.map((a) => a[0]), 'all']) { const r = rows.filter((x) => k === 'all' || x.kind === k); if (r.length) console.log(k.padEnd(18), ...(['stop', 'words', 'answer', 'voice'] as const).map((f) => String(mid(r.map((x) => x[f]))).padStart(9)), '|', String(mid(r.map((x) => x.total))).padStart(5), String(Math.round(Math.max(...r.map((x) => x.total)))).padStart(8), ` n=${r.length}`); }
rows.sort((a, b) => a.total - b.total).forEach((r) => console.log(`${Math.round(r.total)}`.padStart(6), [r.stop, r.words, r.answer, r.voice].map(Math.round).join('+'), r.early ? 'begun early' : '-', r.gaps ? `${r.gaps} gaps` : '', Number.isNaN(r.filler) ? '' : `(filler at ${Math.round(r.filler)})`, `${r.heard} -> ${r.reply}`.slice(0, 150)));
lost.forEach((l) => console.log('LOST', l));
fs.writeFileSync(path.join(import.meta.dirname, '../evals/out', `speed-${run}.json`), JSON.stringify({ rows, lost }, null, 1));
// The lessons and the voice clips made by this run go again, so the next run cannot play them from disk.
mine.forEach((id) => fs.rmSync(path.join(LESSONS, id + '.json'), { force: true }));
fs.readdirSync(CLIPS).filter((f) => !old.has(f) && fs.statSync(path.join(CLIPS, f)).birthtimeMs > started && process.env.KEEP !== '1').forEach((f) => fs.rmSync(path.join(CLIPS, f), { force: true }));
process.exit(0);
