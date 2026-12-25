/** Guess first, and the check after two misses, in real Chrome. The voice is faked; the models are real (about 5 cents). Needs the lesson that `evals/guess.ts draw` saves. `npx tsx e2e/learn.ts <url> <out folder> [desktop|phone]` */
import fs from 'node:fs';
import puppeteer, { type Page } from 'puppeteer-core';
const [url = 'http://localhost:3251', out = 'evals/out/learn', only = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const wav = (() => { const n = 8000 * 1.6, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const text = (p: Page, s: string) => p.$eval(s, (e) => (e as HTMLElement).innerText).catch(() => '');
const until = (p: Page, f: string, ms = 20_000) => p.waitForFunction(f, { timeout: ms }).then(() => true, () => false);

/** Opens the lesson and goes to the place where the learner is asked to guess. */
async function tab(w: number, h: number) {
  const ctx = await browser.createBrowserContext(), p = await ctx.newPage(), errors: string[] = [], sent: any[] = [], back: any[] = [];
  await p.setViewport({ width: w, height: h });
  p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
  p.on('response', async (r) => { if (r.url().endsWith('/guess')) back.push(await r.json().catch(() => null)); });
  await p.evaluateOnNewDocument(() => {
    (globalThis as any).__name = (f: unknown) => f;
    localStorage.setItem('samjhao:practised', '1');
    const Real = window.WebSocket;
    (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const w: any = { readyState: 1, send() {}, close() { w.readyState = 3; } }; setTimeout(() => w.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return w; } });
  });
  await p.setRequestInterception(true);
  p.on('request', (r) => { const u = new URL(r.url()); if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav }); if (u.pathname.endsWith('/log')) return r.respond({ status: 200, contentType: 'application/json', body: '{}' }); if (u.pathname.endsWith('/guess')) sent.push(JSON.parse(r.postData() ?? '{}')); return r.continue(); });
  await p.goto(`${url}/#/lesson/guess-eval`); await p.waitForSelector('.big'); await p.click('.big');
  ok('asks for a guess', await until(p, `!!document.querySelector('.guess .plain') && !!document.querySelector('.board.open')`));
  await rest(2200);
  return { p, errors, sent, back };
}
async function stroke(p: Page, points: [number, number][]) {
  const b = (await (await p.$('.board'))!.boundingBox())!, at = (q: [number, number]) => [b.x + b.width * q[0], b.y + b.height * q[1]] as const;
  await p.mouse.move(...at(points[0])); await p.mouse.down();
  for (const q of points.slice(1)) await p.mouse.move(...at(q), { steps: 8 });
  await p.mouse.up();
}

for (const [name, w, h] of [['desktop', 1440, 900], ['phone', 390, 844]] as [string, number, number][]) {
  if (only && only !== name) continue;
  console.log(`\n${name}`);
  const shot = async (p: Page, n: string) => { await rest(350); await p.screenshot({ path: `${out}/${name}-${n}.png` as `${string}.png` }); };
  const hidden = (p: Page) => p.evaluate(() => [...document.querySelectorAll('.art [data-part]')].filter((g) => Number(g.getAttribute('data-part')) >= 3 && g.classList.contains('in')).length === 0);

  const a = await tab(w, h); ok('the outcome is still hidden', await hidden(a.p)); await shot(a.p, '1-asked');
  await stroke(a.p, [[0.4, 0.5], [0.55, 0.52], [0.7, 0.62], [0.78, 0.8]]); await stroke(a.p, [[0.78, 0.8], [0.72, 0.76]]); await stroke(a.p, [[0.78, 0.8], [0.8, 0.72]]);
  ok('the drawing shows, with a way to finish', !!(await a.p.$('.guess .done')) && (await a.p.$$eval('.board path:not(.halo)', (x) => x.length)) === 3); await shot(a.p, '2-drawn');
  await a.p.click('.guess .done'); ok('the drawing stays beside the outcome', await until(a.p, `!!document.querySelector('.guess.mine') && !!document.querySelector('.art [data-part="3"].in') && document.querySelectorAll('.board path:not(.halo)').length === 3`));
  await until(a.p, `document.querySelector('.caption')?.innerText.length > 0`); await rest(1900); await shot(a.p, '3-compared');
  ok('both pictures were sent', a.sent[0]?.pictures?.length === 2, a.sent[0]?.pictures?.length); console.log('     ', a.back[0]?.line?.caption);
  if (name === 'desktop') a.sent[0]?.pictures?.forEach((x: string, i: number) => fs.writeFileSync(`${out}/sent-${i + 1}.jpg`, Buffer.from(x, 'base64')));
  ok('no sideways scrolling', await a.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok('no errors in the page', !a.errors.length, a.errors); await a.p.close();

  const b = await tab(w, h); await b.p.keyboard.press('D'); await b.p.waitForSelector('.typing'); await b.p.type('.typing', 'heere dheere ruk jayega'); await b.p.keyboard.press('Enter');
  ok('a typed guess is shown beside the outcome', await until(b.p, `document.querySelector('.guess.mine')?.innerText.includes('ruk jayega') && !!document.querySelector('.art [data-part="3"].in')`)); await rest(1900); await shot(b.p, '4-said');
  console.log('     ', b.back[0]?.line?.caption); ok('it was compared', !!b.back[0]?.line?.caption); await b.p.close();

  const c = await tab(w, h); await c.p.click('.guess .plain'); ok('skipping shows the outcome', await until(c.p, `!!document.querySelector('.art [data-part="3"].in') && !document.querySelector('.guess') && !document.querySelector('.board')`));
  ok('nothing is compared', !c.sent.length); await shot(c.p, '5-skipped');
  ok('the lesson goes on to the quiz', await until(c.p, `!!document.querySelector('.quiz-slide')`)); await rest(2000);

  // The same learner now gets the quiz wrong, and then explains it wrongly.
  const wrong = await c.p.evaluate(async () => (await (await fetch('/api/lessons/guess-eval')).json()).steps[0].quiz.answer === 0 ? 1 : 0);
  await (await c.p.$$('.options button'))[wrong].click();
  const say = async (x: string) => { await c.p.keyboard.press(x[0] as 'A'); await c.p.waitForSelector('.typing'); await c.p.type('.typing', x.slice(1)); await c.p.keyboard.press('Enter'); };
  ok('they are asked to explain', await until(c.p, `!!document.querySelector('.turn:not(.check)')`, 40_000)); await rest(2200);
  await say('Chalne ke liye hamesha dhakka chahiye, dhakka khatam toh cheez ruk jaati hai');
  ok('one quick question comes', await until(c.p, `!!document.querySelector('.turn.check')`, 30_000), await text(c.p, 'main')); await rest(500); await shot(c.p, '6-check'); await rest(1800);
  console.log('     ', (await text(c.p, '.turn')).split('\n').join(' '));
  await say('Pata nahi');
  ok('the missing piece is taught', await until(c.p, `!!document.querySelector('.made-slide')`, 30_000)); await rest(2600); await shot(c.p, '7-piece');
  ok('then they try the idea again', await until(c.p, `!!document.querySelector('.turn:not(.check)')`, 40_000)); await shot(c.p, '8-again');
  ok('no sideways scrolling', await c.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok('no errors in the page', !c.errors.length, c.errors); await c.p.close();
}
console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); await browser.close(); process.exit(bad ? 1 : 0);
