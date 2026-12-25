/** Real AI: a request while a question is open is followed the first time, and its picture is waited for. `npx tsx e2e/wish.ts <url> <out folder> <saved lesson id> [idea number]` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url, out, id, n = '6'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const p = await browser.newPage(); await p.setViewport({ width: 1440, height: 900 });
await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; });
let bad = 0; const t0 = Date.now(), rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const at = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(5), ok = (what: string, yes: boolean) => { if (!yes) bad++; console.log(at(), yes ? 'ok  ' : 'FAIL', what); };
const until = (f: string, ms: number) => p.waitForFunction(f, { timeout: ms }).then(() => true, () => false);
const text = (q: string) => p.$eval(q, (e) => (e as HTMLElement).innerText).catch(() => '');
const log: string[] = []; let last = '', watching = true;
void (async () => { while (watching) { const c = await text('.caption'), s = `${await p.$('.sketching') ? 'PENCIL ' : await p.$('.made-slide .art svg') ? 'PICTURE' : '       '}| ${c}`; if (c && s !== last) { last = s; log.push(s); console.log(at(), s); } await rest(150); } })().catch(() => {});
const say = async (t: string) => { await p.keyboard.press(t[0] as any); await p.waitForSelector('.typing'); await p.type('.typing', t.slice(1)); await p.keyboard.press('Enter'); console.log(at(), 'STUDENT:', t); };
await p.goto(`${url}/#/lesson/${id}`); await p.waitForSelector('.pane .big'); await p.click('.pane .big'); await rest(2500);
const title = (await (await fetch(`${url}/api/lessons/${id}`)).json() as any).steps[+n - 1];
if (!(await p.$('.path'))) { await p.click('.menu'); await p.waitForSelector('.path'); }
await p.evaluate((idea) => { [...document.querySelectorAll<HTMLElement>('.path button')].find((b) => b.textContent!.includes(idea))!.click(); }, title.idea);
await rest(5000); await p.screenshot({ path: `${out}/start.png` }); console.log(at(), 'on', (await text('h1')).slice(0, 60)); await say('next');
const quizzed = await until(`!!document.querySelector('.quiz-slide button')`, 15_000); ok('quiz', quizzed); if (!quizzed) { await browser.close(); process.exit(1); }; await rest(1500);
await p.evaluate((o) => { ([...document.querySelectorAll('.quiz-slide button')].find((b) => (b as HTMLElement).innerText.includes(o)) as HTMLElement).click(); }, title.quiz.options[title.quiz.answer]);
ok('asked to explain', await until(`!!document.querySelector('.turn')`, 30_000)); await rest(1200);
for (const [k, wish] of ['Accha samjha main, abhi in carrom coins par koi vertical force hai gravity ki? Agar hai toh woh aap draw karke bataoge mujhe.', 'Theek hai, theek hai. Kya aap ek inclined plane draw kar sakte ho aur us coin ke forces, force vector se draw kar sakte ho please?'].entries()) {
  const from = log.length; await say(wish); const t = Date.now();
  ok('the pencil is drawing', await until(`!!document.querySelector('.sketching')`, 25_000)); console.log(at(), `slide after ${((Date.now() - t) / 1000).toFixed(1)}s`);
  await rest(1900); await p.screenshot({ path: `${out}/${k}-pencil.png` });
  ok('the picture comes', await until(`!!document.querySelector('.made-slide .art svg')`, 30_000)); console.log(at(), `picture after ${((Date.now() - t) / 1000).toFixed(1)}s`);
  await rest(3500); await p.screenshot({ path: `${out}/${k}-picture.png` });
  ok('the lesson question was not asked first', !log.slice(from).some((x) => x.includes(title.explain.ask.caption.slice(0, 40))));
  await rest(k ? 9000 : 2500);
}
watching = false; await browser.close(); console.log(bad ? `${bad} failed` : 'All passed'); process.exit(bad ? 1 : 0);
