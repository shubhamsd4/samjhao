/** The home heading in every language, on a wide screen and a phone. Costs nothing. `npx tsx e2e/home-languages.ts <url> <out folder>` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import { LANGUAGES } from '../shared/languages.ts';
const [url = 'http://localhost:3250', out = 'evals/out/home-languages'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) { bad++; console.log('FAIL', what, JSON.stringify(more)); } };
await Promise.all([[1440, 900], [390, 844]].map(async ([width, height]) => {
  const p = await (await browser.createBrowserContext()).newPage(), seen = new Set<string>(); await p.setViewport({ width, height });
  p.on('pageerror', (e: any) => ok(`${width} no errors`, false, e.message));
  for (const l of LANGUAGES) {
    // Chosen in Settings, as a learner would, with no reload.
    await p.goto(`${url}/#/settings`); await p.waitForSelector('select'); await p.select('select', l.id);
    await p.evaluate(() => { location.hash = '#/'; }); await p.waitForSelector('.start h1'); await p.evaluate(() => document.fonts.ready.then(() => {}));
    const x = await p.$eval('.start h1', (h) => { const range = document.createRange(); range.selectNodeContents(h); const r = range.getBoundingClientRect(), main = h.parentElement!.getBoundingClientRect(); return { text: (h as HTMLElement).innerText, fits: r.right <= main.right + 1 && document.documentElement.scrollWidth <= innerWidth, lines: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)) }; });
    if (width > 1000) console.log(l.id.padEnd(9), x.text);
    ok(`${width} ${l.id} fits`, x.fits && x.lines <= 3, x); ok(`${width} ${l.id} is its own`, !seen.has(x.text)); seen.add(x.text);
    const script = l.roman ? 'Latin' : l.script; ok(`${width} ${l.id} is in ${script}`, new RegExp(`\\p{Script=${script}}{2}`, 'u').test(x.text), x.text);
    await p.screenshot({ path: `${out}/${width}-${l.id}.png` as `${string}.png` });
  }
}));
await browser.close(); console.log(bad ? `${bad} failed` : 'All passed'); process.exit(bad ? 1 : 0);
