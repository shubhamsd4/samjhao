/** The side bar in real Chrome. Voice, listening and writing are faked, so it costs nothing. `npx tsx e2e/sidebar.ts <url> <out folder> [desktop|phone]` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer, { type Page } from 'puppeteer-core';
const [url = 'http://localhost:3240', out = 'evals/out/sidebar', only = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const base = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../evals/fixtures/light.json'), 'utf8'));
base.sources.forEach((s: any) => { s.kind = 'pdf'; });
const made = (id: string, title: string, kind = 'topic') => ({ ...structuredClone(base), id, title, kind, intro: [], steps: base.steps.map((s: any) => ({ ...s, state: 'full', slide: { ...s.slide, kind: 'made', cite: undefined, visual: { type: 'points', items: ['One', 'Two'] } } })) });
const LESSONS: Record<string, any> = { aaa: made('aaa', 'Light and refraction, explained with a glass of water'), bbb: made('bbb', 'Why is the sky blue?'), ccc: made('ccc', 'Known already') };
// Nothing left to teach in it, so it is over at once.
LESSONS.ccc.steps.forEach((s: any) => { s.state = 'known'; });
const wav = (() => { const n = 8000 * 1.5, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function tab(w: number, h: number, shelf: unknown[] | null, me: unknown = { ok: true }) {
  const ctx = await browser.createBrowserContext(), p = await ctx.newPage(), errors: string[] = [];
  await p.setViewport({ width: w, height: h });
  // A busy computer can take a while to load a page.
  const quick = p.setDefaultTimeout.bind(p); p.setDefaultTimeout = (ms) => { quick(ms); p.setDefaultNavigationTimeout(30_000); };
  p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
  await p.evaluateOnNewDocument((list) => {
    (globalThis as any).__name = (f: unknown) => f;
    if (list && !localStorage.getItem('samjhao:lessons')) { localStorage.setItem('samjhao:lessons', JSON.stringify(list)); localStorage.setItem('samjhao:place:aaa', '2'); }
   
    const all: any[] = (window as any).__mics = [], Real = window.WebSocket;
    (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const w: any = { readyState: 1, send() {}, close() { w.readyState = 3; } }; all.push(w); setTimeout(() => w.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return w; } });
  }, shelf as any);
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url()), id = u.pathname.match(/^\/api\/lessons\/(\w+)/)?.[1], json = (x: unknown, status = 200) => r.respond({ status, contentType: 'application/json', body: JSON.stringify(x) });
    if (!u.pathname.startsWith('/api/')) return r.continue();
    if (u.pathname === '/api/me') return json(me);
    if (u.pathname === '/api/net') return r.respond({ status: 200, contentType: 'text/event-stream', body: 'data: ok\n\n' });
    if (u.pathname.endsWith('/cues')) return json({});
    if (u.pathname.endsWith('/wonder')) return json({ line: null });
    if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav });
    if (id && /\/draw\//.test(u.pathname)) return json({ svg: null });
    if (id && u.pathname.endsWith(id)) return LESSONS[id] ? json(LESSONS[id]) : json({ error: 'This lesson was not found.' }, 404);
    if (u.pathname === '/api/student' && r.method() === 'GET') return json({ facts: [{ id: 1, type: 'plan', fact: 'Has a board exam coming up.', at: 1 }, { id: 2, type: 'interest', fact: 'Plays a lot of cricket.', at: 2 }], ideas: 0, skills: [], notes: [] });
    return json({ ok: true });
  });
  return { p, errors };
}
const entry = (id: string, at: number, n: number, marks = {}) => ({ id, title: LESSONS[id].title, kind: 'topic', lang: 'hinglish', teacher: 'meera', at, n, of: LESSONS[id].steps.length, done: false, marks });
const S = LESSONS.aaa.steps, SHELF = [entry('aaa', 2, 3, { [S[0].id]: 'first', [S[1].id]: 'skipped' }), entry('bbb', 1, 1)];
const text = (p: Page, s: string) => p.$eval(s, (e) => (e as HTMLElement).innerText).catch(() => '');
const place = (p: Page) => text(p, '.live .place');
const mics = (p: Page) => p.evaluate(() => (window as any).__mics.filter((w: any) => w.readyState === 1).length);
const paused = (p: Page) => p.evaluate(() => !!document.querySelector('.controls [aria-label="Aage badho"]'));
const click = (p: Page, label: string) => p.evaluate((t) => { const b = [...document.querySelectorAll<HTMLElement>('.side-bar button')].find((x) => x.innerText.includes(t) || x.ariaLabel?.includes(t)); b?.click(); return !!b; }, label);
const hash = (p: Page) => p.evaluate(() => location.hash);

for (const [name, w, h] of [['desktop', 1440, 900], ['phone', 390, 844]] as [string, number, number][]) {
  if (only && only !== name) continue;
  console.log(`\n${name}`);
  const phone = name === 'phone', shot = async (p: Page, n: string) => { await rest(350); await p.screenshot({ path: `${out}/${name}-${n}.png` as `${string}.png` }); };
  const { p, errors } = await tab(w, h, SHELF); p.setDefaultTimeout(6000);
  const openBar = async () => { if (!(await p.$('.side-bar'))) { await p.click('.menu'); await p.waitForSelector('.side-bar'); await rest(250); } };
  await p.goto(url); await p.waitForSelector('.box'); await shot(p, '1-start');
  ok('no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await openBar(); if (phone) await shot(p, '2-drawer');
  // A finger needs 44, a mouse 36.
  const least = w < 1000 ? 44 : 36, small = await p.$$eval('.side-bar button', (b, least) => b.filter((x) => x.offsetHeight > 0 && (x.offsetHeight < least || x.offsetWidth < least)).map((x) => x.innerText || x.ariaLabel), least);
  ok(`every button is at least ${least} px`, !small.length, small);
  // The ideas of a lesson that isn't open.
  const folds = (s: string) => p.$eval(s, (x) => x.getAttribute('aria-expanded')), rows = (s: string) => p.$$eval(`${s} .path button`, (b) => b.map((x) => x.className));
  ok('ideas are folded away at first', (await folds('.last .fold')) === 'false' && (await folds('.peek')) === 'false' && !(await p.$('.path')));
  await p.click('.last .fold'); await p.waitForSelector('.last .path');
  const kept = await rows('.last'); ok('all ideas of the last lesson, and how each went', kept.length === S.length && kept.slice(0, 4).join() === 'done,skipped,now,coming', kept); await shot(p, '2-all-ideas');
  await p.click('.peek'); await p.waitForSelector('.entry + .path'); const other = await rows('li'); ok('an earlier lesson opens too, with nothing begun', other.length >= S.length && !(await p.$('.entry + .path .now')), other); await shot(p, '2-two-open');
  ok('still no sideways scrolling', await p.$eval('.shelf', (e) => e.scrollWidth <= e.clientWidth));
  const tight = await p.$$eval('.shelf button', (b, least) => b.filter((x) => x.offsetHeight > 0 && (x.offsetHeight < least || x.offsetWidth < least)).map((x) => x.innerText || x.ariaLabel), least); ok('the ideas are big enough to press', !tight.length, tight);
  await p.click('.last .fold'); await p.click('.peek'); await rest(100); ok('both fold away again', !(await p.$('.path')));
  await click(p, 'Light and refraction'); await p.waitForSelector('.live .made-slide');
  ok('opens an old lesson at the right idea', (await place(p)) === `${S.length} mein se 3`, await place(p)); ok('its address', (await hash(p)) === '#/lesson/aaa');
  await shot(p, '3-lesson');
  await p.click('.menu'); await p.waitForSelector('.side-bar'); ok('the lesson waits behind the side bar', await paused(p));
  const states = await p.$$eval('.path button', (b) => b.map((x) => x.className)); ok('ideas show how they went', states.slice(0, 4).join() === 'done,skipped,now,coming', states);
  await shot(p, '4-ideas');
  await p.keyboard.press('Escape'); await rest(200); ok('Escape closes it and the lesson carries on', !(await p.$('.side-bar')) && !(await paused(p)));
  ok('focus returns to the button', await p.evaluate(() => document.activeElement?.className === 'menu'));
  await p.click('.menu'); await p.waitForSelector('.path'); await click(p, S[4].idea); await rest(400);
  ok('jumps to a chosen idea', (await place(p)) === `${S.length} mein se 5` && !(await paused(p)), await place(p));
  ok('focus stays on the page after a jump', await p.evaluate(() => !document.querySelector('dialog[open]')));
  await p.click('.menu'); await p.waitForSelector('.side-bar'); await click(p, 'sky blue'); await rest(900);
  ok('switches lessons while speaking', (await place(p)) === `${S.length} mein se 1` && (await hash(p)) === '#/lesson/bbb', await text(p, '.live header')); 
  // The old one closes and the new one opens within a moment. After that it has to stay at one.
  for (let i = 0; i < 25 && (await mics(p)) !== 1; i++) await rest(200);
  await rest(600); ok('only one microphone is on', (await mics(p)) === 1, await mics(p));
  await p.goBack(); await rest(500); ok('back goes to the first lesson and stops the second', (await hash(p)) === '#/lesson/aaa' && (await mics(p)) === 0 && !!(await p.$('.big')), await hash(p));
  ok('its place was kept', (await text(p, '.big')).includes(`${S.length} mein se 5`), await text(p, '.big')); await shot(p, '5-come-back');
  await p.goForward(); await rest(500); ok('forward goes to the second', (await hash(p)) === '#/lesson/bbb' && (await text(p, 'h1')).includes('sky'));
  await p.goBack(); await p.reload(); await p.waitForSelector('.big'); ok('reload stays on the lesson', (await text(p, '.big')).includes('mein se 5'));
  await p.select('select', 'en'); await rest(100); ok('another language says it makes a new lesson', (await text(p, '.note')).includes('new lesson')); await shot(p, '6-language');
  await p.goto(`${url}/#/settings`); await p.waitForSelector('.box'); ok('the old settings address opens the start screen', !(await p.$('.settings')));
  await openBar(); await click(p, 'New lesson'); await p.waitForSelector('.box'); await rest(200);
  const dots = async (name: string) => { const e = await p.waitForSelector(`.side-bar .dot[aria-label="Options for ${name}"]`), box = await e!.boundingBox(); await p.mouse.move(box!.x - 60, box!.y + 8); await rest(60); await p.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2); await rest(180); return box!; };
  const at = () => p.evaluate(() => (document.activeElement as HTMLElement)?.ariaLabel || (document.activeElement as HTMLElement)?.innerText || ''), menu = () => p.$eval('.options-menu:popover-open', (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, says: (e as HTMLElement).innerText.replace(/\s+/g, ' ').trim() }; }).catch(() => null);
  await openBar(); const why = (await p.$$eval('.side-bar .dot[aria-label^="Options for"]', (e) => e.map((x) => x.ariaLabel!.slice(12)))).find((x) => x.startsWith('Why'))!, first = (await p.$$eval('.side-bar .dot[aria-label^="Options for"]', (e) => e.map((x) => x.ariaLabel!.slice(12))))[0];
  const b1 = await dots(why), m1 = await menu(); await shot(p, '7-options');
  ok('the dots open a small menu right under them, all of it in view', !!m1 && m1.says === 'Rename Delete' && Math.abs(m1.t - (b1.y + b1.height)) < 12 && m1.l >= 0 && m1.r <= w && m1.b <= h, [b1, m1]); ok('ready for the keyboard', (await at()) === 'Rename', await at()); ok('its buttons are big enough', await p.$$eval('.options-menu:popover-open button', (e, m) => e.length === 2 && e.every((x) => (x as HTMLElement).offsetHeight >= m), w < 1000 ? 44 : 36));
  await p.keyboard.press('ArrowDown'); ok('arrows move in it', (await at()) === 'Delete'); await p.keyboard.press('Escape'); await rest(120); ok('Escape closes it, and only it', !(await menu()) && !!(await p.$('.side-bar')) && (await at()) === `Options for ${why}`, await at());
  await dots(why); await dots(why); ok('a second tap on the dots closes it', !(await menu())); await dots(why); await p.mouse.click(b1.x - 40, 14); await rest(150); ok('so does a tap elsewhere', !(await menu()) && !!(await p.$('.side-bar')));
  if (first !== why) { await dots(first); ok('the lesson on top has the same menu', (await menu())?.says === 'Rename Delete'); await shot(p, '7-options-top'); await p.keyboard.press('Escape'); await rest(100); }
  await dots(why); await p.keyboard.press('Enter'); await p.waitForSelector('.rename'); await rest(80); ok('Rename turns the name into a box, in its place, with all of it chosen', await p.$eval('.rename', (e) => { const i = e as HTMLInputElement; return document.activeElement === i && i.selectionStart === 0 && i.selectionEnd === i.value.length; })); await shot(p, '8-rename');
  await p.keyboard.type('Something else'); await p.keyboard.press('Escape'); await rest(120); ok('Escape leaves the name as it was', !(await p.$('.rename')) && (await text(p, '.shelf')).includes(why) && !!(await p.$('.side-bar')) && (await at()) === `Options for ${why}`, await at());
  await dots(why); await p.keyboard.press('Enter'); await p.waitForSelector('.rename'); await p.keyboard.type('Blue sky'); await p.keyboard.press('Enter'); await rest(120); ok('Enter renames', (await text(p, '.shelf')).includes('Blue sky') && !(await p.$('.rename')));
  await dots('Blue sky'); await p.keyboard.press('Enter'); await p.waitForSelector('.rename'); await p.keyboard.type('Neela aasman'); await p.mouse.click(b1.x - 40, 14); await rest(150); ok('and so does a tap elsewhere', (await text(p, '.shelf')).includes('Neela aasman'));
  await dots('Neela aasman'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForSelector('.sure[open]'); await rest(150); ok('Delete asks first, on the safe answer', (await at()) === 'Cancel' && /Neela aasman/.test(await text(p, '.sure'))); await shot(p, '9-delete');
  await p.keyboard.press('Escape'); await rest(150); ok('Cancel keeps it', !(await p.$('.sure')) && (await text(p, '.shelf')).includes('Neela aasman') && !!(await p.$('.side-bar')));
  await dots('Neela aasman'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForSelector('.sure[open]'); await p.click('.sure .danger'); await rest(200);
  ok('deletes only that one', !(await text(p, '.shelf')).includes('Neela aasman') && (await text(p, '.shelf')).includes('Light'));
  // The name at the top left goes home from everywhere, also out of a running lesson.
  await p.goto(`${url}/#/you`); { const name = phone ? '.top .name' : '.side-bar .name'; await p.waitForSelector(name); await rest(300); await p.click(name); } await p.waitForSelector('.start form'); ok('the name opens the home page', (await hash(p)) === '#/');
  await openBar(); await click(p, 'Light and refraction'); await p.waitForSelector('.live .made-slide'); await p.click('.menu'); await p.waitForSelector('.side-bar .name'); await rest(300); await p.click('.side-bar .name'); await p.waitForSelector('.start form'); await rest(400);
  ok('also from a lesson, which stops', (await hash(p)) === '#/' && !(await p.$('.live')) && (await mics(p)) === 0, await hash(p)); await shot(p, '8-home');
  await p.goto(`${url}/#/lesson/zzz`); await rest(500); ok('a missing lesson says so', (await text(p, 'h1')).includes('ab nahi'));
  ok('no errors in the page', !errors.length, errors); await p.close();

  const e = await tab(w, h, null); await e.p.goto(url); await e.p.waitForSelector('.box'); { await e.p.click('.menu'); await e.p.waitForSelector('.side-bar'); }
  ok('an empty list has one short line', (await text(e.p, '.shelf > p')).trim() === 'Lessons you start will show up here.'); await shot(e.p, '10-empty'); await e.p.close();

  // In a tab of its own, because it changes where they are in the other lesson.
  { const c = (await tab(w, h, SHELF)).p; c.setDefaultTimeout(12_000); await c.goto(url); await c.waitForSelector('.box'); if (phone) await c.click('.menu'); await c.waitForSelector('.peek');
    await c.focus('.peek'); await c.keyboard.press('Enter'); await c.waitForSelector('.entry + .path'); await c.evaluate((t) => [...document.querySelectorAll<HTMLElement>('.entry + .path button')].find((x) => x.innerText.includes(t))!.click(), S[3].idea);
    await c.waitForSelector('.live .made-slide'); ok('choosing an idea opens that lesson there', (await place(c)) === `${S.length} mein se 4` && (await hash(c)) === '#/lesson/bbb', await place(c)); await c.close(); }

  // When the free lesson is used, logging in is the only way on from the end of a lesson.
  for (const [what, me, both] of [['a guest with none left', { user: null, google: true, left: 0 }, false], ['a guest with one left', { user: null, google: true, left: 1 }, true]] as const) {
    const g = (await tab(w, h, [...SHELF, entry('ccc', 0, 1)], me)).p; g.setDefaultTimeout(12_000); await g.goto(`${url}/#/lesson/ccc`); await g.waitForSelector('.pane .big'); await g.click('.pane .big'); await g.waitForSelector('.join .big');
    const says = await g.$$eval('.join button', (b) => b.map((x) => (x as HTMLElement).innerText.trim())); ok(`the end, for ${what}`, says[0].includes('Google') && says.length === (both ? 2 : 1), says); await shot(g, `11-end-${both ? 'one' : 'none'}`);
    if (!both) { await g.click('.menu'); await g.waitForSelector('.side-bar'); await click(g, 'New lesson'); await g.waitForSelector('.start form'); await rest(500); ok('a new page opens without asking', !(await g.$('dialog.log'))); await g.type('.row input[type=text]', 'Why is grass green?'); await g.waitForSelector('form .go'); await g.click('form .go'); ok('and a new lesson asks them to log in', !!(await g.waitForSelector('dialog.log[open]').catch(() => null))); await shot(g, '12-closed'); await g.goto(`${url}/#/lesson/aaa`); await rest(400); await g.reload(); await rest(1200); ok('an unfinished lesson can still be finished', !(await g.$('dialog.log')) && !!(await g.$('.pane .big'))); } await g.close();
  }

  // Keyboard only.
  const k = (await tab(w, h, SHELF)).p; k.setDefaultTimeout(6000); await k.goto(url); await k.waitForSelector('.box'); await k.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  const reach = async (want: string) => { for (let i = 0; i < 30; i++) { if (await k.evaluate((t) => { const a = document.activeElement as HTMLElement; return (a?.innerText + ' ' + a?.ariaLabel).includes(t); }, want)) return true; await k.keyboard.press('Tab'); } return false; };
  await k.focus(phone ? '.menu' : '.new'); if (phone) { await k.keyboard.press('Enter'); await rest(300); } else for (const _ of [1, 2, 3]) { await k.keyboard.down('Shift'); await k.keyboard.press('Tab'); await k.keyboard.up('Shift'); }
  ok('keyboard reaches a lesson', await reach('Light and refraction')); await k.keyboard.press('Enter'); await k.waitForSelector('.live .made-slide'); await rest(200);
  await k.focus('.live .menu'); await k.keyboard.press('Enter'); await k.waitForSelector('.path'); ok('keyboard reaches an idea', await reach(S[3].idea)); await k.keyboard.press('Enter'); await rest(400);
  ok('keyboard jumps there', (await place(k)) === `${S.length} mein se 4`, await place(k)); await k.close();
}
console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); await browser.close(); process.exit(bad ? 1 : 0);
