/**
 * Runs whole lessons in a real Chrome window against the running app.
 *   npx tsx e2e/run.ts pdf|topic|video|two [--lang hinglish] [--steps 1] [--wav file.wav]
 * Without --wav the learner "speaks" by typing. With it, Chrome plays that recording as the microphone.
 */
import path from 'node:path';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const arg = (n: string, d = '') => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const kind = process.argv[2] ?? 'pdf', steps = Number(arg('steps', '1')), lang = arg('lang', 'hinglish'), wav = arg('wav'), id = arg('lesson'), url = arg('url', 'http://localhost:3210');
const out = path.join(ROOT, 'evals/out/e2e', arg('name', kind)); fs.mkdirSync(out, { recursive: true });
const FILES: Record<string, string[]> = { pdf: ['light-and-refraction.pdf'], two: ['light-and-refraction.pdf', 'class-notes.pdf'], money: ['how-savings-grow.pdf'], hindi: ['prakash-sanshleshan.pdf'] };
const TEXT: Record<string, string> = { topic: 'Why is the sky blue?', video: 'https://www.youtube.com/watch?v=aircAruvnKk' };

const silence = path.join(out, 'silence.wav');
{ const n = 16000 * 4, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); fs.writeFileSync(silence, b); }
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, defaultViewport: { width: 1440, height: 900 },
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-features=AudioServiceSandbox', // or Chrome can't read the recording
     '--use-fake-ui-for-media-stream', // Never the real microphone: a test must not listen to the room it runs in.
    '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav ? path.resolve(wav) + '%noloop' : silence}`],
});
const page = await browser.newPage(); await page.evaluateOnNewDocument('globalThis.__name = (f) => f'); // tsx adds calls to this helper
const t0 = Date.now(), problems: string[] = [];
const at = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6) + 's';
page.on('pageerror', (e: any) => problems.push('page error: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/youtube|doubleclick|googlevideo|ERR_BLOCKED/i.test(m.text() + (m.location().url ?? ''))) problems.push('console: ' + m.text().slice(0, 300) + ' ' + (m.location().url ?? '')); });
page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(url)) problems.push(`${r.status()} ${r.url()}`); });
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
interface Look { cls: string; caption: string; hint: string; head: string; h1: string; ideas: number; mode: string }
const look = () => page.evaluate(() => { const q = (s: string) => document.querySelector(s)?.textContent?.trim() ?? ''; return { cls: document.querySelector('.live')?.className ?? 'start', caption: q('.caption'), hint: q('.hint'), head: q('.live > header'), h1: q('main h1'), ideas: document.querySelectorAll('.ideas li').length, mode: document.querySelector('.floor')?.className ?? '' }; }) as Promise<Look>;
let n = 0;
const shot = async (name: string) => { await rest(500); await page.screenshot({ path: path.join(out, `${String(++n).padStart(2, '0')}-${name}.png`) as `${string}.png` }); };
const seen: Record<string, number> = {}; let last = '';
/** Watches the screen until something is true, printing every change with its time. */
async function until(what: string, ok: (l: Look) => boolean, ms = 60_000): Promise<Look> {
  const end = Date.now() + ms;
  for (;;) {
    const l = await look(), line = `[${l.cls.replace('live', '').trim() || 'page'}] ${l.caption} | ${l.hint} | ${l.head} | ideas ${l.ideas}`;
    if (line !== last) { console.log(at(), line); last = line; }
    if (ok(l)) { seen[what] ??= (Date.now() - t0) / 1000; return l; }
    if (Date.now() > end) { await shot('stuck'); throw new Error(`Never got to: ${what}`); }
    await rest(80);
  }
}
const say = async (t: string) => { console.log(at(), '>> ' + t); await page.keyboard.type(t[0]); await page.waitForSelector('.typing'); await page.type('.typing', t.slice(1)); await page.keyboard.press('Enter'); };
const type = (c: string) => (l: Look) => l.cls.split(' ').includes(c);
const teaching = (l: Look) => l.cls !== 'start' && !l.ideas && !!l.caption && !/prep/.test(l.cls) && /Page|page|Video|Made/.test(l.head);

try {
  await page.goto(id ? `${url}/#/lesson/${id}` : url);
  await page.evaluate((l) => { localStorage.setItem('samjhao:lang', l); }, lang); await page.reload();
  await page.waitForSelector(id ? '.big' : 'form');
  if (id) await page.click('.big');
  else {
    await shot('start');
    if (FILES[kind]) await (await page.$('input[type=file]'))!.uploadFile(...FILES[kind].map((f) => path.join(ROOT, 'samples', f)));
    else await page.type('input[type=text]', TEXT[kind] ?? kind);
    await rest(200); await shot('ready');
    await page.click('.go');
  }
  const tap = Date.now();
  if (!id) { await until('first voice', (l) => l.caption.length > 4); await until('first idea', (l) => l.ideas > 0); await until('three ideas', (l) => l.ideas > 2, 30_000); await shot('ideas'); if (!wav) await say('ruko'); }
  await until('first slide', teaching, 90_000); if (!wav) { await page.click('[aria-label^=Speed]'); await page.click('[aria-label^=Speed]'); } console.log(`FIRST SLIDE ${((Date.now() - tap) / 1000).toFixed(1)}s after the tap`); await shot('slide');
  if (kind === 'video' && !wav) { await rest(5000); await shot('clip'); }
  if (!wav) {
    for (let i = 0; i < steps; i++) {
      if (i === 0) {
        const before = await until('a line', (l) => l.caption.length > 10 && !type('film')(l) || (type('film')(l) && l.caption.length > 10), 150_000); await rest(2000); await shot('teaching');
        for (const [q, name] of [['Iska matlab simple mein batao, example ke saath?', 'answer'], ['Iska ek diagram bana ke dikhao', 'diagram']]) {
          await say(q); const asked = Date.now();
          await until(name + ' starts', (l) => !l.mode.includes('you') && l.caption.length > 4 && l.caption !== before.caption, 40_000); console.log(`   ${name}: ${((Date.now() - asked) / 1000).toFixed(1)}s`);
          if (name === 'diagram') { await until('made slide', (l) => type('made')(l), 40_000); await rest(9000); }
          await shot(name);
          await until('back to teaching', (l) => /^Say “|“Ruko”/.test(l.hint) && !/Made for you, not|Tumhare liye banaya/.test(l.head) || type('quiz')(l), 90_000);
        }
      }
      await until('quiz', type('quiz'), 120_000); await shot('quiz');
      await rest(1500); await say(i === 0 ? 'option C' : 'option A'); await rest(700); await shot('quiz-picked');
      await until('explain', type('you'), 120_000); await until('explain listening', (l) => type('you')(l) && /Just start|Bas bolna/.test(l.hint), 40_000); await shot('explain');
      await say(arg('explain', 'Light ek medium se doosre mein jaate hue slow ya fast hoti hai, isliye uska direction badal jaata hai')); await until('marked', (l) => type('you')(l) && l.caption.length > 4 && !l.mode.includes('stop'), 30_000); await rest(1200); await shot('marked');
      await say('aage badho'); await rest(1500);
    }
    if (arg('finish')) { for (let k = 0; k < 40 && !(await page.$('.end')); k++) { await say('aage badho'); await rest(1800); } await until('done', () => true); await rest(1500); await shot('done'); }
  } else await until('end of recording', () => false, Number(arg('listen', '40')) * 1000).catch(() => {});
  console.log('LESSON', await page.evaluate(() => location.hash));
} catch (e) { console.log('FAILED', (e as Error).message); process.exitCode = 1; }
console.log('TIMES', JSON.stringify(seen)); if (problems.length) { console.log('PROBLEMS\n' + [...new Set(problems)].join('\n')); process.exitCode = 1; }
await browser.close();
