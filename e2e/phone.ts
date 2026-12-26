/** How soon a learner on their phone is called back, and that it happens again when the phone comes back. Real Chrome, a fake camera, and made-up answers that take as long as real ones, so it costs nothing. `npx tsx e2e/phone.ts <url>` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const [url = 'http://localhost:3258'] = process.argv.slice(2), root = path.join(import.meta.dirname, '..');
const L = (caption: string) => ({ say: caption, caption, focus: [] }), base = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8'));
const lines = Array.from({ length: 14 }, (_, i) => L(`Yeh light ke baare mein sentence number ${i + 1} hai.`));
const lesson = { ...base, id: 'aaaaaa', kind: 'topic', sources: [], intro: [], steps: base.steps.map((s: any) => ({ ...s, state: 'full', slide: { id: s.slide.id, kind: 'made', title: 'Light', visual: { type: 'points', items: ['Ek', 'Do'] }, lines } })) };
const wav = (() => { const n = 8000 * 6, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const p = await browser.newPage(), rest = (ms: number) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(); let doing = 'lesson', n = 0, bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, more); };
await p.setViewport({ width: 1440, height: 900 });
await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; const Real = window.WebSocket; (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const x: any = { readyState: 1, send() {}, close() { x.readyState = 3; } }; setTimeout(() => x.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return x; } }); });
// A phone comes into the picture, small and dark, while all the rest stays as it is.
await p.evaluateOnNewDocument(() => { const draw = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...a: any[]) { (draw as any).apply(this, a); if (a[0] instanceof HTMLVideoElement) { const { width: w, height: h } = this.canvas; this.fillStyle = '#777'; this.fillRect(0, 0, w, h); if ((window as any).__phone) { this.fillStyle = '#111'; this.fillRect(w * .42, h * .5, w * .16, h * .26); } } } as any; });
const set = (d: string) => { doing = d; return p.evaluate((on) => { (window as any).__phone = on; }, d === 'phone'); };
await p.setRequestInterception(true);
p.on('request', (r) => {
  const u = new URL(r.url()), json = (x: unknown, ms = 0) => void setTimeout(() => r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(x) }).catch(() => {}), ms);
  if (!u.pathname.startsWith('/api/')) return r.continue();
  if (u.pathname === '/api/net') return r.respond({ status: 200, contentType: 'text/event-stream', body: 'data: ok\n\n' });
  if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav });
  if (process.env.TRACE && /glance|look$/.test(u.pathname)) console.log('   ', ((Date.now() - t0) / 1000).toFixed(1), u.pathname.slice(-6), doing);
  if (u.pathname.endsWith('/glance')) return json({ doing, seems: 'fine', shows: 'nothing', readable: false, hand: false, good: false, unsure: false }, 400);
  if (u.pathname.endsWith('/look')) return json(doing === 'phone' ? { sees: 'phone', with: 'drifting', seems: 'fine', do: 'ask', line: L([`CALL 1. Arre, idhar idhar! Light kahan mudi?`, `CALL 2. Hello hello, main yahan hoon. Agar paani ho toh?`, `CALL 3. Break chahiye, ya ek chhota sa khel?`, `CALL 4. Oye dost, kahan kho gaye?`][n++] ?? 'CALL 5') } : { sees: '', with: 'yes', seems: 'fine', do: 'nothing' }, 2000);
  return json(u.pathname.endsWith('/aaaaaa') ? lesson : u.pathname.endsWith('/home') ? null : u.pathname.endsWith('/wonder') ? { line: null } : {});
});
await p.goto(`${url}/#/lesson/aaaaaa`); await p.waitForSelector('.big'); await p.click('.big'); await p.waitForSelector('.made-slide'); await p.click('.controls button'); await p.waitForSelector('.self'); await rest(4000);
const called = async (k: number, ms: number) => { const t = Date.now(); if (process.env.TRACE) console.log('   ', ((t - t0) / 1000).toFixed(1), 'waiting for call', k); const got = await p.waitForFunction((x: string) => document.querySelector('.caption')?.textContent?.includes(x), { timeout: ms, polling: 50 }, `CALL ${k}`).then(() => true, () => false); return got ? (Date.now() - t) / 1000 : 99; };
await set('phone'); const one = await called(1, 20_000); ok('called back within 8 seconds of picking it up', one <= 8, `${one.toFixed(1)} s`);
await set('lesson'); await rest(9000); ok('left alone once they are back', n === 1, n);
await set('phone'); const two = await called(2, 25_000); ok('called again, as soon, when it is picked up again', two <= 12, `${two.toFixed(1)} s`);
const three = await called(3, 45_000); ok('and again when they stay on it', three > 10 && three <= 35, `${three.toFixed(1)} s later`);
await browser.close(); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
