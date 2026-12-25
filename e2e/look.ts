/** Pictures of a lesson at a few moments, on a silent microphone. `npx tsx e2e/look.ts <url> <lesson> <out folder> [width height]` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url, id, out, w = '1440', h = '900'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, defaultViewport: { width: +w, height: +h }, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${new URL('../evals/out/e2e/silence.wav', import.meta.url).pathname}`] });
const p = await b.newPage(), t = Date.now(), at = () => ((Date.now() - t) / 1000).toFixed(0).padStart(2, '0');
p.on('pageerror', (e: any) => console.log('ERROR', e.message));
const shot = async (n: string) => { await p.screenshot({ path: `${out}/${n}.png` as `${string}.png` }); console.log(at(), n); };
const until = (s: string, ms = 60000) => p.waitForSelector(s, { timeout: ms });
await p.goto(`${url}/#/lesson/${id}`); await until('.big'); await p.click('.big');
await until('.pageslide, .made-slide'); await new Promise((r) => setTimeout(r, 1500)); await shot('1-start');
await until('.made-slide .art svg'); console.log(at(), 'drawing begins'); await new Promise((r) => setTimeout(r, 2500)); await shot('2-drawing');
await until('.quiz-slide', 90000); await new Promise((r) => setTimeout(r, 1500)); await shot('3-quiz');
await p.click('.options button:nth-child(1)'); await new Promise((r) => setTimeout(r, 2500)); await shot('4-answer');
console.log('moving parts', await p.evaluate(() => document.querySelectorAll('[data-move],[data-flow],[data-turn],[data-pulse]').length));
await b.close(); process.exit();
