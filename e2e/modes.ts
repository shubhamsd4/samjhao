/** The ways of learning in real Chrome, against the real server with a made-up world around it, so it costs nothing.
 * `sh e2e/study-server.sh <folder> 3390 <mp3>`, then `npx tsx e2e/modes.ts <port> <out folder> <a PDF> <that folder>` */
import fs from 'node:fs';
import path from 'node:path';
import { TEACHERS } from '../shared/teachers.ts';
import { LANGUAGES } from '../shared/languages.ts';
import { kit, launch, rest, tally, world, type Kit } from './study-kit.ts';
const [port, out, pdf, home] = process.argv.slice(2), url = `http://localhost:${port}`, w = world(Number(port)), b = await launch();
const on = (k: Kit) => k.p.evaluate(() => [...document.querySelectorAll('.ways [aria-pressed=true]')].map((e) => /way-\w+/.exec(e.className)![0]).join());
const pose = (k: Kit) => k.p.evaluate(() => document.querySelector('.room-sitter .portrait')!.getAttribute('data-mood'));
/** Where each icon sits in its button, and how big it is. */
const icons = (k: Kit) => k.p.evaluate(() => new Set([...document.querySelectorAll('.ways .modes button')].map((b) => { const r = b.getBoundingClientRect(), s = b.querySelector('svg')!.getBoundingClientRect(); return [r.right - s.right, r.bottom - s.bottom, s.width].map(Math.round).join(); })).size);
/** A saved lesson with six full slides, in the middle of being taught. */
const inLesson = async (k: Kit) => { const l = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../evals/fixtures/light.json'), 'utf8')), id = `modes-${Math.random().toString(36).slice(2, 8)}`; fs.writeFileSync(`${home}/data/lessons/${id}.json`, JSON.stringify({ ...l, id, topic: 'light', teacher: 'meera', mode: 'exam', intro: [] })); await k.p.goto(`${url}/#/lesson/${id}`); await k.p.reload(); await k.p.waitForSelector('.start .big'); await k.p.click('.start .big'); await k.p.waitForSelector('.switch', { timeout: 20_000 }); return id; };
const made = (k: Kit) => k.p.evaluate(async () => { const id = location.hash.split('/').pop()!; return id && id.length > 6 ? (await (await fetch(`/api/lessons/${id}`)).json()) as any : null; });
const sent = (k: Kit) => { const got: string[] = []; k.p.on('request', (r) => { if (/\/api\/lessons(\/[^/]+\/mode)?$/.test(r.url()) && r.method() === 'POST') got.push(/\/mode$/.test(r.url()) ? `switch ${JSON.parse(r.postData()!).mode}` : `${/name="mode"\s+(\w+)/.exec(r.postData() ?? '')?.[1] ?? '-'} ${/name="how"\s+(\w+)/.exec(r.postData() ?? '')?.[1] ?? '-'}`); }); return got; };
const open = async (name: string, o: object = {}) => { const k = await kit(b, url, out, name, { text: true, ...o }); await k.p.goto(url); await k.p.waitForSelector('.modes'); await rest(400); return k; };
const add = async (k: Kit) => { await ((await k.p.$('.start input[type=file]')) as any).uploadFile(pdf); await k.p.waitForSelector('.own'); };
/** Every word of the cards is inside its card, and nothing is wider than the screen. */
const fits = (k: Kit) => k.p.evaluate(() => { const bad: string[] = []; if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways');
  for (const c of document.querySelectorAll<HTMLElement>('.modes button, .own')) { const r = c.getBoundingClientRect(); for (const e of c.querySelectorAll<HTMLElement>('b, small')) { const g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(); if (getComputedStyle(e).clipPath === 'none' && (t.left < r.left || t.right > r.right || t.top < r.top - 1 || t.bottom > r.bottom + 1)) bad.push(e.textContent!); } }
  const go = document.querySelector('.box .row > :last-child')!.getBoundingClientRect(); for (const e of document.querySelectorAll('.box .with > *')) if (e.getBoundingClientRect().right > go.left + 1) bad.push(`under the button: ${e.className || e.tagName}`);
  return bad; });

const jobs: (() => Promise<void>)[] = [
  async () => {
    const k = await open('topic'), got = sent(k); k.ok('the normal one is chosen at first', (await on(k)) === 'way-normal'); k.ok('no “by myself” without a PDF', !(await k.p.$('.own')));
    await k.click('.way-exam:is(button)'); await rest(500); k.ok('a click chooses another and the teacher takes up its thing', (await on(k)) === 'way-exam' && (await pose(k)) === 'marking'); k.ok('the icons stay in line', (await icons(k)) === 1);
    await k.p.type('.box textarea', 'friction'); await k.p.keyboard.press('Enter'); await k.until('Enter starts it, with the mode', async () => got[0] === 'exam -', 5000); await k.until('the lesson has it', async () => (await made(k))?.mode === 'exam', 20_000); k.ok('no errors in the page', !k.errors.length, k.errors);
  },
  async () => {
    const k = await open('switch'), got = sent(k); await inLesson(k); await k.until('the header names the mode', async () => (await k.text('.switch > button')) === 'Exam'); await k.shot('lesson');
    await k.click('.switch > button'); await k.until('it opens the others', async () => !!(await k.p.$('.switch-panel .modes'))); await rest(200); await k.shot('panel');
    await k.p.keyboard.press('Escape'); k.ok('Escape closes it', !(await k.p.$('.switch-panel'))); await k.click('.switch > button'); await k.click('.switch-panel .way-fast:is(button)');
    await k.until('choosing one sends it and the header follows', async () => got[0] === 'switch fast' && (await k.text('.switch > button')) === 'Jaldi'); await rest(1500);
    const saved = await made(k); k.ok('what is on screen stays, and the rest is planned anew', saved.steps[0].idea === 'Har material mein light ki speed' && saved.steps.some((x: any) => x.idea === 'Idea 1' || x.title === 'Idea 1'), saved.steps.map((x: any) => [x.idea, x.state])); k.ok('the server keeps it', saved.mode === 'fast', saved.mode);
    await k.p.mouse.click(300, 500); k.ok('a click elsewhere closes it', !(await k.p.$('.switch-panel')));
    await k.p.setOfflineMode(true); await k.click('.switch > button'); await k.click('.switch-panel .way-exam:is(button)'); await k.until('without internet it goes back', async () => (await k.text('.switch > button')) === 'Jaldi'); await k.p.setOfflineMode(false);
    k.ok('no errors in the page', !k.errors.filter((e) => !/fetch/i.test(e)).length, k.errors);
  },
  async () => {
    const k = await open('own'); await add(k); k.ok('a PDF does not choose for them', (await on(k)) === 'way-normal'); await k.click('.own'); k.ok('“by myself” can be chosen', (await on(k)) === 'way-self'); await k.shot('start');
    await k.click('.files button'); await rest(200); k.ok('without the PDF it is the normal one again', (await on(k)) === 'way-normal'); await add(k);
    await k.click('.own'); await k.click('form .go'); await k.until('it opens the reading screen', async () => !!(await k.p.$('.study')), 20_000); k.ok('which has no mode', !(await k.p.$('.switch'))); k.ok('no errors in the page', !k.errors.length, k.errors);
  },
  async () => {
    const k = await open('phone', { w: 390, h: 844, touch: true }); await add(k); await k.click('.way-fast:is(button)'); k.ok('says what the picked one means', (await k.text('.ways > .mode-means')).length > 5); await k.click('form .go');
    await k.until('starts with a PDF and a mode', async () => (await made(k))?.mode === 'fast', 45_000); await inLesson(k); await k.shot('lesson'); await k.click('.switch > button'); await rest(300); await k.shot('panel');
    k.ok('the panel is on the screen', await k.p.$eval('.switch-panel', (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })); k.ok('the header is not too wide', await k.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); k.ok('no errors in the page', !k.errors.length, k.errors);
  },
  ...([['wide', 1440, 900], ['tablet', 820, 1100], ['mobile', 390, 844], ['small', 360, 640]] as const).map(([name, width, height]) => async () => {
    const k = await open(name, { w: width, h: height }); await add(k); const wrong: unknown[] = [];
    for (const l of LANGUAGES) { await k.p.select('.start select', l.id); await rest(120); const x = await fits(k); if (x.length) { wrong.push([l.id, x]); await k.shot(l.id); } }
    k.ok('every language fits', !wrong.length, wrong); await k.p.select('.start select', 'hinglish');
    for (const t of TEACHERS) { await k.p.evaluate((id) => localStorage.setItem('samjhao:teacher', id), t.id); await k.p.reload(); await k.p.waitForSelector('.modes'); await rest(400); await k.p.screenshot({ path: `${out}/${name}-${t.id}.png` as `${string}.png` }); }
    k.ok('no errors in the page', !k.errors.length, k.errors);
  }),
];
await w.set({});
await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift());) await j().catch((e) => { tally.bad++; console.log('FAIL stopped:', (e as Error).message.slice(0, 300)); }); }));
await b.close(); console.log(tally.bad ? `\n${tally.bad} FAILED` : '\nAll passed'); process.exit(tally.bad ? 1 : 0);
