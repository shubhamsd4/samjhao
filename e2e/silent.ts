/** A learner who never says a word, in real Chrome with the real writer of the short lines (about 3 cents). Then remarks, a wrong answer and a server that is down. `npx tsx e2e/silent.ts <url> <out folder> <saved lesson id with two written ideas>` */
import fs from 'node:fs';
import puppeteer, { type Page } from 'puppeteer-core';

const [url, out, id] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const SEC = 2.4;
const wav = (() => { const n = 8000 * SEC, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = (p: Page, f: string, ms: number) => p.waitForFunction(f, { timeout: ms }).then(() => true, () => false);
const lesson = await (await fetch(`${url}/api/lessons/${id}`)).json() as any;

async function open() {
  const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = [], made = new Map<string, string>(), t0 = Date.now();
  let down = false;
  await p.setViewport({ width: 1280, height: 820 });
  p.on('pageerror', (e: any) => errors.push(e.message));
  await p.evaluateOnNewDocument(() => {
    (globalThis as any).__name = (f: unknown) => f;
    const Real = window.WebSocket;
    (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const s: any = { readyState: 1, send() {}, close() { s.readyState = 3; } }; setTimeout(() => s.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return s; } });
    (window as any).__c = [];
    let was = '';
    setInterval(() => { const c = (document.querySelector('.caption') as HTMLElement)?.innerText ?? ''; if (c !== was) { was = c; if (c) (window as any).__c.push([Date.now(), c]); } }, 50);
  });
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav });
    if (u.pathname.endsWith('/log')) return r.respond({ status: 200, contentType: 'application/json', body: '{}' });
    if (/\/(next|draw)/.test(u.pathname) || (down && r.method() === 'POST')) return r.respond({ status: 503, contentType: 'application/json', body: '{}' });
    return r.continue();
  });
  p.on('response', async (r) => {
    if (!r.url().endsWith('/cues') || !r.ok()) return;
    for (const [k, v] of Object.entries(await r.json().catch(() => ({})) as Record<string, any>)) made.set(v.caption, k);
  });
  const type = async (x: string) => { await p.keyboard.press(x[0] as 'A'); await p.waitForSelector('.typing'); await p.type('.typing', x.slice(1)); await p.keyboard.press('Enter'); };
  await p.goto(`${url}/#/lesson/${id}`);
  await p.waitForSelector('.big');
  await p.click('.big');
  const captions = async () => (await p.evaluate(() => (window as any).__c as [number, string][])).map(([at, text]) => ({ at, text, cue: made.get(text) ?? [...made].find(([x]) => text.length > 8 && x.includes(text))?.[1] ?? '' }));
  return { p, errors, captions, type, t0, down: (x: boolean) => { down = x; } };
}

const silent = async () => {
  const x = await open(), log: string[] = [];
  ok('waits for them after two unanswered questions', await until(x.p, `!!document.querySelector('.controls button[aria-label="Aage badho"]')`, 210_000));
  await rest(3500);
  await x.p.screenshot({ path: `${out}/waiting.png` });
  const c = await x.captions();
  let last = 0;
  for (const l of c) { log.push(`${((l.at - x.t0) / 1000).toFixed(1).padStart(6)}s ${last ? `+${((l.at - last) / 1000).toFixed(1)}` : ''}`.padEnd(16) + `${l.cue || 'lesson'}`.padEnd(10) + l.text); last = l.at; }
  console.log(log.join('\n'));
  const gaps = c.slice(1).map((l, i) => Math.round((l.at - c[i].at) / 1000));
  ok('the longest silence is under 22 seconds', Math.max(...gaps) - SEC < 22, gaps);
  ok('nudged, helped and told', ['quiz1', 'quiz2', 'quiz3'].every((k) => c.some((l) => l.cue === k)) && c.some((l) => l.text === lesson.steps[0].quiz.right.caption), c.map((l) => l.cue));
  const known = new Set<string>(lesson.steps.flatMap((s: any) => [...(s.slide?.lines ?? []), ...(s.again?.lines ?? []), s.quiz?.right, s.quiz?.wrong, s.explain?.ask].map((l: any) => l?.caption).concat(s.quiz?.ask)).concat(lesson.intro.map((l: any) => l.caption)));
  const others = c.filter((l) => !l.cue && !known.has(l.text)).map((l) => l.text);
  ok('every line comes from the lesson or was written now', !others.length, others);
  ok('no errors', !x.errors.length, x.errors);
};

const talking = async () => {
  const x = await open();
  await until(x.p, `document.querySelectorAll('.made-slide').length > 0`, 20_000);
  await rest(1500);
  const after = async (what: string) => {
    const n = (await x.captions()).length, t = Date.now();
    await x.type(what);
    await rest(7000);
    const c = (await x.captions()).slice(n);
    console.log(`     "${what}" -> ${c.map((l) => `[${((l.at - t) / 1000).toFixed(1)}s ${l.cue || 'reply or lesson'}] ${l.text}`).join('  ')}`);
  };
  await after('Pagal hai kya bhai?');
  await after('Good job.');
  await after('Thoda dheere bolo');
  const n0 = (await x.captions()).length, t = Date.now();
  await x.p.click('button[aria-label="Pause"]');
  await rest(4500);
  const care = (await x.captions()).slice(n0).find((l) => l.cue === 'pause');
  console.log(`     pause -> [${care ? ((care.at - t) / 1000).toFixed(1) : '-'}s] ${care?.text}`);
  ok('asks what happened after a pause', !!care, (await x.captions()).slice(n0));
  await x.p.click('.controls button[aria-label="Aage badho"]');
  await rest(1500);
  x.down(true);
  const n = (await x.captions()).length;
  await x.type('Rainbow kaise banta hai?');
  const told = await until(x.p, `/nahi hua/.test(document.querySelector('.hint')?.innerText ?? '')`, 8000);
  await x.p.screenshot({ path: `${out}/down.png` });
  ok('when the server is down it is shown, not spoken', told && !(await x.captions()).slice(n).some((l) => /work|try again/i.test(l.text)));
  x.down(false);
  ok('the quiz comes', await until(x.p, `!!document.querySelector('.options button')`, 60_000));
  await rest(3500);
  const wrong = [0, 1, 2].find((i) => i !== lesson.steps[0].quiz.answer)!, m = (await x.captions()).length;
  await (await x.p.$$('.options button'))[wrong].click();
  await rest(9000);
  const c = (await x.captions()).slice(m);
  console.log(`     wrong pick -> ${c.map((l) => `[${l.cue || 'lesson'}] ${l.text}`).join('  ')}`);
  ok('a wrong pick gets a reaction for that option', c.some((l) => l.cue.startsWith('opt')), c);
  ok('no errors while talking', !x.errors.length, x.errors);
};

await Promise.all([silent(), talking()]);
await browser.close();
console.log(bad ? `${bad} failed` : 'All passed');
process.exit(bad ? 1 : 0);
