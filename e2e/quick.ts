/** How long from what the learner does in front of the camera until the teacher is heard? Real Chrome, real glances, looks and voice; the pictures are of invented people (evals/draw-people.ts) and listening is faked. About 5 cents. `npx tsx e2e/quick.ts <url>` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const url = process.argv[2] ?? 'http://localhost:3298', only = process.argv[3], root = path.join(import.meta.dirname, '..'), dir = path.join(import.meta.dirname, '../evals/fixtures/people');
const CASES: [name: string, picture: string, before: string][] = [['hand', 'hand-open', 'calm-look'], ['finger', 'hand-finger', 'calm-dim'], ['phone', 'phone-face', 'calm-dim'], ['page', 'page-eq', 'calm-dim'], ['gone', 'away-chair', 'calm-look'], ['thumb', 'thumb-up', 'calm-look']];
const l = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8')), port = new URL(url).port;
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms)); let bad = 0;
const one = async ([name, picture, before]: (typeof CASES)[0]) => {
  const ID = `quick-${port}-${name}`, saved = path.join(root, '.data/lessons', `${ID}.json`), x = structuredClone(l);
  Object.assign(x, { id: ID, kind: 'topic', title: 'Solving equations', topic: 'linear equations', intro: [], sources: [], steps: x.steps.map((s: any) => ({ ...s, idea: 'Moving a term across the equals sign', about: 'Whatever is done to one side is done to the other.', state: 'full', slide: { ...s.slide, title: 'Both sides stay equal', kind: 'made', cite: undefined, visual: { type: 'points', items: ['Do the same to both sides'] } } })) });
  x.steps[0].slide.lines = Array.from({ length: 30 }, (_, i) => { const t = `Equation ek taraazu jaisa hota hai, isliye dono sides par hamesha same kaam karna padta hai, step ${i + 1}.`; return { say: t, caption: t, focus: [] }; });
  fs.writeFileSync(saved, JSON.stringify(x));
  // A browser each: in one browser only the page in front runs at full speed.
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  try {
    const p = await browser.newPage(); await p.setViewport({ width: 1440, height: 900 }); const looks: any[] = [];
    p.on('response', async (r) => { if (r.url().endsWith('/look')) looks.push(await r.json().catch(() => null)); });
    await p.evaluateOnNewDocument((pics) => {
      (globalThis as any).__name = (f: unknown) => f; const w = window as any; w.__log = [];
      const Real = window.WebSocket; w.WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const s: any = { readyState: 1, send() {}, close() { s.readyState = 3; } }; setTimeout(() => s.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return s; } });
      const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function (this: any) { if (!this.__on) { this.__on = 1; for (const e of ['playing', 'pause', 'ended']) this.addEventListener(e, () => w.__log.push({ e, at: Date.now(), d: this.duration, caption: document.querySelector('.caption')?.textContent ?? '' })); } return play.call(this); };
      const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 1024; c.height = 768; w.__who = 0; const all = pics.map((s: string) => { const i = new Image(); i.src = s; return i; });
      setInterval(() => { const i = all[w.__who]; if (i.complete) g.drawImage(i, 0, 0, 1024, 768); }, 80);
      const md = navigator.mediaDevices, gum = md.getUserMedia.bind(md); md.getUserMedia = async (q) => (q?.video ? c.captureStream(12) : gum(q));
    }, [before, picture].map((n) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, n + '.jpg')).toString('base64')) as any);
    await p.setRequestInterception(true);
    p.on('request', (r) => (/^\/api\/.*\/(draw|log|home|next|wonder)\b/.test(new URL(r.url()).pathname) ? r.respond({ status: 200, contentType: 'application/json', body: 'null' }) : r.continue()));
    await p.goto(`${url}/#/lesson/${ID}`); await p.waitForSelector('.big', { timeout: 20_000 }); await p.click('.big'); await rest(600); await p.click('[aria-label=Camera]');
    await rest(9000 + Math.random() * 3000);
    const quiet = !looks.some((y) => y?.line), at = await p.evaluate(() => { (window as any).__who = 1; return Date.now(); });
    let hit: any, log: any[] = [];
    while (Date.now() - at < 26_000 && !hit) { await rest(150); log = await p.evaluate(() => (window as any).__log); hit = log.find((y) => y.at > at && y.e === 'playing' && y.caption && !y.caption.startsWith('Equation ek')); }
    if (!hit) { bad++; console.log(`FAIL ${name}: nothing was said in 26 s; looks: ${JSON.stringify(looks).slice(0, 400)}`); return; }
    const cut = log.filter((y) => y.at < hit.at && (y.e === 'pause' || y.e === 'ended')).at(-1), silent = cut ? hit.at - cut.at : 0;
    let back = 0; await p.evaluate(() => { (window as any).__who = 0; }); const from = Date.now();
    while (!back && Date.now() - from < 25_000) { await rest(200); log = await p.evaluate(() => (window as any).__log); if (log.some((y) => y.at > hit.at + 300 && y.e === 'playing' && y.caption.startsWith('Equation ek'))) back = Date.now() - hit.at; }
    if (!quiet || !back) bad++;
    console.log(`${quiet && back ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} heard after ${((hit.at - at) / 1000).toFixed(1)} s, silence before it ${(silent / 1000).toFixed(1)} s, lesson goes on after ${back ? (back / 1000).toFixed(1) + ' s' : 'never'}${quiet ? '' : ', spoke before anything happened'} | ${hit.caption.slice(0, 110)}`);
  } catch (e) { bad++; console.log('FAIL', name, (e as Error).message); } finally { await browser.close().catch(() => {}); fs.rmSync(saved, { force: true }); }
};
const todo = CASES.filter((c) => !only || c[0] === only);
await Promise.all([0, 1, 2].map(async () => { for (let c; (c = todo.shift());) await one(c); }));
process.exit(bad ? 1 : 0);
