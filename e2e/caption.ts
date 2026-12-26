/** A long caption never touches the lesson or the buttons, with the camera on and off, at many sizes. Fake camera, fake voice, no model calls. `npx tsx e2e/caption.ts <url> <out folder> <saved lesson id>` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url, out, id] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const LONG = 'Tumne user value, company goals aur tech feasibility ka balance bhi bataya, bilkul sahi baat pakdi hai tumne yahan.', HUGE = `${LONG} ${LONG} ${LONG}`;
const tone = (sec: number) => { const n = 8000 * sec, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; };
/** Short until the slide is up, then long, so nothing moves while it is measured. */
let wav = tone(1);
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
const p = await browser.newPage(), rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
await p.setViewport({ width: 1231, height: 840 });
await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; });
await p.setRequestInterception(true);
p.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/speech')) return r.respond({ status: 200, contentType: 'audio/wav', body: wav }); if (r.method() === 'POST') return r.respond({ status: 503, body: '' }); return r.continue(); });
await p.goto(`${url}/#/lesson/${id}`); await p.waitForSelector('.big'); await p.click('.big'); await p.waitForSelector('.made-slide', { timeout: 20_000 });
wav = tone(60); await rest(2500);
for (const camera of [false, true]) {
  if (camera) { await p.click('.controls button'); await p.waitForSelector('.self', { timeout: 8000 }); }
  for (const [w, h] of [[1440, 900], [1231, 840], [1100, 800], [900, 700], [768, 1024], [390, 844], [320, 640]]) for (const [name, words] of [['long', LONG], ['huge', HUGE]]) {
    await p.setViewport({ width: w, height: h }); await rest(450);
    const r = await p.evaluate((t) => {
      const c = document.querySelector<HTMLElement>('.caption')!; c.textContent = t; const range = document.createRange(); range.selectNodeContents(c); const tall = range.getBoundingClientRect().height;
      const box = (s: string) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
      return { opts: box('.options'), h1: box('.quiz-slide h1'), c: box('.caption')!, main: box('.live > main')!, self: box('.self'), controls: box('.controls')!, face: document.querySelector('.live.crowded') ? null : box('.face'), under: document.querySelector('.live.crowded') ? [] : [...document.querySelectorAll('.live > main :is(h1, button, li)')].filter((e) => { const range = document.createRange(); range.selectNodeContents(e); const b = range.getBoundingClientRect(), floor = document.querySelector('.desk .floor')!.getBoundingClientRect().top; return [...document.querySelectorAll('.face svg > path, .face svg > g')].map((x) => x.getBoundingClientRect()).some((f) => b.width && b.left < f.right - 3 && b.right > f.left + 3 && b.top < Math.min(f.bottom, floor) - 3 && b.bottom > f.top + 3); }).map((e) => e.textContent!.slice(0, 20)), lines: Math.round(tall / (parseFloat(getComputedStyle(c).fontSize) * 1.3)), cut: tall > c.clientHeight + 2 };
    }, words);
    const hit = (a: typeof r.c, b: typeof r.c | null) => !!b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
    const wrong = [hit(r.c, r.main) && 'lesson', hit(r.c, r.self) && 'camera', hit(r.c, r.controls) && 'buttons', r.face && r.face.b > r.c.t + 4 && 'under the teacher', r.under.length && `teacher over ${r.under}`, w > 860 && name === 'long' && r.opts && (r.opts.b > r.main.b + 1 || r.opts.t < r.h1!.b) && 'options over the question or the words', r.controls.b > h && 'buttons off screen', r.controls.r > w + 1 && 'too wide', name === 'long' && r.cut && 'cut off', r.main.b - r.main.t < (h < 700 ? 130 : 180) && `lesson only ${Math.round(r.main.b - r.main.t)} high`].filter(Boolean);
    if (wrong.length) bad++;
    console.log(wrong.length ? 'FAIL' : 'ok  ', w, camera ? 'camera' : 'no camera', name, `${r.lines} lines, lesson ${Math.round(r.main.b - r.main.t)} high`, wrong.join(', '));
    if (name === 'long') await p.screenshot({ path: `${out}/${w}${camera ? '-camera' : ''}.png` as `${string}.png` });
  }
}
await browser.close(); console.log(bad ? `${bad} failed` : 'All passed'); process.exit(bad ? 1 : 0);
