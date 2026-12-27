/** The start page for someone new, in real Chrome. The voice is faked, so it costs nothing. `npx tsx e2e/landing.ts <url> <out folder> [desktop|phone]` */
import fs from 'node:fs';
import puppeteer, { type Page } from 'puppeteer-core';
const [url = 'http://localhost:3240', out = 'evals/out/landing', only = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const wav = (() => { const n = 8000, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function tab(w: number, h: number, shelf: unknown[] | null, calm = false) {
  const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = [], asked: string[] = [], spoke: { lang: string; teacher: string }[] = [];
  await p.setViewport({ width: w, height: h, hasTouch: w < 600 }); if (calm) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.evaluateOnNewDocument((l) => { (globalThis as any).__name = (f: unknown) => f; if (l) localStorage.setItem('samjhao:lessons', JSON.stringify(l)); }, shelf as any);
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url()), json = (x: unknown) => r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
    if (!u.pathname.startsWith('/api/')) return r.continue();
    asked.push(u.pathname);
    if (u.pathname === '/api/me') return json({ user: null, google: true });
    if (u.pathname.startsWith('/api/hello/')) return json({ say: 'नमस्ते', caption: `Namaste from ${u.searchParams.get('teacher')}`, focus: [] });
    if (u.pathname === '/api/speech') spoke.push(JSON.parse(r.postData()!));
    if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav });
    if (u.pathname === '/api/student') return json({ facts: [], ideas: 0 });
    return json({ ok: true });
  });
  p.setDefaultTimeout(6000); await p.goto(url); await p.waitForSelector('.box'); await rest(500);
  return { p, errors, asked, spoke };
}
const top = (p: Page, s: string) => p.$eval(s, (e) => e.getBoundingClientRect().top);
const to = async (p: Page, s: string, by = 0) => { await p.evaluate((q, d) => scrollTo(0, document.querySelector(q)!.getBoundingClientRect().top + scrollY + d), s, by); await rest(700); };
const typed = (p: Page) => p.$eval('.box input[type=text]', (e) => (e as HTMLInputElement).value);
const focus = (p: Page) => p.evaluate(() => (document.activeElement as HTMLElement)?.ariaLabel || (document.activeElement as HTMLElement)?.innerText || '');

for (const [name, w, h] of [['desktop', 1440, 900], ['phone', 390, 844]] as [string, number, number][]) {
  if (only && only !== name) continue;
  console.log(`\n${name}`);
  const { p, errors, asked, spoke } = await tab(w, h, null), shot = (n: string) => p.screenshot({ path: `${out}/${name}-${n}.png` as `${string}.png` });
  await shot('1-top');
  const box = await p.$eval('.box', (e) => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; });
  ok('the chat box is on the first screen', box[0] > 0 && box[1] < h, box);
  ok('and the cursor is in it', await p.evaluate(() => document.activeElement?.matches('.box input') ?? false));
  ok('what comes next shows at the bottom', (await top(p, '.concept .card')) < h - 30 && (await top(p, '.concept .card')) > box[1]);
  const order = await p.$$eval('.landing h2', (e) => e.map((x) => x.querySelector('i')?.textContent ?? 'card')); ok('the card comes first, then the journey from 1 to 8', order.join() === 'card,1,2,3,4,5,6,7,8', order);
  ok('no side bar for someone new, but a menu and a way to log in', !(await p.$('.side-bar')) && !!(await p.$('.top .menu')) && !!(await p.$('.top .enter')));
  ok('looking costs nothing', !asked.some((x) => /speech|hello|lessons/.test(x)), asked);
  await p.click('.how'); await rest(1100);
  ok('"Dekho kaise chalta hai" goes to the card with the whole idea', Math.abs(await top(p, '.concept .card') - 20) < 4, await top(p, '.concept .card'));
  await rest(3200);
  ok('nothing is heard before it is asked for', await p.$eval('.scene audio', (a) => (a as HTMLAudioElement).paused && !(a as HTMLAudioElement).currentTime));
  await shot('12-idea'); ok('and all of it is in view at once', await p.$eval('.concept .card', (e) => e.getBoundingClientRect().bottom <= innerHeight), await p.$eval('.concept .card', (e) => e.getBoundingClientRect().bottom));
  {
    const sees = () => p.$eval('.scene', (e) => ({ of: e.className, words: e.querySelector('.hear p')!.textContent!, tall: (e as HTMLElement).offsetHeight, at: [...['left', 'top', 'width'] as const].map((k) => Math.round(e.querySelector('.hear button')!.getBoundingClientRect()[k])).join() }));
    const before = await sees(), n = asked.length; await p.click('.hear button'); const all: Awaited<ReturnType<typeof sees>>[] = [];
    for (const i of [0, 1, 2]) { await p.waitForSelector(`.scene.at-${i}`); await rest(120); all.push(await sees()); if (i === 1) await shot('12-heard'); }
    ok('the button plays the talk: the teacher, then the learner cuts in, then the answer', /^Meera Train/.test(all[0].words) && /Ruko/.test(all[1].words) && /^Meera Ball/.test(all[2].words), all);
    ok('the boy has a man’s voice, not the teacher’s', spoke.at(-2)!.teacher === 'kabir' && spoke.at(-3)!.teacher === 'meera', spoke);
    ok('in two voices', asked.slice(n).filter((x) => x === '/api/speech').length === 3);
    ok('and nothing moves on the page meanwhile', all.every((x) => Math.abs(x.tall - before.tall) < 2 && x.at === before.at), [before, all]);
    await p.waitForSelector('.scene:not(.playing)'); ok('it can be heard again', /Phir se/.test(await p.$eval('.hear button', (e) => e.ariaLabel!)));
    await p.click('.hear button'); await p.waitForSelector('.scene.at-0');
    { const now = () => p.$eval('.scene', (e) => ({ at: e.querySelector('audio')!.currentTime, still: e.querySelector('audio')!.paused, says: e.querySelector('.hear button')!.ariaLabel, words: e.querySelector('.hear p')!.textContent, wide: (e.querySelector('.hear button') as HTMLElement).offsetWidth }));
      const x = await now(); await p.click('.hear button'); await rest(100); const a = await now(); await rest(500); const b = await now(); await p.click('.hear button'); await rest(150); const c = await now();
      ok('the button pauses, keeps the place, and carries on from there', a.still && a.at === b.at && b.words === x.words && !c.still && c.at >= b.at && new Set([x.says, a.says]).size === 2, [x, a, b, c]);
      ok('and never changes its width', [a, b, c].every((y) => y.wide === x.wide), [x.wide, a.wide]); }
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await rest(500); ok('it stops when they scroll on', await p.$eval('.scene audio', (a) => (a as HTMLAudioElement).paused));
    await p.evaluate(() => document.querySelector('#how')!.scrollIntoView()); await rest(400);
  }
  const now = () => p.evaluate(() => [[...document.querySelectorAll('.stage .lines li')].findIndex((x) => x.className === 'now') + 1, document.querySelectorAll('.stage .pic.on [data-part].in').length]);
  const long = await p.$eval('.play', (e) => (e as HTMLElement).offsetHeight - innerHeight), seen: number[][] = [];
  for (const i of [0, 1, 2, 3, 4]) { await to(p, '.play', long * (i + 0.5) / 5); seen.push(await now()); if (!i) ok('the plan comes first, all of it in view', await p.$$eval('.plan.on li', (e) => e.length === 4 && e.every((x) => { const b = x.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }))); if (i === 0 || i === 1 || i === 4) await shot(`2-lesson-${i + 1}`); }
  ok('each bit of scrolling adds a sentence and a part of the drawing', JSON.stringify(seen) === '[[0,0],[1,1],[2,2],[3,3],[4,4]]', seen);
  ok('the drawing stays in view meanwhile', await p.$eval('.stage .art', (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.width > 200 && r.height > 150; }));
  ok('nothing overlaps on the lesson', await p.evaluate(() => { const b = (s: string) => document.querySelector(s)!.getBoundingClientRect(), a = b('.stage .say > p'), c = b('.stage .pic'), d = b('.stage .lines li.now'); return innerWidth > 860 || (b('.stage h2').top >= 0 && a.bottom <= c.top && c.bottom <= d.top); }));
  ok('and the words do too', await p.$eval('.stage .lines li.now', (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
  await to(p, '.lead'); await shot('2-lead'); ok('step 3 shows both ways to learn', (await p.$$('.lead li svg.way')).length === 2);
  await to(p, '.clips .in', -20); await shot('2-clips-1'); const clip = () => p.evaluate(() => [[...document.querySelectorAll('.clips li button')].findIndex((x) => x.ariaPressed === 'true'), !!document.querySelector('.tv .head'), document.querySelector('.tv .ask')?.textContent ?? '', (document.querySelector('.clips') as HTMLElement).offsetHeight] as const), first = await clip();
  ok('step 5 starts with the clip playing', first[0] === 0 && first[1] && !first[2], first);
  await p.waitForFunction(() => document.querySelectorAll('.clips li button')[1].ariaPressed === 'true'); const drawn = await clip(); await shot('2-clips-2'); ok('then the teacher draws it, by itself', !drawn[1] && drawn[3] === first[3], drawn);
  await p.evaluate(() => document.querySelectorAll<HTMLElement>('.clips li button')[2].click()); await rest(400); const again = await clip(); await shot('2-clips-3'); ok('and a tap shows the clip played again because they asked', again[0] === 2 && again[1] && /phir se/.test(again[2]) && again[3] === first[3], again);
  await p.evaluate(() => document.querySelectorAll<HTMLElement>('.clips li button')[0].click()); await rest(4600); ok('after a tap it no longer moves on by itself', (await clip())[0] === 0, await clip());
  await to(p, '.talk'); await shot('3-talk');
  await to(p, '.check'); await shot('4-quiz');
  const pick = (i: number) => p.evaluate((n) => document.querySelectorAll<HTMLElement>('.check .options button')[n].click(), i);
  await pick(0); await rest(300); await shot('5-quiz-wrong');
  ok('a wrong answer says why and shows the right one', /^Shaayad laga/.test(await p.$eval('.check .after', (e) => e.textContent!)) && (await p.$$eval('.check .options button', (b) => b.map((x) => x.className).join())) === 'mine,right,off');
  const all = () => p.evaluate(() => ['.scene .tags', '.stage .lines', '.talk .said', '.next .said', '.start h1', '.concept h2', '.play h2', '.check h3', '.bring', '.lead', '.clips', '.stage .plan', '.stage svg'].map((s) => document.querySelector(s)!.textContent)); const meera = await all();
  await to(p, '.people'); await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('.faces button')][3].click()); await rest(700); await shot('6-teachers');
  ok('a face says hello and is chosen', (await p.$eval('.people .line', (e) => e.textContent)) === 'Namaste from rao' && asked.includes('/api/speech') && /Rao/.test(await p.$eval('.start .by', (e) => e.textContent!)), await p.$eval('.people .line', (e) => e.textContent));
  { const rao = await all(), faces = await p.$$eval('.talk .said .sr, .next .said .sr', (e) => e.map((x) => x.textContent).join()); ok('a teacher changes the face and the words all the way down', [1, 2, 3].every((i) => rao[i] !== meera[i]) && !/Meera/.test(faces) && !/Meera/.test(rao.join()), faces); }
  { await p.evaluate(() => document.querySelectorAll<HTMLElement>('.faces button')[1].click()); await rest(300); const n = spoke.length; await to(p, '.concept .card', -12); await p.click('.hear button'); await p.waitForSelector('.scene.at-0'); const [x, kid] = spoke.slice(-3).map((s) => `${s.lang} ${s.teacher}`);
    ok('also when Kabir is the teacher', spoke.length >= n + 3 && x === 'hinglish kabir' && kid === 'hi kabir', spoke.slice(-3)); await to(p, '.people'); }
  await p.evaluate(() => document.querySelector<HTMLElement>('.tongues [lang=ta]')!.click()); await rest(400);
await p.waitForFunction(() => document.querySelector('.landing')!.getAttribute('lang') === 'ta');
  const tamil = await all(); ok('a language changes every part of the page', tamil.every((x, i) => x !== meera[i] && /[\u0B80-\u0BFF]/.test(x!)), tamil.map((x) => x!.slice(0, 40)));
  ok('a language changes the page and the chat box', (await p.$eval('.start h1', (e) => e.textContent)) === 'என்ன புரியணும்?' && (await p.$eval('.start select', (e) => (e as HTMLSelectElement).value)) === 'ta');
  await to(p, '.tongues', -200); await shot('7-languages'); await p.evaluate(() => document.querySelector<HTMLElement>('.tongues [lang=hi-Latn]')!.click());
  await to(p, '.next'); await shot('11-next'); ok('step 8 shows three things the teacher remembered', (await p.$$('.told li mark')).length === 3 && !/bhool/i.test(await p.$eval('.next', (e) => e.textContent!))); await to(p, '.bring'); await shot('8-start-with');
  await p.evaluate(() => document.querySelector<HTMLElement>('.bring li button')!.click()); await rest(1300);
  ok('the example goes into the chat box, ready to send', /^Pressure cooker/.test(await typed(p)) && (await p.evaluate(() => scrollY)) < 2 && !!(await p.$('.box .go')), [await typed(p), await p.evaluate(() => scrollY)]);
  await to(p, '.bring'); const [files] = await Promise.all([p.waitForFileChooser(), p.evaluate(() => document.querySelectorAll<HTMLElement>('.bring li button')[1].click())]);
  ok('"Your PDFs" opens the file window', files.isMultiple());
  ok('no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const small = await p.$$eval('.landing button, .top button, .how', (b) => b.filter((x) => (x as HTMLElement).offsetHeight < 44).map((x) => (x as HTMLElement).innerText)); ok('everything to tap is at least 44 high', !small.length, small);
  // Every language fits, in every part.
  const wide: string[] = [];
  for (const l of await p.$$eval('.tongues button', (b) => b.map((x) => x.lang))) {
    await p.evaluate((q) => document.querySelector<HTMLElement>(`.tongues [lang="${q}"]`)!.click(), l); await p.waitForFunction((q) => document.querySelector('.landing')!.getAttribute('lang') === q, {}, l); await rest(80);
    const off = await p.evaluate(() => {
      const out: string[] = []; if (document.documentElement.scrollWidth > innerWidth) out.push('page');
      for (const x of document.querySelectorAll('.faces .who, .options b, .plan li, .bring b, .lead b, .clips b, .lead h2, .clips h2, .clips .ask')) if (x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') out.push(x.className || x.textContent!);
      const card = document.querySelector('.concept .card')!.getBoundingClientRect(); if (card.height > innerHeight) out.push(`card ${card.height}`);
      const tags = [...document.querySelectorAll<SVGTextElement>('.scene .tags text')].map((x) => x.getBoundingClientRect()).filter((r) => r.width); tags.forEach((r, i) => { if (r.left < card.left + 4 || r.right > card.right - 4 || (i % 3 && tags[i - 1].right > r.left - 4)) out.push(`tag ${i}`); });
      const svg = document.querySelector('.stage .art svg')! as SVGSVGElement, v = svg.viewBox.baseVal; svg.querySelectorAll('text').forEach((x) => { const b = x.getBBox(); if (b.x < v.x || b.x + b.width > v.width) out.push(`label ${x.textContent}`); });
      return out;
    });
    if (off.length) wide.push(`${l}: ${off}`);
    if (['ta', 'ml', 'en', 'or'].includes(l)) { await to(p, '.concept .card', -12); await shot(`lang-${l}`); }
  }
  ok('all 12 languages fit', !wide.length, wide);
  await p.click('.top .menu'); await p.waitForSelector('.drawer .side-bar'); ok('the menu still opens the side bar', true); await p.keyboard.press('Escape');
  ok('no errors', !errors.length, errors);

  const k = await tab(w, h, null, true); await k.p.keyboard.press('Tab'); const way: string[] = [];
  for (let i = 0; i < 45; i++) { way.push(await focus(k.p)); await k.p.keyboard.press('Tab'); }
  ok('the keyboard reaches the whole page in order', ['Dekho kaise', 'Inki awaaz', 'Koi sawaal', 'Meera', 'English', 'Flame poori', 'Lesson shuru karo'].map((x) => way.findIndex((y) => y.startsWith(x))).every((x, i, a) => x >= 0 && (!i || x > a[i - 1])), way);
  // The lesson is the tightest part, so it is measured on short screens too.
  for (const [a, b] of name === 'phone' ? [[390, 667], [360, 640]] : [[734, 736], [1024, 700]]) {
    await k.p.setViewport({ width: a, height: b }); await k.p.waitForFunction((x, y) => innerWidth === x && Math.abs(document.querySelector<HTMLElement>('.play')!.offsetHeight - y * 3.6) < 2, {}, a, b); await rest(300); const far = await k.p.$eval('.play', (e) => (e as HTMLElement).offsetHeight - innerHeight), off: string[] = [];
    for (const i of [0, 1, 4]) { await to(k.p, '.play', far * (i + 0.5) / 5); const x = await k.p.evaluate(() => [...document.querySelectorAll('.stage h2, .stage .say > p, .stage .on, .stage .lines li.now')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight; }).map((e) => e.className || e.tagName)); if (x.length) off.push(`${i}:${x}`); if (i !== 1) await k.p.screenshot({ path: `${out}/short-${a}-${i}.png` }); }
    await to(k.p, '.concept .card', -12); await k.p.screenshot({ path: `${out}/short-${a}-idea.png` }); const tall = await k.p.$eval('.concept .card', (e) => (e as HTMLElement).offsetHeight); ok(`the card fits ${a} by ${b}`, tall <= b, tall);
    ok(`the lesson fits ${a} by ${b}`, !off.length, off);
  }
  const old = await tab(w, h, [{ id: 'aaa', title: 'Light', kind: 'topic', lang: 'hinglish', teacher: 'meera', at: 1, n: 2, of: 5, done: false, marks: {} }]); await old.p.screenshot({ path: `${out}/${name}-9-returning.png` });
  ok('someone with a lesson gets their side bar', name === 'phone' ? !!(await old.p.$('.top .menu')) : !!(await old.p.$('.side-bar')) && !(await old.p.$('.top')));
  await to(old.p, '.people'); await old.p.screenshot({ path: `${out}/${name}-10-returning-down.png` });
  ok('and nothing is cut off next to it', await old.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !old.errors.length, old.errors);
}
await browser.close();
console.log(bad ? `\n${bad} failed` : '\nall ok'); process.exit(bad ? 1 : 0);
