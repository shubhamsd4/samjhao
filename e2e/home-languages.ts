/** The chat box, its heading and a lesson in every language, on a wide screen and a phone. Everything is faked, so it costs nothing. `npx tsx e2e/home-languages.ts <url> <out folder>` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { LANGUAGES } from '../shared/languages.ts';
import { SCREEN } from '../src/lib/words.ts';
const [url = 'http://localhost:3250', out = 'evals/out/home-languages'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const base = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../evals/fixtures/light.json'), 'utf8'));
base.sources.forEach((s: any) => { s.kind = 'pdf'; });
const made = (lang: string) => ({ ...structuredClone(base), id: `l${lang}`, title: SCREEN[lang as 'hi'].yourTurn, kind: 'topic', lang, intro: [], steps: base.steps.map((s: any) => ({ ...s, state: 'full', slide: { ...s.slide, kind: 'made', title: SCREEN[lang as 'hi'].makesNew, cite: undefined, visual: { type: 'points', items: ['1', '2'] } } })) });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) { bad++; console.log('FAIL', what, JSON.stringify(more)); } };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const HINTS = ['stop', 'paused', 'holding', 'listening', 'making', 'checking', 'guess', 'guessSay', 'page', 'more', 'trying', 'muted', 'noMic', 'offline', 'stopped', 'again'] as const;

await Promise.all([[1440, 900], [390, 844]].map(async ([width, height]) => {
  const p = await (await browser.createBrowserContext()).newPage(), seen = new Set<string>(), shot = (n: string) => p.screenshot({ path: `${out}/${width}-${n}.png` as `${string}.png` });
  await p.setViewport({ width, height });
  p.on('pageerror', (e: any) => ok(`${width} no errors`, false, e.message));
  await p.evaluateOnNewDocument(() => {
    (globalThis as any).__name = (f: unknown) => f;
    // No real microphone: the lesson hears silence.
    navigator.mediaDevices.getUserMedia = async () => new AudioContext().createMediaStreamDestination().stream;
    const Real = window.WebSocket; (window as any).WebSocket = new Proxy(Real, { construct(T, a: any) { if (!String(a[0]).includes('/api/listen')) return new T(a[0], a[1]); const w: any = { readyState: 1, send() {}, close() { w.readyState = 3; } }; return w; } });
  });
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url()), id = u.pathname.match(/^\/api\/lessons\/l(\w+)$/)?.[1], json = (x: unknown) => r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
    if (!u.pathname.startsWith('/api/')) return r.continue();
    if (u.pathname === '/api/speech') return; // The teacher is about to speak for as long as this takes.
    return json(id ? made(id) : u.pathname.includes('hello') ? { say: 'x', caption: 'x' } : u.pathname.endsWith('/cues') ? {} : { ok: true, svg: null });
  });
  for (const l of LANGUAGES) {
    const t = SCREEN[l.id], at = `${width} ${l.id}`;
    await p.goto(url); await p.waitForSelector('.with select'); await p.type('.box input[type=text]', 'abc'); await p.select('.with select', l.id); await rest(50);
    ok(`${at} choosing a language keeps what was typed`, (await p.$eval('.box input[type=text]', (e) => (e as HTMLInputElement).value)) === 'abc');
    await p.reload(); await p.waitForSelector('.start h1'); await p.evaluate(() => document.fonts.ready.then(() => {}));
    const x = await p.$eval('.start h1', (h) => {
      const range = document.createRange(); range.selectNodeContents(h); const r = range.getBoundingClientRect(), main = h.parentElement!.getBoundingClientRect(), f = document.querySelector<HTMLInputElement>('.box input[type=text]')!, c = document.createElement('canvas').getContext('2d')!, s = getComputedStyle(f);
      c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; const by = document.querySelector('.by')!.getBoundingClientRect(), sel = document.querySelector('.with select')!.getBoundingClientRect();
      return { text: (h as HTMLElement).innerText, fits: r.right <= main.right + 1 && document.documentElement.scrollWidth <= innerWidth, lines: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)), place: f.placeholder, room: f.clientWidth, needs: Math.round(c.measureText(f.placeholder).width), beside: sel.left > by.right && Math.abs(sel.top + sel.height / 2 - by.top - by.height / 2) < 4 };
    });
    ok(`${at} heading`, x.text === t.ask && x.fits && x.lines <= 3 && !seen.has(x.text), x); seen.add(x.text);
    ok(`${at} chat box`, x.place === t.topic, x.place); if (x.needs > x.room) console.log(`cut  ${at} "${x.place}" needs ${x.needs}, has ${x.room}`);
    ok(`${at} the language is beside the teacher`, x.beside, x);
    await shot(`${l.id}-1-home`);
    await p.click('.by'); await p.waitForSelector('.pick'); ok(`${at} the menu under the chat box`, await p.$eval('.pick', (e, names) => names.every((n) => (e as HTMLElement).innerText.includes(n)) && e.getBoundingClientRect().right <= innerWidth && e.scrollWidth <= e.clientWidth, [t.meera, t.kabir, t.zoya, t.rao, t.dadi, t.nameRao]));
    await p.goto(`${url}/#/lesson/l${l.id}`); await p.reload(); await p.waitForSelector('.start .plain'); await p.click('.start .plain'); await p.waitForSelector('.teachers'); await rest(350);
    const w = await p.evaluate(() => ({ text: document.querySelector<HTMLElement>('.teachers')!.innerText, wide: document.documentElement.scrollWidth > innerWidth, over: [...document.querySelectorAll('.teachers .row button')].filter((b) => { const a = b.querySelector('.who')!, g = document.createRange(); g.selectNodeContents(a); const r = g.getBoundingClientRect(), box = b.getBoundingClientRect(); return r.right > box.right || r.bottom > box.bottom; }).map((b) => (b as HTMLElement).innerText) }));
    ok(`${at} teachers`, [t.who, t.tapFace, t.done, t.meera, t.kabir, t.zoya, t.rao, t.dadi, t.nameRao].every((s) => w.text.includes(s)) && !w.wide && !w.over.length, w);
    await shot(`${l.id}-3-teachers`);

    await p.goto(`${url}/#/lesson/l${l.id}`); await p.reload(); await p.waitForSelector('.big');
    ok(`${at} opening a lesson`, (await p.$eval('.big', (e) => (e as HTMLElement).innerText)) === t.startShort);
    await p.click('.big'); await p.waitForSelector('.live .made-slide'); await p.click('.controls button:nth-of-type(4)'); await rest(500);
    const y = await p.evaluate((hints, turns) => {
      const over: string[] = [], hint = document.querySelector<HTMLElement>('.hint')!, was = hint.innerText, main = document.querySelector('.live > main')!;
      const box = (e: Element) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
      const hits = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const node = hint.firstChild!, first = node.textContent;
      for (const h of hints) { node.textContent = h; const r = box(hint), c = document.querySelector('.controls')!.getBoundingClientRect(); if (r.right > innerWidth || r.left < 0 || r.bottom > innerHeight || hits(r, c)) over.push(h); }
      node.textContent = first;
      const slide = main.firstElementChild as HTMLElement; slide.style.display = 'none';
      for (const h of turns) { const d = document.createElement('div'); d.className = 'turn'; d.innerHTML = '<h1></h1>'; d.firstElementChild!.textContent = h; main.append(d); if (box(d.firstElementChild!).right > innerWidth) over.push(h); d.remove(); }
      slide.style.display = '';
      return { was, over, wide: document.documentElement.scrollWidth > innerWidth, labels: [...document.querySelectorAll<HTMLElement>('.live button')].map((b) => b.ariaLabel ?? ''), place: document.querySelector<HTMLElement>('.place')!.innerText, origin: document.querySelector<HTMLElement>('.origin')?.innerText };
    }, HINTS.map((h) => t[h]), [t.yourTurn, t.quickCheck]);
    ok(`${at} paused`, y.was === t.paused, y.was); ok(`${at} every hint fits`, !y.over.length && !y.wide, y.over); ok(`${at} source`, y.origin === t.noSource, y.origin);
    if (l.id !== 'en') ok(`${at} nothing is left in English`, !y.labels.concat(y.place).some((a) => /\b(Your|Pause|Carry|Mute|End|Change|Captions? |of)\b/.test(a)), y.labels);
    await shot(`${l.id}-2-lesson`);
  }
}));
await browser.close(); console.log(bad ? `${bad} failed` : 'All passed'); process.exit(bad ? 1 : 0);
