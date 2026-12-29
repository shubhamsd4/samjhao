/**
 * Records a voice note with a pretend microphone, sends it, opens the lesson's link as someone else and changes the language.
 * `npx tsx e2e/note.ts <url> <out folder>` fakes the lesson and is free. Add `real` for a whole recording and two real lessons (paid).
 * Run evals/note.ts first: it makes the recording that is played into the microphone.
 */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer, { type Page } from 'puppeteer-core';
import { wav } from '../server/sarvam.ts';
const [url = 'http://localhost:3254', out = 'evals/out/note', mode = ''] = process.argv.slice(2), real = mode === 'real';
fs.mkdirSync(out, { recursive: true });
const sound = path.join(import.meta.dirname, '../evals/out/note/recording.wav'), heard = fs.existsSync(sound);
if (real && !heard) throw new Error('Run evals/note.ts first.');
const base = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../evals/fixtures/light.json'), 'utf8'));
const cite = { sourceId: 's1', name: 'Nani', blocks: [], start: 0, end: 20 };
const fake = (id: string, lang: string) => ({ ...structuredClone(base), id, lang, title: 'Nani’s lemon pickle', kind: 'voice', intro: [], sources: [{ id: 's1', kind: 'voice', name: 'Nani', pages: [], moments: [{ id: 'm1', start: 0, end: 298, text: 'x' }] }],
  steps: base.steps.slice(0, 3).map((s: any) => ({ ...s, where: '0:12', state: 'full', slide: { ...s.slide, kind: 'made', cite, visual: { type: 'points', items: ['25 lemons', 'Eight pieces each'] } } })) });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--disable-features=AudioServiceSandbox', // or Chrome can't read the recording
   '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(heard ? [`--use-file-for-fake-audio-capture=${sound}`] : [])] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const text = (p: Page, s: string) => p.$eval(s, (e) => (e as HTMLElement).innerText).catch(() => '');
const quiet = wav(new Int16Array(16000)), hum = (n: number) => new Int16Array(n).map((_, i) => 6000 * Math.sin(i / 12));

async function tab(w: number, h: number, blocked = false) {
  const ctx = await browser.createBrowserContext(), p = await ctx.newPage(), errors: string[] = [], sent: { size: number; body: string }[] = [];
  await p.setViewport({ width: w, height: h });
  p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.evaluateOnNewDocument((no: boolean) => {
    (globalThis as any).__name = (f: unknown) => f;
   
    const kept: MediaStream[] = (window as any).__recorded = [], get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => {
      if (no) throw new DOMException('no', 'NotAllowedError');
      // Only the recorder hears the pretend person. In the lesson the microphone is silent.
      if (!document.querySelector('.recorder')) return new AudioContext().createMediaStreamDestination().stream;
      const s = await get(c); kept.push(s); return s;
    };
  }, blocked);
  if (!real) {
    await p.setRequestInterception(true);
    p.on('request', async (r) => {
      const u = new URL(r.url()), json = (x: unknown) => r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
      if (!u.pathname.startsWith('/api/')) return r.continue();
    if (u.pathname.endsWith('/cues')) return json({});
      if (u.pathname === '/api/net') return r.respond({ status: 200, contentType: 'text/event-stream', body: 'data: ok\n\n' });
      if (u.pathname === '/api/speech') return r.respond({ status: 200, contentType: 'audio/wav', body: quiet });
      if (u.pathname === '/api/lessons') {
        const body = (await r.fetchPostData().catch(() => '')) ?? '', again = body.includes('name="from"');
        sent.push({ size: Number(r.headers()['content-length'] ?? body.length), body: body.slice(0, 1500) });
        await rest(1200);
        const l = fake(again ? 'bbbbbb' : 'aaaaaa', body.match(/name="lang"\s+(\w+)/)?.[1] ?? 'hinglish');
        return r.respond({ status: 200, contentType: 'application/x-ndjson', body: [{ type: 'read', lesson: l }, { type: 'ready', lesson: l }].map((x) => JSON.stringify(x)).join('\n') + '\n' });
      }
      const id = u.pathname.match(/^\/api\/lessons\/(\w+)$/)?.[1];
      return json(id ? fake(id, id === 'bbbbbb' ? 'ta' : 'hinglish') : { ok: true });
    });
  }
  return { p, errors, sent };
}
const live = (p: Page) => p.evaluate(() => (window as any).__recorded.flatMap((s: MediaStream) => s.getTracks()).filter((t: MediaStreamTrack) => t.readyState === 'live').length);
/** Nothing runs off the side, and no text is cut short. */
const fits = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.origin span, .files span, .recorder p, .from')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth + (getComputedStyle(e).display === 'inline' ? 1e6 : 0); }));

for (const [name, w, h] of [['desktop', 1440, 900], ['phone', 390, 844]] as [string, number, number][]) {
  if (real && name === 'phone') continue;
  console.log(`\n${name}`);
  const shot = async (p: Page, n: string) => { await rest(400); await p.screenshot({ path: `${out}/${name}-${n}.png` as `${string}.png` }); };
  const { p, errors, sent } = await tab(w, h);
  await p.goto(url); await p.waitForSelector('.recorder button'); await shot(p, '1-start');
  await p.click('.recorder button'); await p.waitForSelector('.recorder.on'); await rest(3000); await shot(p, '2-recording');
  ok('the time runs', /0:0[2-5]/.test(await text(p, '.recorder')), await text(p, '.recorder')); ok('fits while recording', await fits(p)); ok('the microphone is on', (await live(p)) === 1);
  await rest(real ? 77_000 : 4000);
  await p.click('.recorder button'); await p.waitForSelector('.files');
  ok('the microphone is let go', (await live(p)) === 0, await live(p));
  ok('shows its length', /Voice note, \d:\d\d/.test(await text(p, '.files')), await text(p, '.files'));
  ok('asks whose voice it is, ready to type', await p.evaluate(() => (document.activeElement as HTMLInputElement)?.placeholder === 'Yeh kiski awaaz hai?')); await shot(p, '3-whose');
  ok('its length can be read', await fits(p));
  await p.keyboard.press('Enter'); ok('a name is needed', (await text(p, '.problem')).includes('kiski awaaz'));
  await p.keyboard.type(real ? 'Sunita aaji' : 'Nani'); await shot(p, '4-named');
  const t = Date.now(); await p.keyboard.press('Enter'); await p.waitForSelector('.prep'); await shot(p, '5-hearing');
  ok('says it is listening to the recording', /Recording suni/.test(await text(p, '.prep h1')), await text(p, '.prep h1'));
  await p.waitForSelector('.made-slide', { timeout: 60_000 }); console.log(`     ${((Date.now() - t) / 1000).toFixed(1)} seconds from sending to the first slide`);
  const origin = (await text(p, '.origin')).replace('\u2060', ''); ok('names the person and the length', real ? origin === 'Sunita aaji ka 1 minute ka voice note se bana' : origin === 'Nani ka 5 minute ka voice note se bana', origin);
  await rest(real ? 9000 : 0); await shot(p, '6-lesson'); ok('the lesson fits', await fits(p));
  await p.waitForFunction(() => location.hash.startsWith('#/lesson/'), { timeout: 60_000 });
  if (!real) ok('sends the name and the sound', /name="by"\s+Nani/.test(sent[0].body) && sent[0].body.includes('name="voice"'), sent[0]);
  const link = await p.evaluate(() => location.href); await p.close();

  // Someone else opens the link, in a browser that has never seen it.
  const o = await tab(w, h); await o.p.goto(link); await o.p.waitForSelector('.big'); await shot(o.p, '7-link');
  ok('the link says who taught it', (await text(o.p, 'main')).includes('se bana'), await text(o.p, 'main'));
  await o.p.select('select', 'ta'); await shot(o.p, '8-language'); ok('the link page fits', await fits(o.p));
  const t2 = Date.now(); await o.p.click('.big'); await o.p.waitForSelector('.made-slide', { timeout: 60_000 }); console.log(`     ${((Date.now() - t2) / 1000).toFixed(1)} seconds to the first slide in Tamil`);
  await rest(real ? 9000 : 0); await shot(o.p, '9-tamil');
  if (!real) ok('teaches the same recording in Tamil', /name="from"\s+aaaaaa/.test(o.sent[0].body) && /name="lang"\s+ta/.test(o.sent[0].body), o.sent[0]);
  else ok('teaches in Tamil', /[\u0B80-\u0BFF]/.test(await text(o.p, '.made-slide') + await text(o.p, '.caption')));
  ok('no errors in the page', !errors.length && !o.errors.length, [...errors, ...o.errors]); await o.p.close();
  if (real) continue;

  // Files that can't be used say why, and a good one can still be added.
  const f = await tab(w, h); await f.p.goto(url); await f.p.waitForSelector('.recorder');
  const put = async (n: string, bytes: Buffer) => { const at = path.resolve(out, n); fs.writeFileSync(at, bytes); await (await f.p.$('input[type=file]') as any).uploadFile(at); await rest(900); return text(f.p, '.problem'); };
  ok('too short', (await put('short.wav', wav(new Int16Array(3 * 16000)))).includes('too short')); await shot(f.p, '10-short');
  ok('not really sound', (await put('broken.mp3', Buffer.from('this is not sound'))).includes('can’t be read'), await text(f.p, '.problem'));
  ok('too long', (await put('long.wav', wav(new Int16Array(11 * 60 * 8000), 8000))).includes('too long'), await text(f.p, '.problem'));
  ok('silence', (await put('silent.wav', wav(new Int16Array(8 * 16000)))).includes('Nothing can be heard'), await text(f.p, '.problem'));
  const none = await put('good.wav', wav(hum(12 * 44100), 44100));
  ok('a good file at another rate', !none && (await text(f.p, '.files')).includes('0:12'), [none, await text(f.p, '.files')]);
  await f.p.click('.files button'); await rest(100); ok('it can be removed', !!(await f.p.$('.recorder')) && !(await f.p.$('.files'))); await f.p.close();
  const b = await tab(w, h, true); await b.p.goto(url); await b.p.waitForSelector('.recorder'); await b.p.click('.recorder button'); await rest(200);
  ok('a blocked microphone says what to do', (await text(b.p, '.problem')).includes('blocked')); await shot(b.p, '11-blocked');
  await b.p.close();
}
console.log(bad ? `\n${bad} FAILED` : '\nAll passed'); await browser.close(); process.exit(bad ? 1 : 0);
