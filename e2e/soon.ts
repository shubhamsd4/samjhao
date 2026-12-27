/** How long it takes from what happens in front of the camera to the teacher's first word about it. Real Chrome, real glances, looks, words and voice; the learner is an invented person from evals/fixtures/people. About 2 cents a case. `npx tsx e2e/soon.ts <url> [times] [case] [lessons at once]` */
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const [url = 'http://localhost:3298', times = '3', only = '', atOnce = '1'] = process.argv.slice(2), root = path.join(import.meta.dirname, '..'), rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const CASES = (Object.entries({ chair: 'away-chair', phone: 'phone-low', page: 'page-new1', yawn: 'tired-yawn', thumb: 'thumb-up', hand: 'hand-open' })).filter(([k]) => !only || only.split(',').includes(k));
const pic = (n: string) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(root, 'evals/fixtures/people', n + '.jpg')).toString('base64');
const base = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8')), said = base.steps[0].slide.lines, lines = Array.from({ length: 40 }, (_, i) => said[i % said.length]);
const lesson = { ...base, kind: 'topic', intro: [], steps: base.steps.map((s: any) => ({ ...s, state: 'full', slide: { ...s.slide, kind: 'made', cite: undefined, visual: { type: 'points', items: ['Light slows down', 'So it bends'] }, lines } })) };
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const got: Record<string, { ms: number; line: string; looks: number }[]> = {};
async function once(name: string, file: string, wait: number) {
  const id = randomUUID().slice(0, 12), at = path.join(root, '.data/lessons', id + '.json'); fs.writeFileSync(at, JSON.stringify({ ...lesson, id }));
  const p = await (await browser.createBrowserContext()).newPage(); let looks = 0;
  try {
    await p.setViewport({ width: 1200, height: 800 });
    p.on('request', (r) => { if (r.url().endsWith('/look')) looks++; });
    await p.evaluateOnNewDocument((a: string, b: string, known: string[]) => {
      (globalThis as any).__name = (f: unknown) => f; const w = window as any, Real = window.WebSocket;
      w.WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const x: any = { readyState: 1, send() {}, close() { x.readyState = 3; } }; setTimeout(() => x.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return x; } });
      const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 640; c.height = 480; w.__on = 0;
      const [calm, then] = [a, b].map((s) => { const i = new Image(); i.src = s; return i; });
      setInterval(() => { const i = w.__on ? then : calm; if (i.complete) g.drawImage(i, 0, 0, 640, 480); }, 60);
      const md = navigator.mediaDevices, gum = md.getUserMedia.bind(md); md.getUserMedia = async (o) => (o?.video ? c.captureStream(15) : gum(o));
      setInterval(() => { const t = document.querySelector('.caption')?.textContent?.trim(); if (w.__on && !w.__got && t && !known.some((k) => k.includes(t) || t.includes(k))) w.__got = { ms: performance.now() - w.__on, line: t }; }, 30);
    }, pic('calm-new1'), pic(file), lines.map((l: any) => l.caption));
    await p.goto(`${url}/#/lesson/${id}`); await p.waitForSelector('.big'); await p.click('.big'); await p.waitForSelector('.made-slide'); await p.click('[aria-label=Camera]'); await p.waitForSelector('.self');
    // Each run begins at another point of a sentence.
    await rest(9000 + wait); await p.evaluate(() => { (window as any).__on = performance.now(); });
    const r = await p.waitForFunction(() => (window as any).__got, { timeout: 25_000, polling: 50 }).then((h) => h.jsonValue() as Promise<{ ms: number; line: string }>, () => ({ ms: 25_000, line: '(nothing)' }));
    (got[name] ??= []).push({ ...r, looks });
  } catch (e) { console.log(name, (e as Error).message); } finally { fs.rmSync(at, { force: true }); await p.close(); }
}
const jobs = Array.from({ length: +times }, (_, i) => CASES.map(([n, f]) => () => once(n, f, i * 900))).flat();
await Promise.all(Array.from({ length: +atOnce }, async () => { for (let j; (j = jobs.shift()); ) await j(); }));
for (const [n] of CASES) { const x = (got[n] ?? []).sort((a, b) => a.ms - b.ms); console.log(`${n.padEnd(6)} middle ${((x[x.length >> 1]?.ms ?? 0) / 1000).toFixed(1)} s   all ${x.map((y) => (y.ms / 1000).toFixed(1)).join(' ')}   looks ${x.map((y) => y.looks).join(' ')}   "${x[x.length >> 1]?.line ?? ''}"`); }
await browser.close(); process.exit();
