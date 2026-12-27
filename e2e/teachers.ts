/** Choosing a teacher, and their face in a lesson, in real Chrome. Lessons and listening are faked; nothing is paid for. `npx tsx e2e/teachers.ts <url> <out folder> [desktop|phone|small-phone|tablet]` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer, { type Page } from 'puppeteer-core';
import { teacher, TEACHERS } from '../shared/teachers.ts';
const [url = 'http://localhost:3252', out = 'evals/out/teachers', only = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const base = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../evals/fixtures/light.json'), 'utf8'));
const lesson = { ...base, id: 'aaa', kind: 'topic', teacher: 'rao', intro: [], steps: base.steps.map((s: any) => ({ ...s, state: 'full', slide: { ...s.slide, kind: 'made', cite: undefined, visual: { type: 'points', items: ['Light slows down in glass', 'It bends towards the normal'] } } })) };
const wav = (() => { const n = 8000 * 4, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) if (Math.floor(i / 8000) % 2 === 0) b.writeInt16LE(Math.round(9000 * Math.sin(i / 4)), 44 + i * 2); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const press = (p: Page, label: string) => p.evaluate((t) => { const b = [...document.querySelectorAll<HTMLElement>('button')].find((x) => x.innerText.trim().startsWith(t)); b?.click(); return !!b; }, label);
const chosen = (p: Page) => p.$eval('.teachers [aria-pressed=true] b', (e) => e.textContent);
const line = (p: Page) => p.$eval('.foot .line', (e) => e.textContent ?? '');
const settings = (p: Page) => p.$eval('.start .by', (e) => (e as HTMLElement).innerText);
/** What the face lies on top of in a lesson. */
const covered = (p: Page) => p.evaluate(() => {
  // Only what is drawn counts: the teacher stands in an empty corner.
  const parts = [...document.querySelectorAll('.face svg > path, .face svg > g')].map((e) => e.getBoundingClientRect()), desk = document.querySelector('.desk .floor')!.getBoundingClientRect().top;
  const over = (b: DOMRect) => b.width > 0 && parts.some((f) => b.left < f.right - 3 && b.right > f.left + 3 && b.top < Math.min(f.bottom, desk) - 3 && b.bottom > f.top + 3);
  return ['.live > main h1', '.live > main li', '.live > main button', '.caption', '.hint', '.controls', '.live > header'].filter((s) => [...document.querySelectorAll(s)].some((e) => { const r = document.createRange(); r.selectNodeContents(e); return over(r.getBoundingClientRect()); }));
});

for (const [name, w, h, calm] of [['desktop', 1440, 900, false], ['phone', 390, 844, false], ['small-phone', 360, 640, true], ['tablet', 820, 1100, false]] as [string, number, number, boolean][]) {
  if (only && only !== name) continue;
  console.log(`\n${name}`);
  const ctx = await browser.createBrowserContext(), p = await ctx.newPage(), errors: string[] = [], said: any[] = [];
  await p.setViewport({ width: w, height: h });
  if (calm) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  p.on('pageerror', (e: any) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const hello = (name: string) => ({ say: `मैं ${name} हूँ, चलो शुरू करते हैं।`, caption: `Main ${name} hoon, chalo shuru karte hain.`, focus: [] });
  await p.evaluateOnNewDocument(() => {
    (globalThis as any).__name = (f: unknown) => f;
   
    const Real = window.WebSocket;
    (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const w: any = { readyState: 1, send() {}, close() { w.readyState = 3; } }; setTimeout(() => w.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return w; } });
  });
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url()), json = (x: unknown) => r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
    if (!u.pathname.startsWith('/api/')) return r.continue();
    if (u.pathname === '/api/net') return r.respond({ status: 200, contentType: 'text/event-stream', body: 'data: ok\n\n' });
    if (u.pathname.startsWith('/api/hello/')) return json(hello(teacher(u.searchParams.get('teacher') ?? undefined).name));
    if (u.pathname === '/api/speech') {
      const b = JSON.parse(r.postData()!);
      said.push(b);
      return void setTimeout(() => r.respond({ status: 200, contentType: 'audio/wav', body: wav }), 900);
    }
    return json(u.pathname === '/api/lessons/aaa' ? lesson : { ok: true, svg: null });
  });
  const shot = async (n: string) => { await rest(500); await p.screenshot({ path: `${out}/${name}-${n}.png` as `${string}.png` }); };
  const open = async () => { await p.goto(`${url}/#/lesson/aaa`); await p.waitForSelector('.big'); await press(p, 'Teacher: Rao sir'); await p.waitForSelector('.teachers'); await rest(500); };

  await open();
  ok('the lesson’s teacher is already chosen, with a line and no sound', (await chosen(p)) === 'Rao sir' && (await line(p)).includes('Rao') && !(await p.$('.talk')), await line(p));
  await rest(1200); ok('all five are ready before a tap', new Set(said.map((x) => x.teacher)).size === 5, said);
  await shot('1-choose');
  ok('no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const tall = await p.evaluate(() => document.documentElement.scrollHeight);
  ok('fits without scrolling', h < 700 || tall <= h + 1, tall);
  for (const t of [...TEACHERS.slice(1), TEACHERS[0]]) {
    const asked = said.length, at = Date.now();
    await press(p, t.name);
    const moved = await p.waitForSelector('.teachers [aria-pressed=true] .talk', { timeout: 15000 }).then(() => true, () => false);
    const last = said.find((x) => x.teacher === t.id), now = { chosen: await chosen(p), line: await line(p), moved, last };
    ok(`${t.name} is picked, speaks and shows the line`, now.chosen === t.name && moved && last?.teacher === t.id && last.text === hello(t.name).say && !!now.line, now);
    // Fetching the voice takes 900 ms here, so anything quicker was ready before the tap.
    ok('  at once, with nothing fetched again', said.length === asked && Date.now() - at < 850, [said.length - asked, Date.now() - at]);
    if (t.id === 'dadi') await shot('2-talking');
    if (t.id === 'kabir' && !calm) {
      // The clip is a second of sound, a second of silence, a second of sound.
      const seen = await p.evaluate(() => new Promise<boolean[]>((done) => { const got: boolean[] = [], id = setInterval(() => { const m = document.querySelector<SVGElement>('.talk'); if (!m) return; got.push(m.dataset.open === '1'); if (got.length === 50) { clearInterval(id); done(got); } }, 50); }));
      const s = seen.map((x) => (x ? 'O' : '-')).join('');
      ok('  the mouth is open while there is sound and shut in the gap', /O{8,}-{14,}O{5,}/.test(s), s);
    }
  }
  ok('the mouth closes when the hello ends', await p.waitForFunction(() => !document.querySelector('.talk'), { timeout: 15000 }).then(() => true, () => false));
  await press(p, 'Kabir'); await press(p, 'Zoya'); await press(p, 'Rao sir');
  await p.waitForSelector('.talk');
  ok('after quick taps only the last one counts', (await chosen(p)) === 'Rao sir' && (await line(p)).includes('Rao') && (await p.$$('.talk')).length === 1, await line(p));
  await p.keyboard.press('Escape'); await p.waitForSelector('.start .big'); ok('Escape goes back', !(await p.$('.teachers')));
  // On the start page the teacher is chosen right under the chat box.
  await p.goto(url); await p.waitForSelector('.start .by'); await p.reload(); await p.waitForSelector('.start .by');
  const menu = async () => { await p.click('.start .by'); await p.waitForSelector('.pick'); await rest(200); };
  ok('Meera is chosen for someone new', (await p.$eval('.start .by', (e) => e.getAttribute('aria-label'))) === 'Teacher: Meera');
  await menu(); await shot('3-menu');
  ok('the menu is whole, in view, on the chosen one', await p.evaluate(() => { const r = document.querySelector('.pick')!.getBoundingClientRect(); return document.querySelectorAll('.pick button').length === 5 && r.left >= 0 && r.right <= innerWidth && r.bottom <= document.documentElement.scrollHeight && (document.activeElement as HTMLElement).innerText.startsWith('Meera'); }));
  await p.keyboard.press('Escape'); await rest(150); ok('Escape closes it, and the keyboard is back on the button', !(await p.$('.pick')) && await p.evaluate(() => document.activeElement!.className === 'by'));
  await menu(); await p.click('.start h1'); await rest(150); ok('so does a tap elsewhere', !(await p.$('.pick')));
  await menu(); await press(p, 'Rao sir'); ok('a tap picks, closes it, and that teacher says hello', !(await p.$('.pick')) && (await settings(p)).includes('Rao') && await p.waitForSelector('.start .by .talk', { timeout: 8000 }).then(() => true, () => false));
  await p.reload(); await p.waitForSelector('.start .by');
  ok('the choice survives a reload', (await p.$eval('.start .by', (e) => e.getAttribute('aria-label'))) === 'Teacher: Rao sir');
  await shot('3-settings');
  await menu(); await press(p, 'Dadi'); await rest(200);
  ok('it can be changed later', (await p.$eval('.start .by', (e) => e.getAttribute('aria-label'))) === 'Teacher: Dadi');

  await p.goto(`${url}/#/lesson/aaa`); await p.waitForSelector('.big');
  await press(p, 'Teacher: Rao sir'); await p.waitForSelector('.teachers'); await press(p, 'Zoya'); await rest(200); await press(p, 'Ho gaya'); await p.waitForSelector('.note');
  ok('another teacher for an old lesson says it makes a new one', (await p.$eval('.note', (e) => e.textContent ?? '')).includes('naya lesson'));
  await shot('4-old-lesson');
  await press(p, 'Teacher: Zoya'); await p.waitForSelector('.teachers'); await press(p, 'Rao sir'); await rest(200); await press(p, 'Ho gaya'); await p.waitForSelector('.start .big'); await p.click('.start .big');
  const talks = await p.waitForSelector('.live .face .talk', { timeout: 8000 }).then(() => true, () => false);
  ok('the lesson has its own teacher, looking at the slide', talks && (await p.$eval('.face', (e) => e.ariaLabel)) === 'Rao sir' && !!(await p.$('.face [data-at=slide]')));
  await shot('5-lesson');
  let hit = await covered(p);
  ok('the face covers nothing', !hit.length, hit);
  await p.click('.controls [aria-label="Pause"]'); await rest(300);
  ok('paused: the mouth is still', !(await p.$('.talk')));
  await shot('6-paused');
  if (calm) ok('nothing moves when reduced motion is on', await p.evaluate(() => document.getAnimations().every((a) => a.playState !== 'running')));
  hit = await covered(p);
  ok('and still covers nothing', !hit.length, hit);
  ok('no errors in the page', !errors.length, errors);
  await ctx.close();
}
console.log(bad ? `\n${bad} FAILED` : '\nAll passed');
await browser.close();
process.exit(bad ? 1 : 0);
