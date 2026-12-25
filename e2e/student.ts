/** A new learner: the teacher asks about them, answers, draws, quizzes, remembers, and knows them in the next lesson. Real models and voice; the learner types.
 * `npx tsx e2e/student.ts <url> <out folder> "<topic>" "<second topic>"` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url, out, topic = 'Noise cancelling headphones kaise kaam karte hain', second = 'Curve ball hawa mein kaise mudti hai'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const wav = `${out}/silent.wav`, len = 16000 * 2 * 5, w = Buffer.alloc(44 + len); w.write('RIFF', 0); w.writeUInt32LE(36 + len, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(16000, 24); w.writeUInt32LE(32000, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(len, 40); fs.writeFileSync(wav, w);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, defaultViewport: { width: 1440, height: 900 }, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`] });
const p = await b.newPage(), rest = (ms: number) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(), errors: string[] = []; let n = 0, last = '', bad = 0;
p.on('pageerror', (e: any) => errors.push(e.message)); p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(url)) errors.push(`${r.status()} ${r.url()}`); });
await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; localStorage.setItem('samjhao:lang', 'hinglish'); });
const log = (s: string) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), s), ok = (what: string, yes: boolean, more = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, more); };
const shot = async (name: string) => { await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` as `${string}.png` }); };
const look = () => p.evaluate(() => { const q = (s: string) => document.querySelector(s)?.textContent?.trim() ?? ''; return { cls: (document.querySelector('.live')?.className ?? '').replace('live', '').trim(), cap: q('.caption'), h1: q('main h1'), all: q('main'), hint: q('.hint'), id: location.hash.split('/').pop()! }; });
type Look = Awaited<ReturnType<typeof look>>;
const until = async (what: string, f: (l: Look) => boolean, ms = 60_000) => { for (const end = Date.now() + ms; Date.now() < end; await rest(100)) { const l = await look(), row = `[${l.cls}] ${l.h1.slice(0, 40)} | ${l.cap}`; if (row !== last) { log(row); last = row; } if (f(l)) return l; } ok(what, false, 'never came'); await shot('stuck'); return look(); };
const say = async (t: string) => { log('>> ' + t); await p.keyboard.type(t[0]); await p.waitForSelector('.typing', { timeout: 4000 }); await p.type('.typing', t.slice(1)); await p.keyboard.press('Enter'); const c = (await look()).cap; return c; };
const student = () => p.evaluate(async () => (await fetch('/api/student', { headers: { 'x-student': localStorage.getItem('samjhao:student')! } })).json()) as Promise<{ facts: { type: string; fact: string }[] }>;
/** Says something and gives back every line said within this time. */
const reply = async (t: string, ms: number) => { await say(t); const got: string[] = []; for (const end = Date.now() + ms; Date.now() < end; await rest(100)) { const c = (await look()).cap; if (c && c !== got.at(-1)) { got.push(c); log('   ' + c); } } return got; };
const begin = async (t: string) => { await p.waitForSelector('form'); await p.type('input[type=text]', t); await rest(200); await p.click('form .go'); };
try {
  await p.goto(url); await p.waitForSelector('form'); await shot('start'); await begin(topic);
  let l = await until('a question about them at the start', (x) => /\?/.test(`${x.cap} ${x.h1}`) && !/kya samajhna/i.test(x.h1), 25_000);
  ok('asks about them before the lesson', /\?/.test(`${l.cap} ${l.h1}`), l.h1); await shot('asks'); await rest(5000);
  await say('Mujhe apna khud ka music studio banana hai, aur main guitar bajata hoon'); await rest(4500); await shot('answers');
  l = await until('first slide', (x) => /made|film/.test(x.cls) && !!x.h1, 90_000); await rest(2500); await shot('slide');
  let r = await reply('Thoda dheere bolo, aur yeh baat guitar ke example se samjhao', 15_000); await shot('two-things'); ok('explained it with a guitar', /guitar|string/i.test(r.join(' '))); const speed = await p.$eval('[aria-label^=Speed]', (x) => x.textContent ?? ''); ok('and speaks slower', /0[.,]/.test(speed), speed);
  r = await reply('Ek diagram bana ke dikhao na', 28_000); await shot('drawing'); ok('drew something', r.length > 0);
  await say('Aage badho');
  // Sometimes something to try at home comes first.
  l = await until('quiz or something to try', (x) => /^quiz/.test(x.cls) || (/^made/.test(x.cls) && /skip|mahsoos|try/i.test(x.cap)), 60_000); if (!/^quiz/.test(l.cls)) { await shot('try-at-home'); await say('Skip karo'); }
  l = await until('quiz', (x) => /^quiz/.test(x.cls) || !!x.all.match(/\bA\b.*\bB\b.*\bC\b/s), 60_000); await rest(2500); await shot('quiz');
  const steps = (await (await fetch(`${url}/api/lessons/${l.id}`)).json()).steps as any[], s = steps.find((x) => x.quiz?.ask && l.all.includes(x.quiz.ask.slice(0, 30)));
  await say('option ' + 'ABC'[s?.quiz.answer ?? 0]); l = await until('explain', (x) => /^you/.test(x.cls), 30_000); await rest(3000); await shot('explain');
  await say(s ? [...(s.explain?.points ?? s.explain?.mustSay ?? []), ...s.slide.lines.slice(0, 3).map((x: any) => x.caption)].join('. ').slice(0, 400) : 'Pata nahi'); await rest(14_000); await shot('after');
  r = await reply('Tumhe mere baare mein kya pata hai?', 9000); await shot('knows'); ok('says what it knows', /guitar|studio|music/i.test(r.join(' ')), r.join(' '));
  let k = await student(); ok('kept what they said', k.facts.some((f) => /guitar|studio|music/i.test(f.fact)), JSON.stringify(k.facts));
  await p.goto(`${url}/#/you`); await p.waitForSelector('.known h1'); await rest(6000); await p.reload(); await p.waitForSelector('.known section', { timeout: 8000 }).catch(() => ok('page shows facts', false)); await shot('page');
  await p.evaluate(() => { location.hash = '#/'; }); await rest(500); await p.goto('about:blank'); await p.goto(url + '/'); const old = l.id; await begin(second);
  await until('greeting', (x) => !!x.id && x.id !== old && /\?/.test(`${x.cap} ${x.h1}`) && !/kya samajhna/i.test(x.h1), 25_000); await shot('second-start');
  l = await until('second lesson', (x) => /made|film/.test(x.cls) && !!x.h1, 90_000); ok('it is a new lesson', l.id !== old); await shot('second');
  r = await reply('Isko mere kisi pasand ki cheez se jodo', 12_000); await shot('second-reply'); ok('uses what it knows in the next lesson', /guitar|studio|music|sur|string/i.test(r.join(' ')), r.join(' '));
  r = await reply('Guitar wali baat bhool jao', 10_000); k = await student(); ok('forgets when asked', !k.facts.some((f) => /guitar/i.test(f.fact)), JSON.stringify(k.facts)); await shot('forgets');
  await p.goto('about:blank'); await p.goto(`${url}/#/you`); await p.waitForSelector('.known li button'); await p.setViewport({ width: 390, height: 844 }); await rest(500); await shot('page-phone'); ok('fits a phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const before = (await student()).facts.length; await p.click('.known li .bin'); await p.waitForSelector('.sure[open]'); await p.click('.sure .danger'); await rest(800); ok('one fact deleted', (await student()).facts.length === before - 1);
  await p.click('.known .all'); await rest(200); await p.click('.sure .danger'); await rest(800); ok('all facts deleted', (await student()).facts.length === 0 && /Nothing yet/.test((await look()).all));
} catch (e) { bad++; console.log('FAILED', (e as Error).message); await shot('failed').catch(() => {}); }
console.log('ERRORS', errors.length ? [...new Set(errors)].join('\n') : 'none', `\n${bad} failed`); await b.close();
