/** A lesson while the voice service refuses every line, in real Chrome. Costs nothing when the server's own calls are refused too. `npx tsx e2e/no-voice.ts <url> <picture> <saved lesson id>` */
import puppeteer from 'puppeteer-core';

const [url, picture, id] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const p = await browser.newPage(); await p.setViewport({ width: 1280, height: 820 });
await p.evaluateOnNewDocument(() => {
  const Real = window.WebSocket, w = window as any; w.__c = []; let was = '';
  w.WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const s: any = { readyState: 1, send() {}, close() { s.readyState = 3; } }; setTimeout(() => s.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return s; } });
  setInterval(() => { const c = (document.querySelector('.caption') as HTMLElement)?.innerText ?? ''; if (c !== was) { was = c; if (c) w.__c.push([Date.now(), c]); } }, 20);
});
await p.goto(`${url}/#/lesson/${id}`); await p.waitForSelector('.big', { timeout: 15_000 }); await p.click('.big');
await new Promise((r) => setTimeout(r, 48_000));
const c = await p.evaluate(() => (window as any).__c as [number, string][]), hint = await p.evaluate(() => (document.querySelector('.hint') as HTMLElement)?.innerText);
await p.screenshot({ path: picture }); await browser.close();
const up = c.slice(0, -1).map(([at, text], i) => ({ s: +((c[i + 1][0] - at) / 1000).toFixed(1), text }));
for (const l of up) console.log(`${String(l.s).padStart(5)}s  ${l.text.slice(0, 90)}`);
console.log(`${c.length} lines in 48 seconds. Under the picture: ${hint}`);
const bad = up.filter((l) => l.s < 1.5); if (bad.length || !up.length) { console.log('FAIL', bad.length, 'lines were gone before they could be read'); process.exit(1); } console.log('ok');
