/** The learner's own page beside a slide, in real Chrome, with a saved PDF lesson. Speech and answers are faked, so it costs nothing. `npx tsx e2e/book.ts <url> <out folder> <lesson id> [only: desktop, phone or sizes]` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const [url = 'http://localhost:3255', out = 'evals/out/book', from = 'f1af7557-f9c'] = process.argv.slice(2), root = path.join(import.meta.dirname, '..');
fs.mkdirSync(out, { recursive: true });
const whole = JSON.parse(fs.readFileSync(path.join(root, `.data/lessons/${from}.json`), 'utf8')), pdf = fs.readFileSync(path.join(root, `.data/files/${from}-s1.pdf`));
const steps = whole.steps.filter((s: any) => s.slide.kind === 'made' && s.slide.cite?.page && s.slide.visual.svg);
const wav = (() => { const n = 8000 * 3, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function run(name: string, w: number, h: number, step: any, deep: boolean, change: (s: any) => void = () => {}) {
  const say: string[] = [], ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; say.push(`${yes ? 'ok  ' : 'FAIL'} ${what}${yes ? '' : ' ' + JSON.stringify(more)}`); };
  const s = structuredClone(step); change(s);
  const l = { ...whole, id: 'aaaaaa', intro: [], steps: [{ ...s, state: 'full' }] }, small = w <= 1180, tag = `${name}-${s.id}`;
  const c = await browser.createBrowserContext(), p = await c.newPage(), errors: string[] = [], asked: string[] = [];
  await p.setViewport({ width: w, height: h, deviceScaleFactor: small ? 2 : 1 }); p.on('pageerror', (e: any) => errors.push(e.message));
  await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; const Real = window.WebSocket; (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const x: any = { readyState: 1, send() {}, close() { x.readyState = 3; } }; setTimeout(() => x.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return x; } }); });
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url()), json = (x: unknown) => r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
    if (!u.pathname.startsWith('/api/lessons') && u.pathname !== '/api/speech') return r.continue();
    if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav });
    if (u.pathname.includes('/files/')) return r.respond({ status: 200, contentType: 'application/pdf', body: pdf });
    if (u.pathname.endsWith('/reply')) { asked.push(u.pathname); return json({ part: 'end', reply: { do: 'aside' } }); }
    return json(u.pathname.endsWith('/aaaaaa') ? l : u.pathname.endsWith('/home') ? null : { svg: null });
  });
  await p.goto(`${url}/#/lesson/aaaaaa`); await p.waitForSelector('.big'); await p.click('.big');
  await p.waitForSelector('.made-slide.sourced', { timeout: 15000 });
  if (s.slide.guess) ok('the page is hidden until the guess is over', (await p.$eval('.book', (e) => getComputedStyle(e).visibility)) === 'hidden');
  else {
    await p.waitForSelector('.book .mark canvas', { timeout: 15000 }); await rest(1800);
    await p.screenshot({ path: `${out}/${tag}.png` as `${string}.png` });
    const m = await p.evaluate(() => {
      const box = (q: string) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
      const main = document.querySelector('.live > main')!;
      return { main: box('.live > main')!, pic: box('.made-slide > .pic')!, svg: box('.made-slide .art svg')!, h1: box('.made-slide h1')!, book: box('.book > button')!, lens: box('.lens'), face: box('.face')!, away: !!document.querySelector('.crowded'), mark: box('.book .mark')!, chip: box('.origin.chip'), over: main.scrollHeight - main.clientHeight, side: document.documentElement.scrollWidth - innerWidth, named: document.querySelector('.made-slide .art svg')!.outerHTML.match(/"#(marigold|coral)"/)?.[0] };
    });
    ok('the drawing is much larger than the book', m.svg.w * m.svg.h > (small ? 3 : 1.4) * m.book.w * m.book.h, m);
    ok('everything fits above the floor', m.h1.y >= m.main.y - 1 && Math.max(m.pic.b, m.book.b) <= m.main.b + 1 && m.over <= 1 && m.side <= 0, m);
    ok('nothing overlaps', small ? m.book.y >= m.pic.b : (m.lens?.x ?? m.book.x) >= m.pic.r && (m.lens?.r ?? 0) <= w, m);
    ok('the quoted lines are whole and small enough', m.mark.w > 40 && m.mark.h > 8 && (small ? m.book.h <= 60 : m.mark.h < 200), m);
    ok('the page button is easy to tap', !!m.chip && m.chip.h >= (small ? 44 : 40) && m.book.h >= 44, m);
    ok('the teacher covers none of it', m.away || [m.pic, m.book, m.h1].every((b) => m.face.r <= b.x + 3 || m.face.x >= b.r - 3 || m.face.y >= b.b - 3 || m.face.b <= b.y + 3), m);
    ok('no colour name is painted black', !m.named, m.named);
    if (deep) {
      const cap = () => p.$eval('.caption', (e) => e.textContent), before = await cap();
      await p.click('.book > button'); await p.waitForSelector('.open-page canvas'); await rest(900);
      await p.screenshot({ path: `${out}/${tag}-open.png` as `${string}.png` });
      const o = await p.evaluate(() => { const a = document.querySelector('.open-page')!.getBoundingClientRect(), i = document.querySelector('.open-page i')!.getBoundingClientRect(), m = document.querySelector('.live > main')!.getBoundingClientRect(); return { fits: a.bottom <= m.bottom + 1 && a.right <= innerWidth, seen: i.top >= a.top && i.top < a.bottom && i.left >= a.left - 1 && i.right <= a.right + 1, slide: !!document.querySelector('.made-slide') }; });
      ok('the page takes the place of the slide, at the marked lines', o.fits && o.seen && !o.slide, o);
      for (let i = 0; i < 40 && (await cap()) === before; i++) await rest(200);
      ok('the teacher goes on meanwhile', (await cap()) !== before && !!(await p.$('.open-page')));
      await p.click('.open-page .bar button'); await rest(200); ok('the cross brings the slide back', !!(await p.$('.made-slide.sourced')) && !(await p.$('.open-page')));
      await p.click('.origin.chip'); await rest(200); ok('the page number opens it too', !!(await p.$('.open-page')));
      await p.keyboard.press('Escape'); await rest(200); ok('Escape closes it', !(await p.$('.open-page')));
    }
  }
  ok('no paid question was asked', !asked.length, asked); ok('no errors in the page', !errors.length, errors);
  console.log(`\n${tag}\n${say.join('\n')}`); await c.close();
}
const first = steps.at(-2) ?? steps[0], jobs: (() => Promise<void>)[] = [];
const only = process.argv[5] ?? '';
for (const [name, w, h] of [['desktop', 1440, 820], ['phone', 390, 844]] as [string, number, number][]) {
  if (only && only !== name) continue;
  for (const s of steps) jobs.push(() => run(name, w, h, s, s === first));
  jobs.push(() => run(`${name}-guess`, w, h, first, false, (s) => { s.slide.guess = { before: 3, ask: { say: 'GUESS', caption: 'GUESS', focus: [] } }; }));
}
for (const [name, w, h] of [['laptop', 1280, 720], ['tablet', 1024, 768], ['narrow', 880, 700], ['large', 1920, 1080], ['small-phone', 360, 640]] as [string, number, number][]) if (!only || only === 'sizes') jobs.push(() => run(name, w, h, first, false));
// Three at a time.
await Promise.all([0, 1, 2].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j().catch((e) => { bad++; console.log('FAIL', e.message); }); }));
await browser.close(); console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); process.exit(bad ? 1 : 0);
