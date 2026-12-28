/** A learner drifts off, again and again, and then comes back: does the teacher try something else each time? Real Chrome, real looks, and the idea really told another way. The learner is a cartoon, voice and listening are faked, and the clock is moved on between the tries. Costs about 5 cents. `npx tsx e2e/attention.ts <url>` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const url = process.argv[2] ?? 'http://localhost:3250', root = path.join(import.meta.dirname, '..'), ID = 'attention-e2e', saved = path.join(root, '.data/lessons', `${ID}.json`), out = path.join(root, 'evals/out/attention');
fs.mkdirSync(out, { recursive: true });
const pics = Object.fromEntries(['watch1', 'watch2', 'phone1', 'phone2'].map((n) => [n, 'data:image/jpeg;base64,' + fs.readFileSync(path.join(root, 'evals/fixtures/looks', n + '.jpg')).toString('base64')]));
const l = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8'));
Object.assign(l, { id: ID, kind: 'topic', intro: [], steps: l.steps.map((s: any) => ({ ...s, state: 'full', slide: { ...s.slide, kind: 'made', cite: undefined, visual: { type: 'points', items: ['Light slows down in glass', 'So the ray bends'] } } })) });
// Long enough that the whole test stays on the first idea.
l.steps[0].slide.lines = Array.from({ length: 40 }, (_, i) => ({ ...l.steps[0].slide.lines[i % l.steps[0].slide.lines.length], say: `${l.steps[0].slide.lines[i % l.steps[0].slide.lines.length].say} ${i}` }));
fs.writeFileSync(saved, JSON.stringify(l));
const wav = (() => { const n = 8000 * 2, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0, glances = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
try {
  const p = await browser.newPage(), errors: string[] = [], said: string[] = [], looks: any[] = [];
  await p.setViewport({ width: 1440, height: 900 });
  p.on('pageerror', (e: any) => errors.push(e.message));
  await p.evaluateOnNewDocument((pics) => {
    (globalThis as any).__name = (f: unknown) => f;
      const Real = window.WebSocket;
      (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const w: any = { readyState: 1, send() {}, close() { w.readyState = 3; } }; setTimeout(() => w.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return w; } });
    const now = Date.now.bind(Date); (window as any).__on = 0; Date.now = () => now() + (window as any).__on;
    const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 512; c.height = 384; (window as any).__who = 'watch';
    const all = Object.fromEntries(Object.entries(pics).map(([k, v]) => { const i = new Image(); i.src = v as string; return [k, i]; }));
    setInterval(() => { const i = all[(window as any).__who + (Math.floor(now() / 1500) % 2 + 1)]; if (i.complete) g.drawImage(i, 0, 0); }, 100);
    const md = navigator.mediaDevices, gum = md.getUserMedia.bind(md);
    md.getUserMedia = async (x) => (x?.video ? c.captureStream(10) : gum(x));
  }, pics as any);
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: wav });
    if (/^\/api\/.*\/(draw|log|home|next|wonder)\b/.test(u.pathname)) return r.respond({ status: 200, contentType: 'application/json', body: 'null' });
    return r.continue();
  });
  p.on('response', async (r) => { if (r.url().endsWith('/glance')) glances++; if (r.url().endsWith('/look')) { const x = await r.json().catch(() => null); looks.push(x); console.log(`     look: ${x?.with} ${x?.seems} -> ${x?.do} ${x?.line?.caption ?? ''}`); } if (r.url().endsWith('/reply')) said.push(...(await r.text().catch(() => '')).split('\n').filter((t) => t.includes('"line"')).map((t) => JSON.parse(t).line?.caption).filter(Boolean)); });
  const who = (w: string) => p.evaluate((w) => { (window as any).__who = w; }, w), on = (ms: number) => p.evaluate((ms) => { (window as any).__on += ms; }, ms);
  const next = async (what: string, want: string[], ms = 26_000) => { const from = looks.length, t = Date.now(); let x: any; while (!(x = looks.slice(from).find((y) => y && y.do !== 'nothing')) && Date.now() - t < ms) await rest(200); ok(`${what} (after ${((Date.now() - t) / 1000).toFixed(1)} s)`, !!x && want.includes(x.do), x ?? 'nothing happened'); return x; };
  const heard = async (t: string) => { const at = Date.now(); while (Date.now() - at < 12_000) { if ((await p.evaluate(() => document.body.innerText)).includes(t.slice(0, 40))) return true; await rest(150); } return false; };
  await p.goto(`${url}/#/lesson/${ID}`); await p.waitForSelector('.big', { timeout: 15000 }); await p.click('.big'); await rest(800);
  await p.click('[aria-label=Camera]'); await rest(9000);
  ok('quiet while they follow', glances > 0 && looks.every((x) => x.do === 'nothing'), looks);
  await who('phone');
  // The first call is kept ready, so no closer look comes before it. It is known by not being a line of the lesson.
  const lesson = l.steps[0].slide.lines.map((x: any) => x.caption), called = Date.now(); let first = '';
  while (!first && Date.now() - called < 20_000) { const c = await p.$eval('.caption', (e) => e.textContent!.trim()).catch(() => ''); if (c && !lesson.some((x: string) => x.includes(c) || c.includes(x))) first = c; await rest(50); }
  ok(`drifting: a light question, at once (after ${((Date.now() - called) / 1000).toFixed(1)} s, ${looks.filter((x) => x?.do !== 'nothing').length} looks): ${first}`, first.includes('?'), first || 'nothing happened'); await p.screenshot({ path: `${out}/1.png` });
  await rest(9000); await on(95_000);
  const b = await next('again: something from daily life', ['change']);
  if (b) { const t = Date.now(); while (!said.length && Date.now() - t < 20_000) await rest(100); ok(`  the idea is told again (first line ${((Date.now() - t) / 1000).toFixed(1)} s after the decision)`, said.length > 1 || (await rest(6000), said.length > 1), said); ok('  it is heard and shown', !!said[1] && await heard(said[1])); console.log('     ' + said.join(' ')); await p.screenshot({ path: `${out}/2.png` }); }
  await rest(8000); await on(95_000);
  const c = await next('a third time: a break or a quiz', ['ask'], 35_000); if (c) ok('  it offers both', /break/i.test(c.line.caption) && /quiz|question|sawa+l/i.test(c.line.caption), c.line.caption);
  await rest(9000); await on(95_000);
  await next('still away: it waits', ['wait'], 35_000); await rest(4000); await p.screenshot({ path: `${out}/3.png` });
  await who('watch');
  await next('back: it picks up again', ['go'], 35_000);
  ok('no errors', !errors.length, errors);
} finally { await browser.close(); fs.rmSync(saved, { force: true }); }
console.log(bad ? `\n${bad} failed` : '\nall good'); process.exit(bad ? 1 : 0);
