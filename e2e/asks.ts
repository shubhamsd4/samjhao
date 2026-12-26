/** The questions on the start page, in real Chrome: for someone who is known, someone new, a slow answer and none. Every call is faked, so it costs nothing. `npx tsx e2e/asks.ts <url> <out folder> [desktop|phone]` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url = 'http://localhost:3256', out = 'evals/out/asks', only = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); }, rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MINE = ['Spin ball hawa mein kyun ghoomti hai?', 'Ice par gaadi kyun phisalti hai?', 'Computer RAM bhar jaaye toh slow kyun hota hai yaar batao?'], NEW = ['Bat ka sweet spot kya hota hai?', 'Brake lagane par gaadi kaise rukti hai?', 'Yorker khelna mushkil kyun hai?'], ANY = ['Aasman neela kyun dikhta hai?', 'Ball hawa mein kaise mudti hai?', 'Baadal kyun garajte hain?'];
for (const [name, w, h] of [['desktop', 1440, 900], ['phone', 390, 844]] as [string, number, number][]) {
  if (only && only !== name) continue;
  console.log(`\n${name}`);
  const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = [], calls: string[] = []; let answer: { asks?: string[]; ms?: number; fail?: boolean } = {};
  await p.setViewport({ width: w, height: h }); p.on('pageerror', (e: any) => errors.push(e.message));
  await p.setRequestInterception(true);
  p.on('request', async (r) => {
    const u = new URL(r.url()); if (!u.pathname.startsWith('/api/')) return r.continue();
    const send = (body: unknown, status = 200) => r.respond({ status, contentType: 'application/json', body: JSON.stringify(body) }).catch(() => {});
    if (u.pathname.startsWith('/api/asks/')) { calls.push(u.pathname.split('/').pop()!); const a = answer; if (a.ms) await rest(a.ms); return a.fail ? send({ error: 'x' }, 500) : send({ asks: a.asks ?? [] }); }
    return send(u.pathname === '/api/me' ? { user: null, google: false } : u.pathname === '/api/student' ? { facts: [], notes: [], ideas: 0 } : {});
  });
  const view = () => p.evaluate(() => ({ head: document.querySelector('.room-asks h2')!.textContent, asks: [...document.querySelectorAll('.room-asks button')].map((b) => b.textContent), coming: document.querySelectorAll('.coming li').length, bottom: document.querySelector('.room-asks')!.getBoundingClientRect().bottom, desk: document.querySelector('.room-desk')!.getBoundingClientRect().top, wide: document.documentElement.scrollWidth <= innerWidth }));
  const go = async (a: typeof answer) => { answer = a; await p.goto('about:blank'); await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.room-asks'); };
  const settled = () => p.waitForSelector('.room-asks button', { timeout: 9000 }), same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const clean = () => p.evaluate(() => localStorage.removeItem('samjhao:asks'));

  await go({}); await settled(); let v = await view(); ok('someone new sees the general ones', same(v.asks, ANY) && v.head === 'Ya inme se kuch poocho', v);
  await clean(); await go({ asks: MINE, ms: 900 }); v = await view(); ok('while they are written, their place is kept', v.coming === 3 && !v.asks.length, v); await p.screenshot({ path: `${out}/${name}-coming.png` });
  await settled(); await rest(300); v = await view(); ok('someone known sees their own, and the heading says so', same(v.asks, MINE) && v.head === 'Tumhare liye kuch sawaal' && v.wide && v.bottom <= v.desk, v); await p.screenshot({ path: `${out}/${name}-mine.png` });
  await go({ asks: NEW, ms: 700 }); v = await view(); ok('next time they are there at once', same(v.asks, MINE), v);
  await rest(1100); v = await view(); ok('and never change under a finger', same(v.asks, MINE), v);
  await go({ asks: NEW }); v = await view(); ok('the new ones come at the next visit', same(v.asks, NEW), v);
  answer = { asks: MINE }; const n = calls.length; await p.evaluate(() => dispatchEvent(new Event('samjhao:facts'))); await rest(400); v = await view();
  ok('when what is known changes, the old ones go at once', same(v.asks, MINE) && calls.length === n + 1, [v, calls.length - n]);
  answer = { asks: ['Why does a ball spin?'] }; await p.select('.start select', 'en'); await rest(400); v = await view();
  ok('another language has its own, filled up to three', v.asks[0] === 'Why does a ball spin?' && v.asks.length === 3 && v.head === 'Picked for you' && calls.at(-1) === 'en', v);
  await p.select('.start select', 'hinglish'); await rest(200); v = await view(); ok('and back again is instant', same(v.asks, MINE), v);
  await p.evaluate(() => document.querySelector<HTMLElement>('.room-asks button')!.click()); await rest(150);
  ok('a tap puts it in the chat box', (await p.$eval('.box input[type=text]', (e) => (e as HTMLInputElement).value)) === MINE[0]);
  await p.click('.box .go'); await rest(300); ok('starting a lesson drops them, so the next ones fit what was learned', !(await p.evaluate(() => localStorage.getItem('samjhao:asks'))));
  await p.evaluate(() => { location.hash = ''; }); await clean(); await go({ fail: true }); await settled(); v = await view(); ok('without an answer the general ones are there', same(v.asks, ANY), v);
  await clean(); await go({ asks: MINE, ms: 7500 }); await settled(); v = await view(); ok('a very slow answer is not waited for', same(v.asks, ANY), v); await rest(2000); v = await view(); ok('and comes too late to change them', same(v.asks, ANY), v);
  ok('no errors in the page', !errors.length, errors); await p.close();
}
await browser.close(); console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); process.exit(bad ? 1 : 0);
