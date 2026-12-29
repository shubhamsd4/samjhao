/** The start page in the colour of the teacher, in real Chrome: every teacher, every language, several sizes. Every call is faked, so it costs nothing. `npx tsx e2e/room.ts <url> <out folder> [sizes, like desktop,phone]`. Sizes can run side by side. */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import { LANGUAGES } from '../shared/languages.ts';
import { TEACHERS } from '../shared/teachers.ts';
const [url = 'http://localhost:3256', out = 'evals/out/room', only = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const shelf = [['Computer Basics', 2, 5, 'topic'], ['Friction ko samjho', 1, 5, 'topic'], ['Laws of Motion', 1, 8, 'pdf']].map(([title, n, of, kind], i) => ({ id: `room${i}`, title, n, of, kind, lang: 'hinglish', teacher: 'rao', at: 1e12 - i, marks: [], done: false }));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
for (const [name, w, h] of [['desktop', 1440, 900], ['wide', 1920, 1080], ['laptop', 1280, 720], ['narrow', 1024, 768], ['tablet', 820, 1100], ['phone', 390, 844], ['small-phone', 360, 640]] as [string, number, number][]) {
  if (only && !only.split(',').includes(name)) continue;
  console.log(`\n${name}`);
  const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = [], asked: string[] = [];
  await p.setViewport({ width: w, height: h }); p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.evaluateOnNewDocument((l) => { (globalThis as any).__name = (f: unknown) => f; if (!localStorage.getItem('samjhao:lessons')) { localStorage.setItem('samjhao:lessons', JSON.stringify(l)); localStorage.setItem('samjhao:teacher', 'rao'); } }, shelf as any);
  await p.setRequestInterception(true);
  p.on('request', (r) => { const u = new URL(r.url()); if (!u.pathname.startsWith('/api/')) return r.continue(); asked.push(u.pathname); return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(u.pathname === '/api/me' ? { user: null, google: false } : u.pathname === '/api/student' ? { facts: [{ id: 'a', fact: 'Cricket pasand hai', at: 1, kind: 'like' }], ideas: 0 } : {}) }); });
  const look = () => p.evaluate(() => {
    const b = (s: string) => document.querySelector(s)?.getBoundingClientRect(), out: string[] = [], main = [...document.querySelectorAll('.hero h1, .hero .what, .hero .box, .modes, .four')].map((e) => e.getBoundingClientRect());
    if (document.documentElement.scrollWidth > innerWidth) out.push('sideways');
    if (main.some((m, i) => main.slice(i + 1).some((n) => m.bottom > n.top + 1))) out.push('one thing over another');
    if (b('.box')!.bottom > innerHeight) out.push('box below the fold');
    if (b('.four')!.bottom > b('.how')!.top + 1) out.push('lessons over the link below');
    for (const e of document.querySelectorAll<HTMLElement>('.four li button, .hero h1')) if (e.scrollWidth > e.clientWidth + 1) out.push(`cut: ${e.textContent}`);
    if (innerWidth >= 1000 && b('.how')!.bottom > innerHeight) out.push('nothing shows there is more');
    return out;
  });
  await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.room-sitter .portrait'); await p.evaluate(() => document.fonts.ready); await rest(500);
  await p.screenshot({ path: `${out}/${name}.png` as `${string}.png` });
  ok('nothing overlaps or is cut', !(await look()).length, await look());
  for (const t of TEACHERS) {
    await p.evaluate((id) => localStorage.setItem('samjhao:teacher', id), t.id); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('.room-sitter .portrait'); await rest(450);
    const c = await p.evaluate(() => { const bg = (s: string) => { const e = document.querySelector(s); return e && getComputedStyle(e).backgroundColor; }; return { room: bg('.hero'), side: bg('.side-bar'), mini: bg('.side-bar .mini'), root: getComputedStyle(document.documentElement).getPropertyValue('--room') }; });
    const x = await look(); ok(`${t.name}: the room and the side bar share the colour`, c.root === t.bg && (w < 1000 || (!!c.side && c.side !== c.room)) && !x.length, [c, x]);
    if (name === 'desktop' || name === 'phone') await p.screenshot({ path: `${out}/${name}-${t.id}.png` as `${string}.png` });
  }
  const wrong: unknown[] = [];
  for (const l of LANGUAGES) { await p.select('.start select', l.id); await rest(90); const x = await look(); if (x.length) wrong.push([l.id, x]); if (l.id === 'ta' || l.id === 'ml') await p.screenshot({ path: `${out}/${name}-in-${l.id}.png` as `${string}.png` }); }
  ok('every language fits', !wrong.length, wrong); await p.select('.start select', 'hinglish'); await rest(100);
  await p.click('.choose .by'); await rest(250);
  ok('the list of teachers opens in full', await p.$eval('.pick', (e) => { const r = e.getBoundingClientRect(), m = document.elementFromPoint(r.left + 40, Math.min(r.bottom - 30, innerHeight - 5)); return !!m && e.contains(m) && r.top >= 0 && r.bottom <= document.querySelector('.hero')!.getBoundingClientRect().bottom; }));
  await p.screenshot({ path: `${out}/${name}-list.png` as `${string}.png` });
  await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('.pick button')][2].click()); await rest(500);
  ok('choosing another teacher changes the room at once', (await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--room'))) === TEACHERS[2].bg);
  const before = asked.filter((x) => /lessons$/.test(x)).length; await p.evaluate(() => document.querySelector<HTMLElement>('.four li button')!.click()); await rest(200);
  ok('a card opens its lesson and waits', !!(await p.$('.one-lesson[open] .learn')) && asked.filter((x) => /lessons$/.test(x)).length === before);
  await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.one-lesson')); await p.click('.way-exam:is(button)'); await p.type('.box textarea', 'heart'); await rest(300);
  ok('typing brings the lessons about it, and the ways of learning stay in sight', (await p.$eval('.four .shot', (e) => (e as HTMLImageElement).src)).endsWith('/heart.svg') && (await p.$$('.four li')).length === 4 && await p.$eval('.way-exam:is(button)', (e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }));
  await p.click('.four li button'); await p.waitForSelector('.one-lesson[open] .learn'); const sent = p.waitForRequest((r) => /\/api\/lessons$/.test(r.url()) && r.method() === 'POST', { timeout: 5000 }).then((r) => r.postData() ?? r.fetchPostData(), () => ''); await p.click('.one-lesson .learn'); const form = String(await sent);
  ok('it begins with its 3D model, in the way that was picked', /name="model"\s+heart/.test(form) && /name="mode"\s+exam/.test(form), form.slice(0, 300));
  ok('no errors in the page', !errors.length, errors); await p.close();
}
await browser.close(); console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); process.exit(bad ? 1 : 0);
