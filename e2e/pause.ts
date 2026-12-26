/** The opening of a new lesson, a pause, and talking during a quiz, in real Chrome. The voice is faked; the models are real (about 25 cents). `npx tsx e2e/pause.ts <url> <out folder> "<topic>" [id of a saved lesson, for the quiz]` */
import fs from 'node:fs';
import puppeteer, { type Page } from 'puppeteer-core';
const [url = 'http://localhost:3251', out = 'evals/out/pause', topic = 'Inertia', quizLesson = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const wav = (() => { const n = 8000 * 1.6, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const text = (p: Page, s: string) => p.$eval(s, (e) => (e as HTMLElement).innerText).catch(() => '');
const until = (p: Page, f: string, ms = 20_000) => p.waitForFunction(f, { timeout: ms }).then(() => true, () => false);


async function tab(w: number, h: number) {
  const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = []; await p.setViewport({ width: w, height: h });
  p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
  await p.evaluateOnNewDocument(() => {
    (globalThis as any).__name = (f: unknown) => f; localStorage.setItem('samjhao:lang', 'hinglish');
    const Real = window.WebSocket;
    (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const s: any = { readyState: 1, send() {}, close() { s.readyState = 3; } }; setTimeout(() => s.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return s; } });
    (window as any).__c = []; let was = ''; const t0 = performance.now();
    setInterval(() => { const c = ((document.querySelector('.prep .opening') ?? document.querySelector('.caption')) as HTMLElement)?.innerText ?? ''; if (c && c !== was) { was = c; (window as any).__c.push([Math.round(performance.now() - t0), c]); } }, 50);
  });
  await p.setRequestInterception(true);
  p.on('request', (r) => { const u = new URL(r.url()); if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav }); if (u.pathname.endsWith('/log')) return r.respond({ status: 200, contentType: 'application/json', body: '{}' }); return r.continue(); });
  const say = async (x: string) => { await p.keyboard.press(x[0] as 'A'); await p.waitForSelector('.typing'); await p.type('.typing', x.slice(1)); await p.keyboard.press('Enter'); };
  const shot = async (n: string) => { await p.screenshot({ path: `${out}/${w}-${n}.png` as `${string}.png` }); };
  const captions = () => p.evaluate(() => (window as any).__c as [number, string][]);
  return { p, errors, say, shot, captions };
}
const pause = 'button[aria-label="Pause"]', play = '.controls button[aria-label="Aage badho"]';

const opening = async (w: number, h: number) => {
  const { p, errors, say, shot, captions } = await tab(w, h); await p.goto(url); await p.waitForSelector('textarea, input[type=text]');
  await p.type('textarea, input[type=text]', topic); const t0 = await p.evaluate(() => performance.now()); await p.keyboard.press('Enter');
  ok(`${w} the tutor starts talking`, await until(p, `!!document.querySelector('.prep .opening')`)); await rest(4200); await shot('1-hook');
  ok(`${w} the first idea comes`, await until(p, `!document.querySelector('.prep') && !!document.querySelector('.made-slide, .art')`, 45_000)); const t1 = await p.evaluate(() => performance.now());
  await rest(2500); const told = await text(p, '.caption'); await p.click(pause); await rest(3000); const asked = await text(p, '.caption'); await shot('2-paused'); ok(`${w} asks what happened`, !!asked && asked !== told, asked);
  await rest(2500); await say('Phone aa gaya'); await until(p, `document.querySelector('.caption')?.innerText !== ${JSON.stringify(asked)} && !!document.querySelector('.caption')?.innerText && !!document.querySelector('${play.replace(/"/g, '\\"')}')`); await rest(2500);
  await shot('3-phone'); ok(`${w} it stays paused with a kind word`, !!(await p.$(play)), await text(p, '.caption')); const kind = await text(p, '.caption'); await rest(6000); ok(`${w} and does not nag`, (await text(p, '.caption')) === kind && !!(await p.$(play)));
  await p.click(play); await rest(800); ok(`${w} the lesson goes on`, !!(await p.$(pause)) && (await text(p, '.caption')) !== kind); ok(`${w} no errors`, !errors.length, errors);
  console.log(`     first idea after ${((t1 - t0) / 1000).toFixed(1)}s`); (await captions()).forEach(([t, c]) => console.log(`     ${((t - t0) / 1000).toFixed(1).padStart(5)}  ${c}`)); await p.close();
};
const quiz = async () => {
  const { p, errors, say, shot } = await tab(1440, 900); await p.goto(`${url}/#/lesson/${quizLesson}`); await p.waitForSelector('.big'); await p.click('.big');
  await rest(1500); await until(p, `!!document.querySelector('.quiz-slide')`, 40_000);
  ok('a quiz is on screen', !!(await p.$('.quiz-slide'))); await rest(3000);
  for (const q of ['Kya aap mujhe dekh sakte ho?', 'Chai pi lun kya?']) { const before = await text(p, '.caption'); await say(q); await until(p, `(() => { const c = document.querySelector('.caption')?.innerText ?? ''; return c && c !== ${JSON.stringify(before)} && !c.startsWith(${JSON.stringify(q.slice(0, 5))}); })()`); await rest(300); const c = await text(p, '.caption'); console.log(`     ${q} -> ${c}`); ok('answers what was said', !!c && !/suna nahi/i.test(c), c); await shot(`4-quiz-${q.slice(0, 4)}`); await rest(6500); }
  ok('the quiz is still open', !!(await p.$('.quiz-slide'))); ok('quiz: no errors', !errors.length, errors); await p.close();
};
await Promise.all([opening(1440, 900), opening(390, 844), ...(quizLesson ? [quiz()] : [])]);
await browser.close(); console.log(bad ? `${bad} failed` : 'All passed'); process.exit(bad ? 1 : 0);
