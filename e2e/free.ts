/** One lesson, then being asked to log in, which can be passed over, in real Chrome with a pretend Google. No models, so it costs nothing.
 * Start a server with its own data: `SAMJHAO_DATA=<new folder> SAMJHAO_BUDGET_USD=0 SAMJHAO_FREE_LESSONS=1 SAMJHAO_GOOGLE=http://localhost:3299 GOOGLE_CLIENT_ID=us GOOGLE_CLIENT_SECRET=shh PORT=3298 npx tsx server/index.ts`
 * then `npx tsx e2e/free.ts http://localhost:3298 <data folder> <out folder>` */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import puppeteer, { type Page } from 'puppeteer-core';
const [url, data, out] = process.argv.slice(2);
if (!url || !data || !out) throw new Error('Give a url, the data folder and an out folder.');
fs.mkdirSync(out, { recursive: true });
let yes = true, n = 0; const codes = new Map<string, URLSearchParams>();
const google = createServer(async (req, res) => {
  const u = new URL(req.url!, 'http://localhost');
  if (u.pathname === '/auth') {
    const q = u.searchParams, back = new URL(q.get('redirect_uri')!), code = Math.random().toString(36).slice(2);
    codes.set(code, q); back.searchParams.set('state', q.get('state')!); if (yes) back.searchParams.set('code', code); else back.searchParams.set('error', 'access_denied');
    return void res.writeHead(302, { location: String(back) }).end();
  }
  let body = ''; for await (const b of req) body += b;
  const q = codes.get(new URLSearchParams(body).get('code') ?? '')!;
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ id_token: `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'us', exp: Date.now() / 1000 + 60, nonce: q.get('nonce'), sub: `free-${Date.now()}`, name: 'Asha Rao', email: 'asha@example.com' })).toString('base64url')}.x` }));
}).listen(3299);
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
let bad = 0; const ok = (what: string, good: boolean, more: unknown = '') => { if (!good) bad++; console.log(good ? 'ok  ' : 'FAIL', what, good ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms)), said = (p: Page) => p.evaluate(() => document.body.innerText);
const used = (guest: string) => { const d = new DatabaseSync(`${data}/accounts.db`), k = createHash('sha256').update(guest).digest('hex'); d.prepare('INSERT INTO free (guest, address, at) VALUES (?, ?, ?)').run(k, `test${++n}`, Date.now()); d.close(); };
const counted = () => { const d = new DatabaseSync(`${data}/accounts.db`), r = d.prepare('SELECT COUNT(*) n FROM free').get() as { n: number }; d.close(); return r.n; };
const pdf = `${out}/notes.pdf`; fs.writeFileSync(pdf, '%PDF-1.4\nnot really');
for (const [size, w, h, lang] of [['desktop', 1280, 800, 'hinglish'], ['phone', 390, 844, 'ta']] as const) {
  console.log(`\n${size}`); const errors: string[] = [], p = await (await browser.createBrowserContext()).newPage(); p.setDefaultTimeout(8000); await p.setViewport({ width: w, height: h }); p.on('pageerror', (e: any) => errors.push(e.message));
  await p.goto(url); await p.evaluate((l) => localStorage.setItem('samjhao:lang', l), lang); await p.reload(); await p.waitForSelector('.start form'); await rest(500);
  const guest = (await p.evaluate(() => localStorage.getItem('samjhao:student')))!, before = counted();
  // With a PDF there are two cards in place of the button, and the first is the teacher.
  const start = async () => { const by = '.start form .go'; await p.waitForSelector(by); await p.click(by); };
  await p.type('.box textarea', 'Why is the sky blue?'); await start(); await rest(1200);
  ok('the first lesson is not held back, and one that fails is not counted', !(await p.$('dialog.log')) && counted() === before, [counted(), before]);
  // The page doesn't know yet that the free lesson is used, so it is told first. What they asked for is kept.
  await p.goto('about:blank'); await p.goto(url); await p.waitForSelector('.start form'); await rest(500); used(guest); await p.reload(); await p.waitForSelector('.start form'); await rest(800);
  await (await p.$('input[type=file]'))!.uploadFile(pdf); await p.type('.box textarea', 'only page two'); await start(); await p.waitForSelector('dialog.log[open]'); await rest(300);
  await p.screenshot({ path: `${out}/${size}-1-ask.png` });
  const fits = await p.$eval('dialog.log', (d) => { const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && d.scrollWidth <= d.clientWidth && [...d.querySelectorAll('button')].every((b) => b.offsetHeight >= 44); }); ok('the second asks them to log in, and it fits', fits);
  // The PDF is not a real one and there is no money, so the lesson fails after the server has let it in. What they asked for comes back.
  const closed = async (how: () => Promise<unknown>) => { const sent = p.waitForResponse((r) => r.url().endsWith('/api/lessons')); await how(); const let1 = (await sent).status(); await p.waitForSelector('.start form'); await rest(600); const good = let1 === 200 && !(await p.$('dialog.log')) && (await p.$eval('.box textarea', (i: any) => i.value)) === 'only page two' && /notes\.pdf/.test(await said(p)); await start(); await p.waitForSelector('dialog.log[open]'); await rest(200); return good; };
  ok('“Carry on” begins the lesson, and it asks again for the next one', await closed(() => p.click('dialog.log .choose button:not(.go)'))); ok('so does the cross', await closed(() => p.click('dialog.log .shut'))); ok('so does Escape', await closed(() => p.keyboard.press('Escape'))); ok('and a click beside it', await closed(() => p.mouse.click(5, 5)));
  const enter = async () => { await p.waitForSelector('dialog.log[open]'); await Promise.all([p.waitForNavigation(), p.click('dialog.log .go')]); await p.waitForSelector('.start form'); await rest(900); };
  yes = false; await enter(); ok('changing their mind at Google keeps what they asked, without a complaint', !(await p.$('dialog.log')) && !(await p.$('.start [role=alert]')) && (await p.$eval('.box textarea', (i: any) => i.value)) === 'only page two' && !(await p.$('.start .back'))); await start(); await rest(200);
  yes = true; await enter(); await p.waitForSelector('.start .back'); await p.screenshot({ path: `${out}/${size}-2-back.png` });
  ok('after logging in the PDF and the words are waiting', (await p.$eval('.box textarea', (i: any) => i.value)) === 'only page two' && /notes\.pdf/.test(await said(p)));
  const sent = p.waitForResponse((r) => r.url().endsWith('/api/lessons')); await start(); ok('and the lesson can start', (await sent).status() === 200); await rest(500);
  ok('no login is asked for again', !(await p.$('dialog.log'))); ok('nothing broke', !errors.length, errors);
}
// Coming back later: they can look around, and are asked only when they begin a lesson.
{ const p = await (await browser.createBrowserContext()).newPage(); p.setDefaultTimeout(12000); await p.goto(url); await p.waitForSelector('.start form'); await rest(500); used((await p.evaluate(() => localStorage.getItem('samjhao:student')))!);
  for (const at of ['#/you', '#/lesson/nothing', '#/']) { await p.goto('about:blank'); await p.goto(`${url}/${at}`); await rest(1500); ok(`nothing in the way at ${at}`, !(await p.$('dialog.log')) && (await said(p)).length > 20); }
  await p.type('.box textarea', 'Why is grass green?'); await p.waitForSelector('form .go'); await p.click('form .go'); ok('a new lesson asks them to log in', !!(await p.waitForSelector('dialog.log[open]').catch(() => null)));
  await p.screenshot({ path: `${out}/closed.png` }); await Promise.all([p.waitForNavigation(), p.click('dialog.log .go')]); await rest(1200); ok('and not after logging in', !(await p.$('dialog.log'))); }
// The server refuses nobody.
{ const g = '00000000-0000-4000-8000-0000000000aa'; used(g); const f = new FormData(); f.set('text', 'hi there'); const r = await fetch(`${url}/api/lessons`, { method: 'POST', headers: { 'x-student': g }, body: f }); ok('the server lets a second one in', r.status === 200, r.status); await r.body?.cancel(); }
await browser.close(); google.close(); console.log(bad ? `\n${bad} failed` : '\nall good'); process.exit(bad ? 1 : 0);
