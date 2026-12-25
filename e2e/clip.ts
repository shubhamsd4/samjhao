/** The video clip fills its space at several sizes. Voice and listening are faked, so it is free. `npx tsx e2e/clip.ts <url> <video lesson> <out folder>` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url, id, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
await Promise.all([[1440, 900], [1000, 680], [1280, 560], [390, 844]].map(async ([w, h]) => {
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: w, height: h });
  await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; const R = window.WebSocket; (window as any).WebSocket = new Proxy(R, { construct: (T, a: any) => (String(a[0]).includes('/api/listen') ? { readyState: 1, send() {}, close() {} } : new T(a[0], a[1])) as any }); });
  await p.setRequestInterception(true);
  p.on('request', (r) => { const path = new URL(r.url()).pathname; if (path === '/api/speech') r.respond({ status: 500, contentType: 'application/json', body: '{"error":"off"}' }); else if (/\/(draw|next|reply|judge|look|log)(\/|$)/.test(path) && path.startsWith('/api/')) r.respond({ status: 200, contentType: 'application/json', body: '{"svg":null}' }); else r.continue(); });
  await p.goto(`${url}/#/lesson/${id}`); await p.waitForSelector('button.big'); await p.click('button.big'); await p.waitForSelector('.clip iframe', { timeout: 40000 }); await new Promise((r) => setTimeout(r, 4500));
  const m = await p.evaluate(() => { const a = document.querySelector('.clip')!.getBoundingClientRect(), s = document.querySelector('.clip .screen')!.getBoundingClientRect(); return { fill: Math.max(s.width / a.width, s.height / a.height), ratio: s.width / s.height, inside: s.width <= a.width + 1 && s.height <= a.height + 1, size: `${Math.round(s.width)}x${Math.round(s.height)}`, blue: getComputedStyle(document.querySelector('.clip')!).backgroundColor, talks: !!document.querySelector('.face .talk'), watches: !!document.querySelector('.face .portrait.slide') }; });
  const ok = m.fill > 0.98 && Math.abs(m.ratio - 16 / 9) < 0.02 && m.inside && !m.talks && m.watches && m.blue === 'rgba(0, 0, 0, 0)'; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', `${w}x${h}`, JSON.stringify(m)); await p.screenshot({ path: `${out}/clip-${w}.png` as `${string}.png` });
}));
await b.close(); process.exit(bad ? 1 : 0);
