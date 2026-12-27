/** "Watch me solve": the learner writes under the camera, stops, and the teacher asks about the first wrong step. Real Chrome, real glances and reading; the page is drawn, voice and listening are faked. About 3 cents. `npx tsx e2e/page.ts <url>` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const url = process.argv[2] ?? 'http://localhost:3291', root = path.join(import.meta.dirname, '..'), ID = 'page-e2e', saved = path.join(root, '.data/lessons', `${ID}.json`), out = path.join(root, 'evals/out/page');
fs.mkdirSync(out, { recursive: true });
const pics = Object.fromEntries(['watch1', 'watch2', 'above1', 'above2', 'right1', 'blur1'].map((n) => [n, 'data:image/jpeg;base64,' + fs.readFileSync(path.join(root, 'evals/fixtures/looks', n + '.jpg')).toString('base64')]));
const l = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8'));
Object.assign(l, { id: ID, title: 'Solving equations', topic: 'linear equations', kind: 'topic', intro: [], sources: [], steps: l.steps.map((s: any) => ({ ...s, idea: 'Moving a term across the equals sign', about: 'Whatever is done to one side is done to the other.', state: 'full', slide: { ...s.slide, title: 'Both sides stay equal', kind: 'made', cite: undefined, visual: { type: 'points', items: ['Do the same to both sides', 'Then one side is x alone'] } } })) });
l.steps[0].slide.lines = Array.from({ length: 60 }, (_, i) => ({ say: `Dono sides par same kaam karo, step ${i}.`, caption: `Dono sides par same kaam karo, step ${i}.`, focus: [] }));
fs.writeFileSync(saved, JSON.stringify(l));
const wav = (() => { const n = 8000 * 2, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const phone = process.argv[3] === 'phone';
try {
  const p = await browser.newPage(), errors: string[] = [], said: string[] = [], looks: any[] = [], glances: any[] = [], replies: string[] = [], logs: string[] = [];
  await p.setViewport(phone ? { width: 390, height: 844 } : { width: 1440, height: 900 });
  p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.text().startsWith('camera:')) logs.push(m.text()); });
  await p.evaluateOnNewDocument((pics) => {
    (globalThis as any).__name = (f: unknown) => f;
    const Real = window.WebSocket;
    (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const w: any = { readyState: 1, send() {}, close() { w.readyState = 3; } }; setTimeout(() => w.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return w; } });
    const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 640; c.height = 480; (window as any).__who = 'watch1';
    const all = Object.fromEntries(Object.entries(pics).map(([k, v]) => { const i = new Image(); i.src = v as string; return [k, i]; }));
    setInterval(() => { const i = all[(window as any).__who]; if (i.complete) g.drawImage(i, 0, 0, 640, 480); }, 100);
    const md = navigator.mediaDevices, gum = md.getUserMedia.bind(md);
    md.getUserMedia = async (x) => (x?.video ? c.captureStream(10) : gum(x));
  }, pics as any);
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/api/speech') { said.push(JSON.parse(r.postData() ?? '{}').text); return r.respond({ status: 200, contentType: 'audio/wav', body: wav }); }
    if (u.pathname.endsWith('/log')) logs.push((r.postData() ?? '').slice(0, 200));
    if (/^\/api\/.*\/(draw|log|home|next|wonder)\b/.test(u.pathname)) return r.respond({ status: 200, contentType: 'application/json', body: 'null' });
    return r.continue();
  });
  p.on('response', async (r) => {
    if (r.url().endsWith('/glance')) glances.push(await r.json().catch(() => null));
    if (r.url().endsWith('/look')) { const x = await r.json().catch(() => null); looks.push(x); console.log(`     look: ${x?.work?.state ?? x?.with} -> ${x?.do} ${x?.line?.caption ?? ''}`); }
    if (r.url().endsWith('/reply')) replies.push(await r.text().catch(() => ''));
  });
  const who = (w: string) => p.evaluate((w) => { (window as any).__who = w; }, w), until = async (f: () => boolean | Promise<boolean>, ms: number) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return (Date.now() - t) / 1000; await rest(100); } return 0; };
  const seen = async (t: string) => (await p.evaluate(() => document.querySelector('.caption')?.textContent ?? '')).includes(t);
  await p.goto(`${url}/#/lesson/${ID}`); await p.waitForSelector('.big', { timeout: 20000 }); await p.click('.big'); await rest(500);
  await p.click('[aria-label=Camera]'); await until(() => glances.length > 0, 12_000); await rest(2000); ok('quiet while they listen', !looks.length && glances.length > 0, [looks, glances]);
  await who('above1'); await until(() => glances.at(-1)?.doing === 'writing', 8000); await rest(2500); const n = said.length, step = () => p.evaluate(() => document.querySelector('.caption')?.textContent ?? ''), at = await step(); await rest(5000);
  ok('while they write, the teacher waits and says nothing', !looks.length && (await step()) === at, [at, await step()]); await p.screenshot({ path: `${out}/${phone ? 'phone' : 'desk'}-1-writing.png` });
  await who('above2');
  let note = ''; const took = await until(async () => { note ||= await p.evaluate(() => [...document.querySelectorAll('.camera-note')].map((x) => x.textContent).join(' ').match(/closer look|dhyaan se/)?.[0] ?? ''); return looks.length > 0; }, 20_000), x = looks[0];
  if (note) await p.screenshot({ path: `${out}/${phone ? 'phone' : 'desk'}-2-reading.png` });
  ok(`they stop: it is read (${took.toFixed(1)} s later)`, x?.work?.state === 'wrong' && x.do === 'ask', x); ok('the screen says that the teacher is looking', !!note);
  const shown = x?.line ? await until(() => seen(x.line.caption.slice(0, 25)), 9000) : 0;
  ok('the question about the wrong step is heard and shown', !!shown, { line: x?.line?.caption, spoken: said.includes(x?.line?.say), last: said.slice(-3), caption: await step(), logs }); await p.screenshot({ path: `${out}/${phone ? 'phone' : 'desk'}-3-asks.png` });
  await p.keyboard.press('t'); const typed = await p.$('input.typing');
  if (typed) { await typed.type('Yeh galat kyun hai? Mera page dekho'); await p.keyboard.press('Enter'); await until(() => replies.length > 0, 20_000); const lines = (replies[0] ?? '').split('\n').filter((t) => t.includes('"part":"line"')).map((t) => JSON.parse(t).line.caption).join(' '); console.log('     reply:', lines); ok('an answer knows what is on the page', /7|seven|saat|plus|minus|sign/i.test(lines), lines); }
  else ok('typing opens', false);
  const k = looks.length; await rest(12_000); ok('the same page is not remarked on again, except once when they seem stuck', looks.slice(k).filter((y) => y.do !== 'nothing').length <= 1 && !looks.slice(k).some((y) => y.line && y.line.caption === x.line.caption), looks.slice(k));
  await who('right1'); await rest(500);
  ok('no errors', !errors.length, errors); console.log(`     ${glances.length} glances, ${looks.length} closer looks`);
} finally { await browser.close(); fs.rmSync(saved, { force: true }); }
console.log(bad ? `\n${bad} failed` : '\nall good'); process.exit(bad ? 1 : 0);
