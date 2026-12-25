/** Choosing an unwritten idea, asking about something new, and ending the lesson, in real Chrome. The voice is faked; the models are real (about 25 cents). `npx tsx e2e/choose.ts <url> <out folder> <saved lesson id> [choose|ask|look]`
 *  It works on copies named e2e…, which stay in .data/lessons and are written over by the next run. */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const [url, out, id, only = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const DIR = path.join(import.meta.dirname, '../.data/lessons');
const wav = (() => { const n = 8000 * 2.5, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
await Promise.all(([['choose', 1440, 900], ['ask', 1440, 900], ['look', 390, 844], ['look', 320, 640]] as const).filter(([x]) => !only || x === only).map(async ([what, w, h]) => {
  const ok = (t: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', w, what, t, yes ? '' : JSON.stringify(more)); };
  const copy = `e2e${what}${w}`, l = JSON.parse(fs.readFileSync(path.join(DIR, `${id}.json`), 'utf8')), last = l.steps.length - 1;
  l.id = copy; l.steps[last] = { ...l.steps[last], state: 'planned' };
  fs.writeFileSync(path.join(DIR, `${copy}.json`), JSON.stringify(l));
  const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = [];
  await p.setViewport({ width: w, height: h });
  p.on('pageerror', (e: any) => errors.push(e.message));
  await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; const Real = window.WebSocket; (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const s: any = { readyState: 1, send() {}, close() { s.readyState = 3; } }; setTimeout(() => s.onmessage?.({ data: '{"event":"session.begin"}' }), 50); return s; } }); });
  await p.setRequestInterception(true);
  p.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/speech')) return r.respond({ status: 200, contentType: 'audio/wav', body: wav }); if (u.pathname.endsWith('/log')) return r.respond({ status: 200, contentType: 'application/json', body: '{}' }); return r.continue(); });
  const until = (f: string, ms: number) => p.waitForFunction(f, { timeout: ms }).then(() => true, () => false);
  const text = (s: string) => p.$eval(s, (e) => (e as HTMLElement).innerText).catch(() => '');
  const shot = (n: string) => p.screenshot({ path: `${out}/${w}-${n}.png` as `${string}.png` });
  await p.goto(`${url}/#/lesson/${copy}`); await p.waitForSelector('.big'); await p.click('.big');
  ok('the lesson opens', await until(`!!document.querySelector('.made-slide')`, 30_000)); await rest(1500);
  if (what === 'choose') {
    await p.click('.menu'); await p.waitForSelector('.path');
    const t = Date.now(), name = l.steps[last].idea;
    await p.evaluate(() => { [...document.querySelectorAll<HTMLElement>('.path button')].at(-1)!.click(); });
    ok('it shows at once that this idea is coming', await until(`document.querySelector('.prep h1')?.innerText === ${JSON.stringify(name)}`, 1500), await text('main'));
    await rest(400); await shot('soon');
    ok('the side bar has closed', !(await p.$('.drawer[open]')));
    const there = await until(`!!document.querySelector('.made-slide')`, 70_000);
    ok(`it is taught after ${((Date.now() - t) / 1000).toFixed(1)}s`, there);
    ok('and it is the chosen one', (await text('.place')).startsWith(`${last + 1} of`), await text('.place'));
    await rest(6000); await shot('chosen');
  }
  if (what === 'ask') {
    const before = (await text('.made-slide')).split('\n')[0], t = Date.now(), ask = 'Yeh sab chhodo, mujhe batao ki rainbow kaise banta hai?';
    await p.keyboard.press('Y'); await p.waitForSelector('.typing'); await p.type('.typing', ask.slice(1)); await p.keyboard.press('Enter');
    ok('it answers first', await until(`/rainbow|boond|sunlight/i.test(document.querySelector('.caption')?.innerText ?? '') && !/chhodo/.test(document.querySelector('.caption').innerText)`, 8000), await text('.caption'));
    console.log(`     answer after ${((Date.now() - t) / 1000).toFixed(1)}s`);
    ok('then a new slide comes', await until(`!!document.querySelector('.made-slide') && !document.querySelector('.made-slide').innerText.includes(${JSON.stringify(before)})`, 25_000), before);
    console.log(`     slide after ${((Date.now() - t) / 1000).toFixed(1)}s: ${(await text('.made-slide')).slice(0, 80)}`);
    await rest(12_000); await shot('new-topic');
  }
  const box = await p.$$eval('.controls button', (b) => b.map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.right)]; }));
  ok('the buttons are on one row, big enough and on screen', box.length === 6 && new Set(box.map((b) => b[1])).size === 1 && box.every((b) => b[2] >= 44 && b[0] >= 0 && b[3] <= w), box);
  if (what === 'look') await shot('buttons');
  await p.click('.controls .end');
  ok('ending goes to the start page', await until(`!!document.querySelector('.box') && !document.querySelector('.live')`, 3000));
  ok('no errors', !errors.length, errors);
  await p.close();
}));
await browser.close(); console.log(bad ? `${bad} failed` : 'All passed'); process.exit(bad ? 1 : 0);
