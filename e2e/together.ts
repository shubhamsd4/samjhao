/** Speaking and the camera in one real lesson: recorded speech goes into Chrome's microphone and pictures into its camera. Nothing is faked after that. With `cut`, the server needs `OUTAGE=<file> node --import ./e2e/outage.mjs`: while that file exists it has no internet. `npx tsx e2e/together.ts <url> <watch|phone|cut> <seconds>` */
const PLAN = (l: { steps: { slide: { lines: { caption: string }[] } }[] }) => new Set(l.steps.flatMap((x) => x.slide.lines.map((y) => y.caption)));
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const [url = 'http://localhost:3271', kind = 'watch', long = '60'] = process.argv.slice(2), root = path.join(import.meta.dirname, '..'), out = path.join(root, 'evals/out/together'), ID = `together-${kind}-${process.pid}`, saved = path.join(root, '.data/lessons', `${ID}.json`);
fs.mkdirSync(out, { recursive: true });
const l = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8'));
Object.assign(l, { id: ID, kind: 'topic', intro: [], steps: l.steps.map((s: any) => ({ ...s, state: 'full', slide: { ...s.slide, kind: 'made', cite: undefined, visual: { type: 'points', items: ['Light slows down in glass', 'So the ray bends'] } } })) });
fs.writeFileSync(saved, JSON.stringify(l));
const film = path.join(out, `${kind}-${process.pid}.mjpeg`), pics = kind === 'phone' ? ['phone1', 'phone2'] : ['watch1', 'watch2'];
fs.writeFileSync(film, Buffer.concat(Array.from({ length: 60 }, (_, i) => fs.readFileSync(path.join(root, 'evals/fixtures/looks', pics[i % 30 < 15 ? 0 : 1] + '.jpg')))));
const SAY: [at: number, file: number, want: RegExp][] = kind === 'phone' ? [[32, 1, /sama?jh/i]] : kind === 'cut' ? [[26, 3, /number/i]] : [[9, 1, /sama?jh/i], [42, 2, /ruk/i]];
const CUT = [18, 33], flag = process.env.OUTAGE ?? '';
const clip = (n: number) => { const b = fs.readFileSync(path.join(root, `evals/fixtures/speech/${n}.wav`)); return b.subarray(b.indexOf('data') + 8); };
const sound = Buffer.alloc(32000 * (Number(long) + 30)); for (let i = 0; i < sound.length - 1; i += 2) sound.writeInt16LE((Math.random() - 0.5) * 80, i); for (const [at, n] of SAY) clip(n).copy(sound, at * 32000);
const head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + sound.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(16000, 24); head.writeUInt32LE(32000, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(sound.length, 40);
const wav = path.join(out, `${kind}-${process.pid}.wav`); fs.writeFileSync(wav, Buffer.concat([head, sound]));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', /* Without this Chrome may not read the sound file, and the microphone is silent. */ '--disable-features=AudioServiceSandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${film}`, `--use-file-for-fake-audio-capture=${wav}`] });
let bad = 0; const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', kind, what, yes ? '' : JSON.stringify(more)); };
try {
  const p = await browser.newPage(); await p.setViewport({ width: 1440, height: 900 });
  let t0 = Date.now(); const s = () => (Date.now() - t0) / 1000, finals: [number, string][] = [], called: [number, string][] = [], errors: string[] = [], caps: [number, string][] = [];
  p.on('pageerror', (e: any) => errors.push(e.message));
  p.on('response', async (r) => { if (r.url().endsWith('/look')) { const x: any = await r.json().catch(() => null); console.log(s().toFixed(1), 'look:', x?.with, x?.do, x?.line?.caption ?? ''); if (x?.line) called.push([s(), x.line.caption]); } });
  if (process.env.ALL) { p.on('request', (r) => { if (/\/api\//.test(r.url())) console.log(s().toFixed(1), '    asks', r.url().split('/api/')[1].slice(0, 60)); }); p.on('requestfinished', (r) => { if (/\/api\//.test(r.url())) console.log(s().toFixed(1), '    got ', r.url().split('/api/')[1].slice(0, 60), r.response()?.status()); }); }
  const c = await p.createCDPSession(); await c.send('Network.enable'); c.on('Network.webSocketFrameReceived', (e: any) => { let m: any; try { m = JSON.parse(e.response.payloadData); } catch { return; } if (m.event === 'transcript.final' && m.text) { finals.push([s(), m.text]); console.log(s().toFixed(1), 'heard:', m.text); } if (process.env.ALL && !['transcript.final', 'link'].includes(m.event)) console.log(s().toFixed(1), '   ', m.event, m.text ?? ''); if (m.event === 'link') console.log(s().toFixed(1), 'link slow:', m.slow); });
  await p.goto(`${url}/#/lesson/${ID}`); await p.waitForSelector('.big', { timeout: 15000 }); await p.click('.big'); t0 = Date.now();
  await p.waitForSelector('.live [aria-label=Camera]'); let cam = false;
  let was = '', hints: [number, string][] = [], hint = ''; while (s() < Number(long)) { if (kind === 'cut') { const off = s() > CUT[0] && s() < CUT[1]; if (off !== fs.existsSync(flag)) { console.log(s().toFixed(1), off ? 'INTERNET CUT' : 'INTERNET BACK'); if (off) fs.writeFileSync(flag, ''); else fs.unlinkSync(flag); } }
    const h = await p.$eval('.hint', (e) => (e as HTMLElement).innerText).catch(() => ''); if (h !== hint) { hint = h; hints.push([s(), h]); if (/net/i.test(h)) { console.log(s().toFixed(1), '  screen:', h); if (kind === 'cut') await p.screenshot({ path: `${out}/cut-says.png` as `${string}.png` }); } }
    if (!cam && await p.$('.live .made-slide')) { cam = true; await p.click('[aria-label=Camera]'); console.log(s().toFixed(1), '  first slide, camera on'); }
    const now = await p.evaluate(() => ['.caption', '.opening'].map((x) => document.querySelector<HTMLElement>(x)?.innerText).find(Boolean) ?? '').catch(() => ''); if (now && now !== was) { was = now; caps.push([s(), now]); console.log(s().toFixed(1), '  says:', now.slice(0, 110)); } await new Promise((r) => setTimeout(r, 200)); }
  await p.screenshot({ path: `${out}/${kind}.png` as `${string}.png` });
  for (const [at, , want] of SAY) { const h = finals.find((x) => want.test(x[1]) && x[0] > at); ok(`heard what was said at ${at} s`, !!h, finals); if (h) ok(`the teacher reacts to it within 12 s`, caps.some((x) => x[0] > h[0] - 1 && x[0] < h[0] + 12), caps.at(-1)); }
  // Someone who did not understand gets an answer, not simply the next line of the lesson.
  if (kind === 'phone') { const h = finals.find((x) => /sama?jh/i.test(x[1])), next = h && caps.filter((x) => x[0] >= h[0] && !/sama?jh.*nahi aaya/i.test(x[1])); ok('explains it another way to someone who did not understand', !!next?.length && !PLAN(l).has(next[0][1]), next?.slice(0, 2)); }
  if (kind === 'phone') ok('the teacher calls them back from the phone', called.some(([at, line]) => caps.some((x) => line.startsWith(x[1]) && x[0] >= at - 1)), called);
  if (kind === 'cut') { ok('says that there is no internet', hints.some((x) => /internet nahi/i.test(x[1]) && x[0] > CUT[0] && x[0] < CUT[1]), hints); ok('goes on by itself after it', caps.some((x) => x[0] > CUT[1])); ok('takes the message away', !/internet nahi/i.test(hint), hint); }
  ok('no errors in the page', !errors.length, errors);
} finally { fs.unlinkSync(saved); await browser.close(); fs.unlinkSync(film); fs.unlinkSync(wav); }
process.exit(bad ? 1 : 0);
