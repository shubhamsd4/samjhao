/** The camera in real Chrome, with a cartoon learner as the fake camera. Voice and listening are faked; the looks are real and cost about a cent. `npx tsx e2e/eyes.ts <url> <out folder>` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { ready } from '../shared/ready.ts';
const [url = 'http://localhost:3253', out = 'evals/out/eyes'] = process.argv.slice(2);
const root = path.join(import.meta.dirname, '..'), ID = 'camera-e2e', saved = path.join(root, '.data/lessons', `${ID}.json`), pic = (n: string) => fs.readFileSync(path.join(root, 'evals/fixtures/looks', n + '.jpg'));
fs.mkdirSync(out, { recursive: true });
const l = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8'));
Object.assign(l, { id: ID, kind: 'topic', intro: [], steps: l.steps.map((s: any) => ({ ...s, state: 'full', slide: { ...s.slide, kind: 'made', cite: undefined, visual: { type: 'points', items: ['Light slows down in glass', 'So the ray bends'] } } })) });
fs.writeFileSync(saved, JSON.stringify(l));
const film = path.join(out, 'hand.mjpeg');
fs.writeFileSync(film, Buffer.concat(Array.from({ length: 60 }, (_, i) => pic(i % 30 < 15 ? 'hand1' : 'hand2'))));
const wav = (() => { const n = 8000 * 2, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${path.resolve(film)}`] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
try {
  for (const [name, w, h] of [['desktop', 1440, 900], ['phone', 390, 844], ['small', 360, 640]] as [string, number, number][]) {
    console.log(`\n${name}`);
    const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = [], looks: number[] = [];
    let said: string[] = [], line = '';
    await p.setViewport({ width: w, height: h });
    p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
    await p.evaluateOnNewDocument(() => {
      (globalThis as any).__name = (f: unknown) => f;
     
      const Real = window.WebSocket;
      (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const w: any = { readyState: 1, send() {}, close() { w.readyState = 3; } }; setTimeout(() => w.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return w; } });
      const md = navigator.mediaDevices, gum = md.getUserMedia.bind(md); (window as any).__cams = [];
      md.getUserMedia = async (c) => { if (c?.video && (window as any).__deny) throw new DOMException('no', (window as any).__deny); const s = await gum(c); if (c?.video) (window as any).__cams.push(s); return s; };
    });
    await p.setRequestInterception(true);
    p.on('request', (r) => {
      const u = new URL(r.url());
      if (u.pathname === '/api/speech') { said.push(JSON.parse(r.postData() ?? '{}').text); return r.respond({ status: 200, contentType: 'audio/wav', body: wav }); }
      if (u.pathname.endsWith('/glance')) { looks.push(r.postData()?.length ?? 0); if (name !== 'desktop') return r.respond({ status: 200, contentType: 'application/json', body: '{"doing":"lesson","seems":"fine","shows":"nothing","readable":false,"hand":false,"good":false,"unsure":false}' }); return r.continue(); }
      if (/^\/api\/.*\/(draw|log|home)\b/.test(u.pathname)) return r.respond({ status: 200, contentType: 'application/json', body: 'null' });
      return r.continue();
    });
    p.on('response', async (r) => { if (r.url().endsWith('/look') && name === 'desktop') { const x = await r.json().catch(() => null); console.log('     look:', JSON.stringify(x)); line ||= x?.line?.caption ?? ''; } });
    // A hand that is plainly up is answered with words that are always there, without a closer look.
    const hand = ready('hand', l.lang).caption;
    const shot = (n: string) => p.screenshot({ path: `${out}/${name}-${n}.png` as `${string}.png` });
    const live = () => p.evaluate(() => (window as any).__cams.flatMap((s: MediaStream) => s.getTracks()).filter((t: MediaStreamTrack) => t.readyState === 'live').length);
    const box = (s: string) => p.$eval(s, (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
    const apart = (a: number[], b: number[]) => a[2] <= b[0] + 1 || b[2] <= a[0] + 1 || a[3] <= b[1] + 1 || b[3] <= a[1] + 1;
    await p.goto(`${url}/#/lesson/${ID}`); await p.waitForSelector('.big', { timeout: 15000 }).catch(async (e) => { await shot('0-stuck'); console.log(errors, await p.evaluate(() => document.body.innerText.slice(0, 300))); throw e; }); await p.click('.big'); await p.waitForSelector('.live .made-slide'); await rest(600);
    ok('off at first, no camera opened', !(await p.$('.self')) && (await p.evaluate(() => (window as any).__cams.length)) === 0); await shot('1-off');
    await p.click('[aria-label=Camera]'); await p.waitForSelector('.self'); await rest(700);
    ok('on: the small picture shows', (await live()) === 1 && (await p.$eval('.self', (v) => (v as HTMLVideoElement).videoWidth > 0)));
    const me = await box('.self');
    ok('it covers nothing', (await Promise.all(['.live > main', '.controls', '.caption', '.hint'].map(async (s) => { const b = await box(s); if (s === '.caption' || s === '.hint') b[2] = await p.$eval(s, (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right || e.getBoundingClientRect().left; }); return apart(me, b); }))).every(Boolean), me);
    ok('it is on the screen, with no sideways scrolling', me[0] >= 0 && me[2] <= w && me[3] <= h && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)));
    const tops = await p.$$eval('.controls button', (b) => b.map((x) => Math.round(x.getBoundingClientRect().top))); ok('the buttons stay in one row', new Set(tops).size === 1, tops);
    await shot('2-on');
    if (name === 'desktop') {
      for (let i = 0; i < 100 && !line; i++) { if ((await p.$eval('.caption', (e) => (e as HTMLElement).innerText.trim()).catch(() => '')) === hand) line = hand; await rest(200); }
      let on = line === hand; for (let i = 0; i < 60 && line && !on; i++) { on = (await p.$eval('.caption', (e) => (e as HTMLElement).innerText).catch(() => '')) === line; await rest(200); }
      ok('a real glance makes the teacher speak', on, { line, said }); await shot('3-speaks'); console.log('     picture sizes', looks);
    } else { await rest(7000); ok('it looks', looks.length > 0); }
    await p.click('[aria-label=Camera]'); await rest(300); const n = looks.length;
    ok('off: the camera itself stops', (await live()) === 0 && !(await p.$('.self'))); await rest(7000); ok('no more pictures are sent', looks.length === n);
    await p.evaluate(() => { (window as any).__deny = 'NotAllowedError'; }); await p.click('[aria-label=Camera]'); await rest(300);
    ok('blocked: it says so, and the button is off', (await p.$eval('.camera-note', (e) => e.textContent))!.includes('blocked') && (await p.$eval('[aria-label=Camera]', (e) => e.ariaPressed)) === 'false'); await shot('4-blocked');
    await p.evaluate(() => { (window as any).__deny = ''; }); await p.click('[aria-label=Camera]'); await p.waitForSelector('.self');
    await p.goto(`${url}/#/`); await rest(500); ok('leaving the lesson stops the camera', (await live()) === 0);
    ok('no errors in the page', !errors.length, errors); await p.close();
  }
} finally { fs.unlinkSync(saved); await browser.close(); }
console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); process.exit(bad ? 1 : 0);
