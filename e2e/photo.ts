/** A slide with a real photo, at several sizes, and its place when the photo can't be found. `npx tsx e2e/photo.ts <url> <lesson> <out folder>` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url, id, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${new URL('../evals/out/e2e/silence.wav', import.meta.url).pathname}`] });
const p = await b.newPage();
p.on('pageerror', (e: any) => console.log('ERROR', e.message));
await p.setViewport({ width: 1440, height: 900 });
await p.goto(`${url}/#/lesson/${id}`);
await p.waitForSelector('.big, .pageslide, .made-slide', { timeout: 20000 });
if (await p.$('.big')) await p.click('.big');
const t = Date.now();
await p.waitForSelector('figure.photo img', { timeout: 45000 });
console.log('photo on screen after', Date.now() - t, 'ms');
let bad = 0;
for (const [w, h] of [[1440, 900], [1000, 680], [390, 844]]) {
  await p.setViewport({ width: w, height: h });
  await new Promise((r) => setTimeout(r, 900));
  const m = await p.evaluate(() => { const i = document.querySelector<HTMLImageElement>('figure.photo img')!; return { img: document.querySelector('figure.photo img')!.getBoundingClientRect().toJSON(), credit: document.querySelector('figure.photo figcaption')!.getBoundingClientRect().toJSON(), floor: document.querySelector('.floor')!.getBoundingClientRect().toJSON(), origin: document.querySelector('.origin')?.getBoundingClientRect().right ?? 0, ratio: i.width / i.height / (i.naturalWidth / i.naturalHeight), loaded: i.complete && i.naturalWidth > 0, wide: document.documentElement.scrollWidth > innerWidth, links: [...document.querySelectorAll<HTMLAnchorElement>('figcaption a')].map((a) => a.href), text: document.querySelector('figcaption')?.textContent }; });
  const ok = m.loaded && Math.abs(m.ratio - 1) < 0.03 && !m.wide && m.origin <= w - 12 && m.credit.bottom <= m.floor.top && m.img.height > h * 0.25;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', `${w}x${h}`, `photo ${Math.round(m.img.width)}x${Math.round(m.img.height)}, credit "${m.text}", links ${m.links.join(' ')}`);
  await p.screenshot({ path: `${out}/photo-${w}.png` as `${string}.png` });
}
await b.close(); process.exit(bad ? 1 : 0);
