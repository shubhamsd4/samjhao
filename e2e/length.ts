/** Real AI, real Chrome: a lesson as short as they asked for, one made longer after its end, and one cut short in the middle. About 60 cents. `npx tsx e2e/length.ts <url> <out folder> [short|cut|early]` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url, out, only] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
let bad = 0; const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function lesson(name: string, topic: string, early: string, play: (x: Awaited<ReturnType<typeof open>>) => Promise<void>) { if (only && only !== name) return; const x = await open(name, topic, early); try { await x.begin(); await play(x); } catch (e) { bad++; console.log(name, 'FAIL', (e as Error).message); await x.shot('stuck'); } await x.close(); }
async function open(name: string, topic: string, /** Said while the lesson is still being planned. */ early: string) {
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const p = await browser.newPage(), errors: string[] = [], t0 = Date.now(); await p.setViewport({ width: 1440, height: 900 }); p.on('pageerror', (e: any) => errors.push(e.message));
  // The room is silent: typing takes the place of the voice.
  await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; const R = window.WebSocket; (window as any).WebSocket = new Proxy(R, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const s: any = { readyState: 1, send() {}, close() { s.readyState = 3; } }; setTimeout(() => s.onmessage?.({ data: '{"event":"session.begin"}' }), 60); return s; } }); });
  const at = () => `${name} ${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}`, ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(at(), yes ? 'ok  ' : 'FAIL', what, more); };
  let last = '', on = true; void (async () => { while (on) { const c = await p.$eval('.caption', (e) => (e as HTMLElement).innerText).catch(() => ''); if (c && c !== last) { last = c; console.log(at(), '   ', c); } await rest(150); } })();
  const say = async (t: string) => { await p.keyboard.press(t[0] as any); await p.waitForSelector('.typing'); await p.type('.typing', t.slice(1)); await p.keyboard.press('Enter'); console.log(at(), 'STUDENT:', t); };
  const saved = async () => (await fetch(`${url}/api/lessons/${(await p.evaluate(() => location.hash)).split('/').pop()}`)).json() as Promise<any>;
  const ideas = async () => ((await saved()).steps ?? []).filter((s: any) => s.state !== 'dropped').map((s: any) => s.idea) as string[];
  const until = async (what: string, f: () => Promise<unknown>, ms: number) => { const end = Date.now() + ms; while (!(await f())) { if (Date.now() > end) throw new Error(`never got to: ${what}`); await rest(250); } };
  /** Answers whatever is asked until the lesson ends. */
  const through = async (ms = 240_000) => { let done = '', turns = 0; await until('the end', async () => {
    if (await p.$('div.end')) return true; const mode = await p.$eval('.live', (e) => e.className).catch(() => ''), h = await p.$eval('h1', (e) => (e as HTMLElement).innerText).catch(() => ''), key = mode + h;
    if (key !== done && await p.$('.quiz-slide button')) { await rest(1500); const st = (await saved()).steps.find((s: any) => s.quiz?.options && [...h].length && h.includes(s.quiz.question?.slice(0, 12) ?? '~')); await p.evaluate((o) => { const b = [...document.querySelectorAll<HTMLElement>('.quiz-slide button')]; (b.find((x) => o && x.innerText.includes(o)) ?? b[0]).click(); }, st?.quiz.options[st.quiz.answer]); done = key; }
    else if (key !== done && await p.$('.turn')) { await rest(1500); const now = (await saved()).steps.filter((s: any) => s.state === 'full').at(-1); await say(turns++ % 2 ? 'aage badho' : now.slide.lines.slice(0, 5).map((x: any) => x.caption).join(' ').slice(0, 380)); done = key; }
    return false; }, ms); };
  const begin = async () => {
    await p.goto(url); await p.evaluate(() => localStorage.setItem('samjhao:lang', 'hinglish')); await p.reload(); await p.waitForSelector('.row input[type=text]'); await p.type('.row input[type=text]', topic); await p.click('form .go');
    if (early) { await until('the first idea', async () => (await ideas()).length > 0, 60_000); await say(early); }
    await until('the first slide', async () => (await p.$('.live:not(.opening-up) h1')), 90_000); await rest(4000);
  };
  return { begin, p, at, ok, say, ideas, until, through, errors, shot: (n: string) => p.screenshot({ path: `${out}/${name}-${n}.png` }), close: async () => { on = false; ok('nothing broke', !errors.length, errors); await browser.close(); } };
}
await Promise.all([
  lesson('short', 'aasman neela kyun hota hai, ek minute mein', '', async (x) => {
    const a = await x.ideas(); x.ok('one minute is one idea', a.length === 1, a); await x.shot('slide');
    await x.through(); x.ok('it comes to its end', true); await rest(1500); await x.shot('end');
    await x.say('Ab do cheezein aur padhao: sunset laal kyun hota hai, aur indradhanush kaise banta hai'); await x.until('new ideas', async () => (await x.ideas()).length > 1, 45_000); x.ok('asked for more after the end, it goes on', true, await x.ideas());
    await x.until('a new slide', async () => !(await x.p.$('div.end')) && (await x.p.$('.live:not(.opening-up) h1')), 60_000); await rest(5000); await x.shot('more'); x.ok('and teaches it', !(await x.p.$('div.end')));
  }),
  lesson('cut', 'Resonance', '', async (x) => {
    const a = await x.ideas(); x.ok('a topic gets a few ideas', a.length >= 2, a); await x.shot('slide');
    await x.say('Poora lesson bahut lamba hai, bas ek formula aur ek example do, baaki sab chhod do'); await x.until('a new plan', async () => JSON.stringify(await x.ideas()) !== JSON.stringify(a), 45_000);
    const b = await x.ideas(); x.ok('the rest is planned anew and is no longer', b.length <= 3, b); await rest(3000); await x.shot('changed');
    await x.through(300_000); x.ok('it comes to its end', true, await x.ideas()); await rest(1500); await x.shot('end');
  }),
  lesson('early', 'French Revolution', 'Poora lesson chhota rakhna, sirf do main baatein', async (x) => {
    await x.until('a short plan', async () => (await x.ideas()).length <= 3, 40_000); await rest(3000); await x.shot('slide'); const a = await x.ideas(); x.ok('said while it was being planned, it still counts', a.length <= 3, a);
  }),
]);
console.log(bad ? `${bad} failed` : 'All good'); process.exit(bad ? 1 : 0);
