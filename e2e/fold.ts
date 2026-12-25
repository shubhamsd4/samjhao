/** The arrow that folds the ideas of the open lesson away, wide and on a phone. `npx tsx e2e/fold.ts <out folder> <url> <lesson id>` */
import puppeteer from 'puppeteer-core';
const [out, url = 'http://localhost:3270/', id = '396e6891-42f'] = process.argv.slice(2), b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const p = await b.newPage(), rest = (n: number) => new Promise((r) => setTimeout(r, n)); p.on('pageerror', (e: any) => console.log('ERROR', e.message));
const ok = (w: string, y: boolean) => console.log(y ? 'ok  ' : 'FAIL', w);
for (const [name, width, height] of [['wide', 1440, 900], ['phone', 390, 844]] as const) {
  await p.setViewport({ width, height }); await p.goto('about:blank'); await p.goto(url + '#/lesson/' + id); await rest(1500);
  const open = async () => { if (!(await p.$('.live'))) { await p.waitForSelector('.pane .big'); await p.click('.pane .big'); await p.waitForSelector('.live'); await rest(1200); } if (!(await p.$('.fold'))) await p.click('.menu'); await p.waitForSelector('.fold', { timeout: 8000 }); await rest(400); };
  await open(); const n = () => p.$$eval('.path li', (x) => x.length), ex = () => p.$eval('.fold', (x) => x.getAttribute('aria-expanded'));
  ok(name + ': open at first', (await n()) > 0 && (await ex()) === 'true'); await p.screenshot({ path: `${out}/${name}-open.png` as `${string}.png` });
  await p.focus('.fold'); await p.keyboard.press('Enter'); await rest(400); ok(name + ': folds with the keyboard', (await n()) === 0 && (await ex()) === 'false'); await p.screenshot({ path: `${out}/${name}-folded.png` as `${string}.png` });
  await p.reload(); await rest(1500); await open(); ok(name + ': still folded after a reload', (await n()) === 0);
  await p.click('.fold'); await rest(300); ok(name + ': opens with a click', (await n()) > 0);
  console.log(name, 'button', await p.$eval('.fold', (x) => { const r = x.getBoundingClientRect(); return `${r.width}x${r.height}`; }));
}
await b.close();
