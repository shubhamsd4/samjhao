/** The awkward cases, on lessons that already exist, so it costs almost nothing: npx tsx e2e/edges.ts <lesson id> [<other-language lesson id>] */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer, { type Page } from 'puppeteer-core';
const [id, other] = process.argv.slice(2), url = process.env.APP ?? 'http://localhost:3210', out = path.resolve(import.meta.dirname, '../evals/out/e2e/edges'); fs.mkdirSync(out, { recursive: true });
const launch = (mic: boolean) => puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, defaultViewport: { width: 1440, height: 900 }, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=/dev/null', ...(mic ? ['--use-fake-ui-for-media-stream'] : ['--deny-permission-prompts'])] });
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const text = (p: Page, s: string) => p.$eval(s, (e) => e.textContent!.trim()).catch(() => '');
const until = async (what: string, ok: () => Promise<boolean>, ms = 20_000) => { const end = Date.now() + ms; while (!(await ok())) { if (Date.now() > end) throw new Error('never: ' + what); await rest(60); } };
const has = (p: Page, s: string) => async () => !!(await p.$(s));
const say = async (p: Page, t: string) => { await p.keyboard.type(t[0]); await p.waitForSelector('.typing', { timeout: 5000 }); await p.type('.typing', t.slice(1)); await p.keyboard.press('Enter'); };
const [a, b] = await Promise.all([launch(true), launch(false)]);
const open = async (br: typeof a, lesson?: string, size?: [number, number]) => { const ctx = await br.createBrowserContext(), p = await ctx.newPage(); if (size) await p.setViewport({ width: size[0], height: size[1] }); await p.evaluateOnNewDocument('globalThis.__name = (f) => f'); await p.goto(lesson ? `${url}/#/lesson/${lesson}` : url); await p.waitForSelector(lesson ? '.big' : 'form'); return p; };
const begin = async (p: Page) => { await p.click('.big'); await until('teaching', async () => /Page|Video|Made/.test(await text(p, '.live > header'))); };
const wide = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

const cases: Record<string, () => Promise<void>> = {
  'bad input is explained on the first screen': async () => {
    const p = await open(a), fake = path.join(out, 'fake.pdf'); fs.writeFileSync(fake, 'not a pdf');
    for (const [t, want] of [['https://example.com/article', /YouTube/], ['https://youtube.com/watch?v=', /video|YouTube/]] as [string, RegExp][]) { await p.waitForSelector('input[type=text]'); await p.$eval('input[type=text]', (e) => (e as HTMLInputElement).select()); await p.type('input[type=text]', t); await p.click('.go'); await until('message for ' + t, async () => want.test(await text(p, '.problem'))); if (!(await p.$eval('input[type=text]', (e) => (e as HTMLInputElement).value))) throw new Error('what was typed is lost'); }
    await p.reload(); await p.waitForSelector('form'); await (await p.$('input[type=file]') as any).uploadFile(fake); await p.waitForSelector('.go'); await p.click('.go'); await until('not a PDF', async () => /not a PDF/.test(await text(p, '.problem'))); await p.screenshot({ path: path.join(out, 'bad-file.png') });
  },
  'buttons: pause, speed, captions, mute': async () => {
    const p = await open(a, id); await begin(p); const btn = (n: number) => p.click(`.controls button:nth-child(${n})`);
    await btn(3); await until('paused', async () => /Paused|Ruka hua/.test(await text(p, '.hint'))); const c = await text(p, '.caption'); await rest(2500); if ((await text(p, '.caption')) !== c) throw new Error('kept talking while paused');
    await p.keyboard.press('Space'); await until('resumed', async () => !/Paused|Ruka hua/.test(await text(p, '.hint')));
    await btn(1); if (!/1.25/.test(await text(p, '.controls button'))) throw new Error('speed did not change');
    await btn(2); if (await p.$('.caption')) throw new Error('captions still shown'); await btn(2);
    await btn(4); await until('muted', async () => /off/.test(await text(p, '.hint'))); await p.screenshot({ path: path.join(out, 'muted.png') });
  },
  'a whole lesson, then the ideas learned': async () => {
    const p = await open(a, id); await begin(p);
    await say(p, 'aage badho'); await until('quiz', has(p, '.options')); await p.keyboard.press('2'); await until('explain or another way', async () => !!(await p.$('.turn, .made-slide')), 40_000);
    for (let k = 0; k < 60 && !(await p.$('.end')); k++) { await say(p, 'aage badho'); await rest(350); }
    await until('the end', has(p, '.end')); await rest(1200); await p.screenshot({ path: path.join(out, 'done.png') });
  },
  'a reload carries on from the same idea': async () => {
    const p = await open(a, id); await begin(p);
    for (let k = 0; k < 20 && !/^.*2 of/.test(await text(p, '.place')); k++) { await say(p, 'next'); await rest(500); }
    await until('idea 2', async () => /2 of/.test(await text(p, '.place'))); await p.reload(); await p.waitForSelector('.big'); await p.screenshot({ path: path.join(out, 'resume.png') }); await p.click('.big'); await until('back on idea 2', async () => /2 of/.test(await text(p, '.place')));
  },
  'blocked microphone: typing works': async () => {
    const p = await open(b, id); await begin(p); await until('typing field', has(p, '.typing')); await p.type('.typing', 'Glass mein light ki speed kitni hai?'); await p.keyboard.press('Enter');
    await until('answer', async () => /2,00,000|do lakh|2 lakh/i.test(await text(p, '.caption'))); await p.screenshot({ path: path.join(out, 'no-mic.png') });
  },
  'phone size': async () => {
    const s = await open(a, undefined, [390, 844]); await s.screenshot({ path: path.join(out, 'phone-start.png') }); if (!(await wide(s))) throw new Error('start scrolls sideways');
    const p = await open(a, id, [390, 844]); await begin(p); await rest(1500); await p.screenshot({ path: path.join(out, 'phone-slide.png') }); if (!(await wide(p))) throw new Error('lesson scrolls sideways');
    await say(p, 'aage badho'); await until('quiz', has(p, '.options')); await rest(600); await p.screenshot({ path: path.join(out, 'phone-quiz.png') });
  },
  'a lesson that does not exist': async () => { const ctx = await a.createBrowserContext(), p = await ctx.newPage(); await p.goto(url + '/#/lesson/nothing-here'); await until('message', async () => /gone/.test(await text(p, 'h1'))); },
  ...(other ? { 'another script': async () => { const p = await open(a, other); await begin(p); await rest(2500); await p.screenshot({ path: path.join(out, 'other-slide.png') }); await say(p, 'next'); await until('quiz', has(p, '.options')); await rest(600); await p.screenshot({ path: path.join(out, 'other-quiz.png') }); } } : {}),
};
await Promise.all(Object.entries(cases).map(async ([name, run]) => { try { await run(); console.log('PASS  ' + name); } catch (e) { console.log(`FAIL  ${name}: ${(e as Error).message}`); process.exitCode = 1; } }));
await Promise.all([a.close(), b.close()]);
