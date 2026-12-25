/** Logging in, two devices, logging out and deleting, in real Chrome with a pretend Google. No models, so it costs nothing.
 * Start a server that has its own data and knows the pretend Google:
 * `SAMJHAO_DATA=<new folder> SAMJHAO_GOOGLE=http://localhost:3299 GOOGLE_CLIENT_ID=us GOOGLE_CLIENT_SECRET=shh PORT=3292 npx tsx server/index.ts`
 * then `npx tsx e2e/login.ts http://localhost:3292 <out folder> [desktop|phone]` (one at a time) */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createServer } from 'node:http';
import puppeteer, { type Page } from 'puppeteer-core';
const [url, out, only = ''] = process.argv.slice(2);
if (!url || !out) throw new Error('Give a url and an out folder.');
fs.mkdirSync(out, { recursive: true });

/** The pretend Google: answers as whoever is set, and checks what a real one checks. */
let as = { sub: 'g1', name: 'Asha Rao', email: 'asha@example.com' }, mood: 'yes' | 'no' | 'broken' = 'yes';
const codes = new Map<string, URLSearchParams>();
const google = createServer(async (req, res) => {
  const u = new URL(req.url!, 'http://localhost');
  if (u.pathname === '/auth') {
    const q = u.searchParams, back = new URL(q.get('redirect_uri')!), code = Math.random().toString(36).slice(2);
    codes.set(code, q); back.searchParams.set('state', q.get('state')!);
    if (mood === 'no') back.searchParams.set('error', 'access_denied'); else back.searchParams.set('code', code);
    return void res.writeHead(302, { location: String(back) }).end();
  }
  let body = ''; for await (const b of req) body += b;
  const f = new URLSearchParams(body), q = codes.get(f.get('code') ?? ''); codes.delete(f.get('code') ?? '');
  const good = mood === 'yes' && q && f.get('client_secret') === 'shh' && f.get('redirect_uri') === q.get('redirect_uri') && createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url') === q.get('code_challenge');
  res.writeHead(good ? 200 : 400, { 'content-type': 'application/json' }).end(JSON.stringify(good ? { id_token: `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'us', exp: Date.now() / 1000 + 600, nonce: q.get('nonce'), ...as })).toString('base64url')}.x` } : { error: 'invalid_grant' }));
}).listen(3299);

const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const entry = (id: string, title: string, n: number) => ({ id, title, kind: 'topic', lang: 'hinglish', teacher: 'meera', at: Date.now(), n, of: 6, done: false, marks: {} });

for (const [size, w, h] of ([['desktop', 1280, 860], ['phone', 390, 844]] as const).filter(([s]) => !only || s === only)) {
  console.log(`\n${size}`); mood = 'yes'; as = { sub: `g1-${Date.now()}`, name: 'Asha Rao', email: 'asha@example.com' };
  const asha = as, phone = w < 1000, errors: string[] = [];
  const device = async (shelf?: unknown[]) => {
    const p = await (await browser.createBrowserContext()).newPage(); p.setDefaultTimeout(8000); await p.setViewport({ width: w, height: h });
    p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(url); if (shelf) { await p.evaluate((l) => { localStorage.setItem('samjhao:lessons', JSON.stringify(l)); localStorage.setItem('samjhao:place:aaa', '2'); }, shelf as any); await p.reload(); }
    return p;
  };
  const bar = async (p: Page) => { if (phone && !(await p.$('.drawer .side-bar'))) { await p.waitForSelector('.menu'); await p.click('.menu'); } await p.waitForSelector('.side-bar'); await rest(300); return p.$eval('.side-bar', (e) => (e as HTMLElement).innerText); };
  const press = (p: Page, label: string, inside = 'body') => p.evaluate((t, i) => { const b = [...document.querySelectorAll<HTMLElement>(`${i} button`)].find((x) => (x.innerText + (x.ariaLabel ?? '')).includes(t)); if (!b) throw new Error('No button: ' + t); b.click(); }, label, inside);
  const enter = async (p: Page) => { await bar(p); await Promise.all([p.waitForNavigation(), press(p, 'Log in with Google')]); await p.waitForFunction(() => !!localStorage.getItem('samjhao:account')); await rest(500); return bar(p); };
  const api = (p: Page, path: string, more: object = {}) => p.evaluate(async (a, m) => { const r = await fetch(a, { ...m, headers: { 'content-type': 'application/json', 'x-student': localStorage.getItem('samjhao:student') ?? '' } }); return r.json(); }, path, more as any);
  const back = (p: Page) => p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });

  const a = await device([entry('aaa', 'Light and refraction', 3), entry('bbb', 'Why is the sky blue?', 1)]);
  await bar(a); // It makes the browser's own id.
  await api(a, '/api/student/facts', { method: 'POST', body: JSON.stringify({ type: 'interest', fact: 'Plays a lot of cricket' }) });
  await a.goto('about:blank'); await a.goto(url); const before = await bar(a); await a.screenshot({ path: `${out}/${size}-1-guest.png` });
  ok('a guest can use it, and sees the way to log in', /Log in with Google/.test(before) && /Light and refraction/.test(before), before);
  const least = phone ? 44 : 36, small = await a.$$eval('.side-bar button', (b, m) => b.filter((x) => x.offsetHeight < m).map((x) => x.innerText), least); ok('every button is big enough', !small.length, small);
  const guest = await a.evaluate(() => localStorage.getItem('samjhao:student'));

  mood = 'no'; await Promise.all([a.waitForNavigation(), press(a, 'Log in with Google')]); await rest(300);
  ok('changing your mind at Google brings you back quietly', !/could not/.test(await a.evaluate(() => document.body.innerText)) && !(await a.evaluate(() => location.search)));
  mood = 'broken'; await bar(a); await Promise.all([a.waitForNavigation(), press(a, 'Log in with Google')]); await rest(300);
  ok('a failed login says so, and keeps everything', /You could not be logged in/.test(await a.evaluate(() => document.body.innerText)) && /Light and refraction/.test(await bar(a)) && !(await a.evaluate(() => location.search)));
  await a.screenshot({ path: `${out}/${size}-2-failed.png` });

  mood = 'yes'; await a.goto(`${url}/#/you`); await a.waitForSelector('.known'); const inside = await enter(a); await a.screenshot({ path: `${out}/${size}-3-in.png` });
  ok('after logging in they are back where they were', (await a.evaluate(() => location.hash)) === '#/you');
  ok('with their name, lessons and what the teacher knows', /Asha Rao/.test(inside) && /Light and refraction/.test(inside) && /Plays a lot of cricket/.test(inside) && !/Log in/.test(inside), inside);
  ok('no script can read the login', !/samjhao/.test(await a.evaluate(() => document.cookie)));
  ok('nothing is left under the guest', !(await (await fetch(`${url}/api/student`, { headers: { 'x-student': guest! } })).json()).facts.length);

  const b = await device(), there = await enter(b);
  ok('another device has it all', /Light and refraction/.test(there) && /sky blue/.test(there) && /Plays a lot of cricket/.test(there), there);
  ok('and the place in the lesson', (await b.evaluate(() => localStorage.getItem('samjhao:place:aaa'))) === '2');
  await press(b, 'Rename or remove Why is'); await b.waitForSelector('.edit input'); await b.$eval('.edit input', (x) => (x as HTMLInputElement).select()); await b.type('.edit input', 'Blue sky'); await press(b, 'Save', '.edit'); await rest(1300);
  await back(a); await rest(600); ok('a new name shows up on the first', /Blue sky/.test(await bar(a)));
  await press(a, 'Rename or remove Blue sky'); await a.waitForSelector('.edit input'); await press(a, 'Remove', '.edit'); await rest(200); await press(a, 'Remove', '.edit'); await rest(1300);
  await back(b); await rest(600); ok('and a removed lesson goes from the second', !/Blue sky/.test(await bar(b)), await bar(b));

  await press(b, 'Asha Rao'); await rest(300); await b.screenshot({ path: `${out}/${size}-4-menu.png` });
  await Promise.all([b.waitForNavigation(), press(b, 'Log out')]); await rest(500); const after = await bar(b);
  ok('logging out leaves nothing in this browser', /Log in with Google/.test(after) && !/Light and refraction|cricket/.test(after) && !(await b.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('samjhao:place') || k === 'samjhao:account'))), after);
  await back(a); await rest(500); ok('and the first device stays logged in', /Asha Rao/.test(await bar(a)));
  as = { sub: `g2-${Date.now()}`, name: 'Ravi', email: 'ravi@example.com' }; const ravi = await enter(b);
  ok('someone else sees only their own', /Ravi/.test(ravi) && !/Light and refraction|cricket/.test(ravi), ravi);

  as = asha; await a.goto(`${url}/#/you`); await a.reload(); await a.waitForSelector('.known .all'); await rest(500); if (phone && await a.$('.drawer .side-bar')) await a.keyboard.press('Escape');
  await press(a, 'Delete my account', '.known main > .all, .known main'); await a.waitForSelector('.sure'); await rest(200); await a.screenshot({ path: `${out}/${size}-5-delete.png` });
  ok('deleting the account asks first, on the safe answer', (await a.evaluate(() => (document.activeElement as HTMLElement).innerText)) === 'Keep it');
  await Promise.all([a.waitForNavigation(), press(a, 'Delete my account', '.sure')]); await rest(500); ok('and then it is gone', !/Asha|Light and|cricket/.test(await bar(a)));
  const again = await enter(a); ok('logging in again starts empty', /Asha Rao/.test(again) && !/Light and|cricket/.test(again), again);
  ok('no errors in the browser', !errors.length, errors);
}
await browser.close(); google.close();
console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); process.exit(bad ? 1 : 0);
