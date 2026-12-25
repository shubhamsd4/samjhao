/** A whole new lesson with the real models and voice, played to its end: a guess, two misses on the first idea, then right answers. It lists every silence. `npx tsx e2e/full.ts <url> <out folder> "<topic>" [minutes]` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url, out, topic, mins = '9'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, defaultViewport: { width: 1440, height: 900 }, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-features=AudioServiceSandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${new URL('../evals/out/e2e/silence.wav', import.meta.url).pathname}`] });
const p = await b.newPage(), rest = (ms: number) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6);
const errors: string[] = [], asked = new Map<string, number>(); let n = 0, last = '', idea = -1, done = false, turns = 0, was = '', told = 0;
p.on('pageerror', (e: any) => errors.push(e.message)); p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(url)) errors.push(`${r.status()} ${r.url()}`); });
await p.evaluateOnNewDocument(() => {
  (globalThis as any).__name = (f: unknown) => f; const w = window as any; w.__s = []; localStorage.setItem('samjhao:practised', '1'); localStorage.setItem('samjhao:lang', 'hinglish');
  const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (!(this as any).__w) { (this as any).__w = 1; for (const k of ['playing', 'pause', 'ended']) this.addEventListener(k, () => w.__s.push([k === 'playing' ? 1 : 0, Date.now()])); } return play.call(this); };
});
const shot = async (name: string) => { await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` as `${string}.png` }); };
const say = async (t: string) => { console.log(at(), '  >> ' + t); await p.keyboard.type(t[0]); await p.waitForSelector('.typing', { timeout: 4000 }); await p.type('.typing', t.slice(1)); await p.keyboard.press('Enter'); };
const look = () => p.evaluate(() => { const q = (s: string) => document.querySelector(s)?.textContent?.trim() ?? ''; return { cls: (document.querySelector('.live')?.className ?? 'start').replace('live', '').trim(), cap: q('.caption'), hint: q('.hint'), h1: q('main h1'), all: q('main').slice(0, 160), end: !!document.querySelector('.end'), id: location.hash.split('/').pop()! }; });
const get = async (id: string) => (await fetch(`${url}/api/lessons/${id}`)).json();
try {
  await p.goto(url); await p.waitForSelector('form'); await p.type('input[type=text]', topic); await rest(200); const tap = Date.now(); await p.click('.go');
  let first = 0; const end = Date.now() + Number(mins) * 60_000;
  while (Date.now() < end && !done) {
    const l = await look(), line = `[${l.cls}] ${l.h1.slice(0, 40)} | ${l.cap} | ${l.hint}`;
    if (line !== last) { console.log(at(), line); last = line; }
    if (!first && /made|film/.test(l.cls) && l.h1) { first = Date.now() - tap; console.log(`FIRST SLIDE ${(first / 1000).toFixed(1)}s`); await p.click('[aria-label^=Speed]'); }
    if (l.cls !== was) { if (/^you/.test(l.cls)) turns++; was = l.cls; }
    if (/^you/.test(l.cls) && /Just start/.test(l.hint) && told && Date.now() - told > 9000) { turns++; told = 0; }
    if (l.end) { await rest(1500); await shot('done'); done = true; break; }
    const once = async (key: string, wait: number, f: () => Promise<void>) => { const c = asked.get(key); if (c === undefined) { asked.set(key, Date.now()); return; } if (c > 0 && Date.now() - c > wait) { asked.set(key, -1); await f(); } };
    if (first && l.id) {
      const steps = (await get(l.id)).steps as any[], quiz = /^quiz/.test(l.cls) ? steps.findIndex((s) => s.quiz?.ask && l.all.includes(s.quiz.ask.slice(0, 30))) : -1;
      if (quiz >= 0) { idea = quiz; const s = steps[quiz], miss = quiz === 0; await once('quiz' + quiz, 2500, async () => { await shot('quiz'); await say('option ' + 'ABC'[miss ? (s.quiz.answer + 1) % 3 : s.quiz.answer]); }); }
      else if (/guess|draw/i.test(l.hint)) await once('guess' + l.h1, 1500, async () => { await shot('guess'); await say('Woh dheere dheere apne aap ruk jayega'); });
      else if (/chhota sawaal/i.test(l.all)) await once('check' + l.all, 2500, async () => { await shot('check'); await say('Pata nahi, samajh nahi aa raha'); });
      else if (/^you/.test(l.cls) && /Just start/.test(l.hint)) { const s = steps[idea] ?? steps[0]; await once('explain' + turns, 1200, async () => { await shot('explain'); await say(idea <= 0 && !asked.has('missed') ? 'Shayad kyunki cheezein thak jaati hain' : [...(s.explain.points ?? s.explain.mustSay ?? s.explain.must ?? []), ...s.slide.lines.slice(0, 4).map((x: any) => x.caption)].join('. ').slice(0, 480)); asked.set('missed', -1); told = Date.now(); }); }
    }
    await rest(120);
  }
  if (!done) { await shot('unfinished'); console.log('NOT FINISHED'); }
  const l = await look(), s = (await p.evaluate(() => (window as any).__s)) as [number, number][], gaps: [number, number][] = [];
  for (let i = 1; i < s.length; i++) if (s[i][0] && !s[i - 1][0]) gaps.push([s[i][1] - s[i - 1][1], s[i - 1][1] - t0]);
  console.log('SILENCES over 1.5 s:', gaps.filter((g) => g[0] > 1500).map((g) => `${(g[0] / 1000).toFixed(1)}s at ${(g[1] / 1000).toFixed(0)}`).join(', '));
  const x = await get(l.id); console.log('LESSON', l.id, x.title, '\n' + x.steps.map((k: any) => `  ${k.state} ${k.idea}${k.slide?.guess ? ' [guess]' : ''}${k.basic ? ' [basic]' : ''} ${k.slide?.visual?.type ?? k.slide?.kind}`).join('\n'));
} catch (e) { console.log('FAILED', (e as Error).message); await shot('failed').catch(() => {}); }
console.log('ERRORS', errors.length ? [...new Set(errors)].join('\n') : 'none'); await b.close();
