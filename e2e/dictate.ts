/**
 * Speaking to the chat box: what was said comes back as text that can be changed, added to and sent.
 * `npx tsx e2e/dictate.ts <url> <out> <speech.wav> [real]`. The replies are made up, so it is free. With `real`, one clip goes to Dictate (a few paise).
 */
import fs from 'node:fs';
import puppeteer, { type Page } from 'puppeteer-core';

const [url, out, sound, mode] = process.argv.slice(2), real = mode === 'real';
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--disable-features=AudioServiceSandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${sound}`, '--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const box = (p: Page) => p.$eval('.box textarea', (e) => (e as HTMLTextAreaElement).value);
const problem = (p: Page) => p.$eval('.problem', (e) => (e as HTMLElement).innerText).catch(() => '');
const fits = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.box .row button, .recorder p')].every((e) => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= 0 && r.right <= innerWidth); }));

/** `answers` are given one after the other; the last one is kept. */
async function tab(w: number, h: number, lang: string, answers: (string | 'fail' | 'cut')[], wait = 300, quiet = false) {
  const ctx = await browser.createBrowserContext(), p = await ctx.newPage(), errors: string[] = [], sent: string[] = [];
  await p.setViewport({ width: w, height: h });
  p.on('pageerror', (e: any) => errors.push(e.message));
  await p.evaluateOnNewDocument((l: string, silent: boolean) => {
    localStorage.setItem('samjhao:lang', l);
    if (silent) navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), d = c.createMediaStreamDestination(); g.gain.value = 0; o.connect(g).connect(d); o.start(); return d.stream; };
  }, lang, quiet);
  if (!real) {
    await p.setRequestInterception(true);
    p.on('request', async (r) => {
      if (new URL(r.url()).pathname !== '/api/dictate') return r.continue();
      sent.push((await r.fetchPostData().catch(() => '')) ?? ''); await rest(wait);
      const a = answers.length > 1 ? answers.shift()! : answers[0];
      if (a === 'cut') return r.abort('internetdisconnected');
      return r.respond(a === 'fail' ? { status: 500, contentType: 'application/json', body: '{"error":"Something went wrong. Please try again."}' } : { status: 200, contentType: 'application/json', body: JSON.stringify({ text: a }) });
    });
  }
  await p.goto(url); await p.waitForSelector('.recorder button');
  const say = async (ms = 3500) => { await p.click('.recorder button'); await p.waitForSelector('.recorder.on'); await rest(ms); await p.click('.recorder button'); };
  const over = () => p.waitForFunction(() => !document.querySelector('.recorder.on'), { timeout: 40_000 });
  return { p, errors, sent, say, over };
}

if (real) {
  const { p, say, over, errors } = await tab(1440, 900, 'hinglish', []);
  await say(6000); const t = Date.now(); await over(); console.log(`     ${Date.now() - t} ms: "${await box(p)}" ${await problem(p)}`);
  ok('it is written down', (await box(p)).length > 5); ok('no errors', !errors.length, errors); await p.screenshot({ path: `${out}/real.png` });
} else await Promise.all(([['desktop', 1440, 900], ['phone', 360, 740]] as [string, number, number][]).map(async ([name, w, h]) => {
  const is = (what: string, yes: boolean, more?: unknown) => ok(`${name}: ${what}`, yes, more);
  const shot = (p: Page, n: string) => p.screenshot({ path: `${out}/${name}-${n}.png` as `${string}.png` });
  const a = await tab(w, h, 'hinglish', ['Mujhe friction samjhao.', 'Exam ke liye.'], 1500);
  await a.p.click('.recorder button'); await a.p.waitForSelector('.recorder.on'); await rest(3000); await shot(a.p, '1-saying'); is('fits while they speak', await fits(a.p));
  await a.p.click('.recorder button'); await a.p.waitForSelector('.recorder .busy'); await rest(300); await shot(a.p, '2-writing'); is('fits while it is written', await fits(a.p));
  await a.over(); await shot(a.p, '3-written');
  is('the words are in the box', (await box(a.p)) === 'Mujhe friction samjhao.', await box(a.p));
  is('ready to be changed', await a.p.evaluate(() => document.activeElement === document.querySelector('.box textarea')));
  is('it is not taken for a voice note', !(await a.p.$('.files'))); is('it can be sent, or added to', !!(await a.p.$('.box .row > .go')) && !!(await a.p.$('.recorder button'))); is('both buttons fit', await fits(a.p));
  is('sent with its language', /name="lang"\s+hinglish/.test(a.sent[0]), a.sent[0]?.slice(0, 200));
  await a.say(); await a.over(); is('more is put after it', (await box(a.p)) === 'Mujhe friction samjhao. Exam ke liye.', await box(a.p));
  is('no errors', !a.errors.length, a.errors); await a.p.close();

  const c = await tab(w, h, 'en', ['cut', 'Teach me friction.']); await c.say(); await c.over(); is('a lost connection is tried again', (await box(c.p)) === 'Teach me friction.' && c.sent.length === 2, [await box(c.p), c.sent.length]); await c.p.close();
  const f = await tab(w, h, 'en', ['fail', 'Teach me friction.']); await f.p.type('.box textarea', 'Physics:'); await f.say(); await f.over();
  is('a failure says so and keeps what was typed', (await problem(f.p)).includes('try again') && (await box(f.p)) === 'Physics:', [await problem(f.p), await box(f.p)]); await shot(f.p, '4-failed');
  await f.say(); await f.over(); is('and it works the next time', (await box(f.p)) === 'Physics: Teach me friction.' && !(await problem(f.p)), await box(f.p)); await f.p.close();
  const q = await tab(w, h, 'en', ['Achha.'], 300, true); await q.say(1500); await q.over(); is('silence is not sent', !q.sent.length && (await problem(q.p)).includes('Nothing can be heard'), [q.sent.length, await problem(q.p)]); await q.p.close();
  const s = await tab(w, h, 'ta', ['உராய்வு பத்தி சொல்லுங்க.'], 9000); await s.say(1500); await s.over(); is('slow internet only takes longer', (await box(s.p)).startsWith('உராய்வு'), await box(s.p)); await s.p.close();
  // With words in the box it stops by itself, so that they are never replaced by a voice note. Without any, a long one is a voice note.
  const [l, v] = await Promise.all([tab(w, h, 'en', ['and friction.']), tab(w, h, 'en', ['no'])]);
  await l.p.type('.box textarea', 'Gravity'); await l.p.click('.recorder button'); await v.p.click('.recorder button'); await rest(2000);
  is('typed words stay in sight while they speak', await l.p.$eval('.box textarea', (e) => getComputedStyle(e).visibility === 'visible')); await rest(28_500);
  is('it stops by itself when there are words already', (await box(l.p)) === 'Gravity and friction.', await box(l.p)); await shot(v.p, '5-long');
  await v.p.click('.recorder button'); await v.p.waitForSelector('.files'); is('a long one is a voice note', !v.sent.length); await l.p.close(); await v.p.close();
}));
console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); await browser.close(); process.exit(bad ? 1 : 0);
