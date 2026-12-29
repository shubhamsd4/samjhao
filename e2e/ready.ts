/** Every ready lesson: its card on the page with all lessons opens, and starts a lesson with its own question and its own 3D model. Then the page in every language. Nothing is sent to a model, so it costs nothing.
 *  `npx tsx e2e/ready.ts <url> <out folder> [cards|languages]` */
import fs from 'node:fs';
import puppeteer, { type Page } from 'puppeteer-core';
import { LANGUAGES } from '../shared/languages.ts';
import { CARDS, EVERY } from '../shared/lessons.ts';

const [url, out, only] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lib = (l: string) => JSON.parse(fs.readFileSync(new URL(`../src/lib/library/${l}.json`, import.meta.url), 'utf8'));
const errors: string[] = [];

/** A new visitor. What would start a lesson is kept instead of sent. */
async function tab(w: number, h: number) {
  const p = await (await browser.createBrowserContext()).newPage(); await p.setViewport({ width: w, height: h, hasTouch: w < 600 }); p.setDefaultTimeout(8000);
  p.on('pageerror', (e: any) => errors.push(e.message)); p.on('response', (r) => { if (r.status() >= 400 && /\/(lessons|models|moving)\//.test(r.url())) errors.push(`${r.status()} ${r.url()}`); });
  await p.evaluateOnNewDocument(() => {
    const g = globalThis as any, real = fetch; g.__name = (f: unknown) => f; g.sent = [];
    g.fetch = async (u: any, o: any) => {
      const at = String(u), json = (x: string, status = 200) => new Response(x, { status, headers: { 'content-type': 'application/json' } });
      if (at === '/api/lessons' && o?.method === 'POST') { g.sent.push(Object.fromEntries((o.body as FormData).entries())); return json('{"error":"test"}', 500); }
      return at.startsWith('/api/') && at !== '/api/me' ? json('{}') : real(u, o);
    };
  });
  return p;
}
async function visit(p: Page, l: string) {
  await p.goto(url); await p.evaluate((x) => localStorage.setItem('samjhao:lang', x), l);
  await p.goto('about:blank'); await p.goto(`${url}/#/lessons`); await p.waitForSelector('.library .lesson-cards button');
}

if (only !== 'languages') {
  const p = await tab(390, 844), l = lib('hinglish'); await visit(p, 'hinglish');
  // The shelves show four of each subject: with a search every card can be reached.
  for (const id of EVERY) {
    const [name, question, ...more] = l.lessons[id] as string[];
    try {
      await p.goto('about:blank'); await p.goto(`${url}/#/lessons`); await p.waitForSelector('.library .find input'); await p.type('.library .find input', name);
      await p.waitForFunction((q) => [...document.querySelectorAll('.lesson-cards b')].some((b) => b.textContent === q), {}, question);
      await p.evaluate((q) => ([...document.querySelectorAll('.lesson-cards button')].find((b) => b.querySelector('b')!.textContent === q) as HTMLElement).click(), question);
      await p.waitForSelector('.one-lesson[open] .learn'); await rest(120);
      const said = await p.$eval('.one-lesson', (e) => (e as HTMLElement).innerText), missing = [question, ...more].filter((x) => !said.includes(x));
      const broken = await p.$$eval('.one-lesson img', (i) => i.filter((x) => (x as HTMLImageElement).complete && !(x as HTMLImageElement).naturalWidth).length);
      if (['cyclone', 'periodic'].includes(id)) await p.screenshot({ path: `${out}/card-${id}.png` as `${string}.png` });
      await p.click('.one-lesson .learn'); await p.waitForFunction('window.sent.length'); const one = await p.evaluate('window.sent[0]') as Record<string, string>;
      ok(id, one.model === CARDS[id].model && one.text === question && !missing.length && !broken, { one, missing, broken });
    } catch (e) { ok(id, false, (e as Error).message.slice(0, 200)); }
  }
}

if (only !== 'cards') for (const [w, h] of [[1440, 900], [390, 844], [320, 640]] as const) {
  const p = await tab(w, h);
  for (const { id: l } of LANGUAGES) {
    await visit(p, l); await rest(250); const x = lib(l), seen = new Set<string>(), cut: string[] = []; let wide = 0;
    const tabs = (await p.$$('.library nav button')).length;
    for (let i = 0; i < tabs; i++) {
      await p.evaluate((n) => (document.querySelectorAll('.library nav button')[n] as HTMLElement).click(), i); await rest(90);
      const r = await p.evaluate(() => ({
        over: document.documentElement.scrollWidth - innerWidth, names: [...document.querySelectorAll('.lesson-cards b')].map((b) => b.textContent!),
        cut: [...document.querySelectorAll('.lesson-cards b, .lesson-cards span, .library h2')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent!),
      }));
      r.names.forEach((n) => seen.add(n)); wide = Math.max(wide, r.over); cut.push(...r.cut);
    }
    const lost = EVERY.filter((id) => !seen.has(x.lessons[id][1])); ok(`${w} ${l}: ${seen.size} lessons, nothing cut`, wide <= 0 && !cut.length && !lost.length, { wide, cut, lost });
    if (['hinglish', 'ml'].includes(l)) await p.screenshot({ path: `${out}/all-${w}-${l}.png` as `${string}.png`, fullPage: true });
  }
}
ok('no errors', !errors.length, [...new Set(errors)]); console.log(bad ? `${bad} FAILED` : 'all fine');
await browser.close(); process.exit(bad ? 1 : 0);
