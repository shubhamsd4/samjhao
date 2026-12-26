/** How soon a raised hand is answered in a lesson and in a quiz, and a phone is called out just as a hint begins. Real Chrome, a fake camera, and made-up answers that take as long as real ones, so it costs nothing. `npx tsx e2e/react.ts <url>` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const [url = 'http://localhost:3258'] = process.argv.slice(2), root = path.join(import.meta.dirname, '..');
const L = (caption: string) => ({ say: caption, caption, focus: [] }), base = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8'));
const lines = Array.from({ length: 14 }, (_, i) => L(`Yeh light ke baare mein sentence number ${i + 1} hai.`));
const lesson = { ...base, id: 'aaaaaa', kind: 'topic', sources: [], intro: [], steps: base.steps.map((s: any) => ({ ...s, state: 'full', slide: { id: s.slide.id, kind: 'made', title: 'Light', visual: { type: 'points', items: ['Ek', 'Do'] }, lines } })) };
const short = { ...lesson, id: 'bbbbbb', steps: lesson.steps.map((s: any) => ({ ...s, slide: { ...s.slide, id: `b${s.slide.id}`, lines: lines.slice(0, 1) } })) };
const wav = (() => { const n = 8000 * 6, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const p = await browser.newPage(), rest = (ms: number) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(); let doing = 'lesson', n = 0, looks = 0, bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, more); };
await p.setViewport({ width: 1440, height: 900 });
await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; const Real = window.WebSocket; (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const x: any = { readyState: 1, send() {}, close() { x.readyState = 3; } }; setTimeout(() => x.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return x; } }); });
// A hand or a phone comes into the picture, small and dark, while all the rest stays as it is.
await p.evaluateOnNewDocument(() => { const draw = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...a: any[]) { (draw as any).apply(this, a); if (a[0] instanceof HTMLVideoElement) { const { width: w, height: h } = this.canvas; this.fillStyle = '#777'; this.fillRect(0, 0, w, h); if ((window as any).__phone) { this.fillStyle = '#111'; this.fillRect(w * .42, h * .5, w * .16, h * .26); } } } as any; });
const set = (d: string) => { doing = d; return p.evaluate((on) => { (window as any).__phone = on; }, d !== 'lesson'); };
await p.setRequestInterception(true);
p.on('request', (r) => {
  const u = new URL(r.url()), json = (x: unknown, ms = 0) => void setTimeout(() => r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(x) }).catch(() => {}), ms);
  if (!u.pathname.startsWith('/api/')) return r.continue();
  if (u.pathname === '/api/net') return r.respond({ status: 200, contentType: 'text/event-stream', body: 'data: ok\n\n' });
  if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav });
  if (process.env.TRACE && /glance|look$/.test(u.pathname)) console.log('   ', ((Date.now() - t0) / 1000).toFixed(1), u.pathname.slice(-6), doing);
  if (u.pathname.endsWith('/glance')) return json({ doing: doing === 'hand' ? 'lesson' : doing, seems: 'fine', shows: 'nothing', readable: false, hand: doing === 'hand', ...(doing === 'hand' ? { surely: true } : {}), good: false, unsure: false }, 700);
  if (u.pathname.endsWith('/look')) { looks++; return json(doing === 'phone' ? { sees: 'phone', with: 'drifting', seems: 'fine', do: 'ask', line: L(`CALL ${++n}. Oye, screen wala question wait kar raha hai!`) } : { sees: '', with: 'yes', seems: 'fine', do: 'nothing' }, 2500); }
  if (u.pathname.endsWith('/cues')) { const k: string[] = JSON.parse(r.postData() ?? '{}').keys ?? []; return json(Object.fromEntries(k.map((x) => [x, L(`HINT ${x}`)]))); }
  return json(u.pathname.endsWith('/aaaaaa') ? lesson : u.pathname.endsWith('/bbbbbb') ? short :  u.pathname.endsWith('/home') ? null : u.pathname.endsWith('/wonder') ? { line: null } : {});
});
await p.goto(`${url}/#/lesson/aaaaaa`); await p.waitForSelector('.big'); await p.click('.big'); await p.waitForSelector('.made-slide'); await p.click('.controls button'); await p.waitForSelector('.self'); await rest(4000);
const shows = async (w: string, ms: number) => { const t = Date.now(), got = await p.waitForFunction((x: string) => document.querySelector('.caption')?.textContent?.includes(x), { timeout: ms, polling: 50 }, w).then(() => true, () => false); return got ? (Date.now() - t) / 1000 : 99; };
const HAND = 'kya poochhna hai';
await set('hand'); const one = await shows(HAND, 15_000); ok('a hand in the middle of a sentence is answered within 5 seconds', one <= 5, `${one.toFixed(1)} s`); ok('without waiting for the bigger model', looks === 0, looks);
if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-hand.png` as `${string}.png` });
await set('lesson'); await p.waitForFunction((x: string) => !document.querySelector('.caption')?.textContent?.includes(x), { timeout: 25_000 }, HAND); ok('then the lesson goes on', true); await rest(5000);
await set('hand'); const two = await shows(HAND, 20_000); ok('a second hand is answered too', two <= 16, `${two.toFixed(1)} s`); await set('lesson');
await p.waitForFunction((x: string) => !document.querySelector('.caption')?.textContent?.includes(x), { timeout: 25_000 }, HAND);
await p.goto(`${url}/?short#/lesson/bbbbbb`); await p.waitForSelector('.big'); await p.click('.big'); await p.waitForSelector('.controls button'); await p.click('.controls button'); await p.waitForSelector('.self'); const quiz = await p.waitForSelector('.options button', { timeout: 25_000 }).then(() => true, () => false); ok('the quiz is on the screen', quiz);
await shows('HINT quiz1', 20_000); await set('phone'); const three = await shows('CALL 1', 20_000); ok('a phone picked up as a hint begins is called out within 9 seconds', three <= 9, `${three.toFixed(1)} s`); if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-phone.png` as `${string}.png` });
await browser.close(); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
