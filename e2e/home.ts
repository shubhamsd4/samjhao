/** Trying something at home, in real Chrome with the camera on. Everything paid is faked, so it costs nothing. `npx tsx e2e/home.ts <url> <out folder>` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const [url = 'http://localhost:3253', out = 'evals/out/home'] = process.argv.slice(2), root = path.join(import.meta.dirname, '..');
fs.mkdirSync(out, { recursive: true });
const l = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8')), L = (say: string, focus: string[] = []) => ({ say, caption: say, focus });
Object.assign(l, { id: 'aaaaaa', kind: 'topic', intro: [], steps: l.steps.map((s: any) => ({ ...s, state: 'full', slide: { ...s.slide, kind: 'made', cite: undefined, visual: { type: 'points', items: ['Light slows down in glass', 'So the ray bends'] } } })) });
const activity = { step: l.steps[0].id, title: 'Paani mein pencil', need: ['Katori ya mug', 'Saada paani', 'Pencil'], todo: ['Katori mein paani bharo', 'Pencil tirchhi, aadhi paani mein daalo', 'Upar se thoda tirchha dekho'], result: 'It looks bent.', lines: [L('Chaaho toh katori, paani aur pencil se ek chhota try karo, warna skip kar do.'), L('Katori mein saada paani bhar lo.', ['1']), L('Ab pencil ko tirchha rakho, aadhi paani ke andar.', ['2']), L('Phir upar se, thoda tirchha hokar dekho.', ['3']), L('Pencil kaisi dikh rahi hai, mujhe batao.')] };
const film = path.join(out, 'glass.mjpeg'), pic = (n: string) => fs.readFileSync(path.join(root, 'evals/fixtures/looks', n + '.jpg'));
fs.writeFileSync(film, Buffer.concat(Array.from({ length: 30 }, () => pic('glass2'))));
const wav = (() => { const n = 8000 * 1.2, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${path.resolve(film)}`] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
for (const [name, w, h] of [['desktop', 1440, 900], ['phone', 390, 844]] as [string, number, number][]) {
  console.log(`\n${name}`);
  const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = [], replies: any[] = [], looks: any[] = [];
  await p.setViewport({ width: w, height: h }); p.on('pageerror', (e: any) => errors.push(e.message));
  await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; const Real = window.WebSocket; (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const x: any = { readyState: 1, send() {}, close() { x.readyState = 3; } }; setTimeout(() => x.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return x; } }); });
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url()), json = (x: unknown) => r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(x) }), body = () => JSON.parse(r.postData() ?? '{}');
    if (!u.pathname.startsWith('/api/lessons') && u.pathname !== '/api/speech') return r.continue();
    if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav });
    if (u.pathname.endsWith('/glance')) return json({ doing: 'lesson', seems: 'fine', shows: 'object', readable: false, hand: false, good: false, unsure: false });
    if (u.pathname.endsWith('/look')) { looks.push(body()); return json({ sees: '', do: 'nothing' }); }
    if (u.pathname.endsWith('/reply')) { const b = body(); replies.push(b); const say = L('Haan, paani se nikalte waqt light mudti hai.'), rows = b.stage === 'home' ? [{ part: 'line', line: say }, { part: 'end', reply: { do: 'answer', heard: b.heard, lines: [say], slides: [], from: 'made', then: 'next' } }] : [{ part: 'home', activity }, { part: 'end', reply: { do: 'answer', heard: b.heard, lines: activity.lines, slides: [], from: 'made' } }]; return r.respond({ status: 200, contentType: 'application/x-ndjson', body: rows.map((x) => JSON.stringify(x)).join('\n') + '\n' }); }
    return json(u.pathname.endsWith('/aaaaaa') ? l : u.pathname.endsWith('/home') ? null : { svg: null });
  });
  const say = async (t: string) => { await p.keyboard.type(t[0]); await p.waitForSelector('.typing'); await p.$eval('.typing', (e) => { (e as HTMLInputElement).value = ''; }); await p.type('.typing', t); await p.keyboard.press('Enter'); };
  await p.goto(`${url}/#/lesson/aaaaaa`); await p.waitForSelector('.big'); await p.click('.big'); await p.waitForSelector('.live .made-slide'); await p.click('[aria-label=Camera]'); await p.waitForSelector('.self');
  await say('Ghar pe kya try kar sakte hain'); await p.waitForSelector('.try-slide'); await p.waitForSelector('.try-slide li.lit'); await rest(500); await p.screenshot({ path: `${out}/${name}-1-telling.png` as `${string}.png` });
  await p.waitForFunction(() => document.querySelector('.hint')?.textContent?.startsWith('Kya dikh raha'), { timeout: 20000 }); await rest(400); await p.screenshot({ path: `${out}/${name}-2-waiting.png` as `${string}.png` });
  ok('fits without scrolling', await p.evaluate(() => { const m = document.querySelector('.live > main')!; return m.scrollHeight <= m.clientHeight + 1 && document.documentElement.scrollWidth <= innerWidth; }));
  for (let i = 0; i < 40 && !looks.some((x) => x.stage === 'home'); i++) await rest(500);
  ok('the same camera looks, and knows what they are trying', !!looks.find((x) => x.stage === 'home')?.doing?.includes('Paani mein pencil'));
  await say('Pencil tedhi dikh rahi hai'); await p.waitForFunction(() => !document.querySelector('.try-slide'), { timeout: 20000 });
  ok('what they saw was answered, with a picture, and the lesson is back', replies[1]?.stage === 'home' && replies[1].frame?.startsWith('/9j/') && !!(await p.$('.made-slide')));
  ok('no errors in the page', !errors.length, errors); await p.close();
}
await browser.close(); console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); process.exit(bad ? 1 : 0);
