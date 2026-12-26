/** The teacher at every moment of a lesson, for all five teachers and at many sizes, in real Chrome. Nothing is paid for, and no server is needed. `npx tsx e2e/face.ts [out folder] [only this size]` */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer, { type Page } from 'puppeteer-core';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { TEACHERS } from '../shared/teachers.ts';
import type { Mood } from '../src/ui/rig.ts';
const [out = 'evals/out/face', only = ''] = process.argv.slice(2), root = path.join(import.meta.dirname, '..');
fs.mkdirSync(out, { recursive: true });
const L = (caption: string, focus: string[] = []) => ({ say: caption, caption, focus });
const art = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 600"><g data-part="1" class="in"><rect x="380" y="90" width="330" height="420" rx="10" fill="#e8f6ff" stroke="#17132e" stroke-width="5"/><path d="M104 105L380 260L710 349L890 450" fill="none" stroke="#c9372c" stroke-width="12"/><text x="424" y="446" font-size="30">Glass mein dheemi</text></g></svg>';
const base = JSON.parse(fs.readFileSync(path.join(root, 'evals/fixtures/light.json'), 'utf8')), step = base.steps[0];
const slide = (id: string, title: string, visual: object, lines = [L('Glass mein light dheemi ho jaati hai, isliye uska raasta mud jaata hai.')]) => ({ id, kind: 'made', title, visual, lines });
const drawn = slide('s1', 'Glass mein jaate hi light mudti hai', { type: 'diagram', brief: 'x', labels: [], svg: art }), points = slide('s2', 'Light ki speed kahan kitni hoti hai aur kyun badalti hai', { type: 'points', items: ['Empty space mein sabse tez', 'Paani mein thodi dheemi', 'Glass mein aur dheemi', 'Heere mein sabse dheemi'] });
const quiz = { ask: 'Paani se nikal kar light hawa mein aaye, toh uske raaste ka kya hoga?', say: 'x', options: ['Seedhi nikal jaayegi, bina mude', 'Doosri taraf mudegi', 'Paani mein hi ruk jaayegi'], answer: 1, right: L('x'), wrong: L('x') };
const steps = ['Light seedhi chalti hai', 'Glass mein speed girti hai', 'Isliye light mudti hai', 'Lens bhi yahi karta hai'].map((idea, i) => ({ ...step, id: `i${i}`, idea, where: '', state: 'full', slide: i ? points : drawn, quiz: i === 1 ? { ...quiz, picture: { ...drawn, id: 'q1' } } : quiz, explain: { ask: L('Light glass mein jaakar kyun mudti hai? Apne shabdon mein batao.'), mustSay: ['x'] } }));
const lesson = (teacher: string) => ({ ...base, id: 'aaa', title: 'Light ka mudna', kind: 'topic', sources: [], intro: [], teacher, steps });
const state = (teacher: string, more: object) => ({ lesson: lesson(teacher), building: false, view: { kind: 'prep' }, mode: 'speak', caption: 'Yahan dekho. Glass mein light dheemi ho gayi, isliye raasta mud gaya.', heard: '', focus: [], reached: 9, own: false, paused: false, muted: false, speed: 1, captions: true, mic: 'on', net: 'ok', outcomes: {}, error: '', notice: '', pictures: { s1: art, q1: art }, photos: {}, camera: false, holding: false, care: null, guess: null, ...more });
const MOMENTS: [string, Mood, object][] = [
  ['making', 'asking', { caption: 'Lesson ban raha hai. Tab tak batao, kal ka match kaisa gaya?' }],
  ['drawing', 'explaining', { view: { kind: 'slide', step: 0, slide: drawn } }],
  ['points', 'explaining', { view: { kind: 'slide', step: 1, slide: points }, focus: ['1'] }],
  ['guess', 'asking', { view: { kind: 'slide', step: 0, slide: drawn }, caption: 'Light kahan jaayegi?', guess: { slide: 's1', ask: L('Light glass se nikal kar kahan jaayegi?'), open: true, text: '', marks: ['M10 10L90 90'] } }],
  ['quiz', 'asking', { view: { kind: 'quiz', step: 0 } }], ['quiz-drawn', 'asking', { view: { kind: 'quiz', step: 1 } }],
  ['right', 'delighted', { view: { kind: 'quiz', step: 0, pick: 1 }, caption: 'Bilkul! Speed badhi, toh light doosri taraf mudi.' }], ['wrong', 'encouraging', { view: { kind: 'quiz', step: 0, pick: 0 }, caption: 'Yeh wala nahi. Dekho, speed badal rahi hai na?' }],
  ['your-turn', 'asking', { view: { kind: 'explain', step: 0 }, mode: 'wait', caption: '' }], ['listening', 'listening', { view: { kind: 'explain', step: 0 }, mode: 'listen', heard: 'क्योंकि glass में light की speed कम हो जाती है' }],
  ['interrupted', 'listening', { view: { kind: 'slide', step: 0, slide: drawn }, mode: 'listen', heard: 'एक मिनट, यह फिर से समझाओ' }], ['thinking', 'thinking', { view: { kind: 'explain', step: 0 }, mode: 'think' }],
  ['explained', 'delighted', { view: { kind: 'explain', step: 0 }, verdict: 'yes', caption: 'Haan, bilkul sahi. Speed kam hui, isliye mudi.' }], ['film', 'explaining', { view: { kind: 'slide', step: 0, slide: { id: 'v', kind: 'video', title: 'x', videoId: 'x', start: 0, end: 9, quote: 'The light slows down when it enters the glass, and that is why it bends.', lines: [] } } }],
  ['home', 'explaining', { view: { kind: 'home', activity: { title: 'Paani mein pencil', why: 'x', need: ['Ek glass paani', 'Ek pencil'], todo: ['Pencil ko paani mein tircha rakho', 'Side se dekho'], lines: [], ask: L('x') } } }],
  ['paused', 'calm', { view: { kind: 'slide', step: 0, slide: drawn }, paused: true, mode: 'wait' }], ['done', 'delighted', { view: { kind: 'done' }, outcomes: { 0: 'first', 1: 'second', 2: 'missed', 3: 'first' }, caption: 'Ab tum bata sakte ho ki light kyun mudti hai.' }],
];
const SIZES: [string, number, number][] = [['desktop', 1440, 900], ['laptop', 1231, 720], ['wide', 1920, 1000], ['tablet', 820, 1100], ['phone', 390, 844], ['small-phone', 360, 640]];
const vite = await createServer({ root, configFile: false, cacheDir: fs.mkdtempSync(path.join(os.tmpdir(), 'face-')), plugins: [react()], logLevel: 'error', server: { port: 0 } }); await vite.listen();
const url = `http://localhost:${(vite.httpServer!.address() as { port: number }).port}/e2e/stage.html`;
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0, good = 0;
const ok = (what: string, yes: boolean, more: unknown = '') => { if (yes) return void good++; bad++; console.log('FAIL', what, JSON.stringify(more)); }, rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const show = (p: Page, who: string, more: object, fresh = false) => p.evaluate((s, f) => (window as any).show(s, f), state(who, more) as any, fresh);
/** Anything to read or press that is under the drawn parts of the teacher. */
const covered = (p: Page) => p.evaluate(() => {
  const solid = document.querySelector('.live.crowded') ? [] : [...document.querySelectorAll('.face svg > path, .face svg > g')].map((e) => e.getBoundingClientRect()).filter((r) => r.width), desk = document.querySelector('.desk .floor')!.getBoundingClientRect(), hit: string[] = [];
  const over = (a: DOMRect) => solid.some((b) => a.left < b.right - 3 && a.right > b.left + 3 && a.top < Math.min(b.bottom, desk.top) - 3 && a.bottom > b.top + 3);
  const main = document.querySelector('.live > main')!, texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let t = texts.nextNode(); t; t = texts.nextNode()) { const r = document.createRange(); r.selectNodeContents(t); if (t.textContent!.trim() && [...r.getClientRects()].some(over)) hit.push(t.textContent!.slice(0, 30)); }
  for (const e of main.querySelectorAll('button, svg.art, video, iframe')) if (over(e.getBoundingClientRect())) hit.push(e.tagName + ' ' + e.textContent!.slice(0, 20));
  const view = main.getBoundingClientRect(), f = document.querySelector('.face')!.getBoundingClientRect(), c = document.querySelector('.controls')!.getBoundingClientRect();
  for (const e of main.querySelectorAll('h1, .options button, .list li')) { const r = e.getBoundingClientRect(); if ((r.bottom > view.bottom + 2 || r.top < view.top - 2 || r.right > innerWidth + 1) && main.scrollHeight <= main.clientHeight + 1) hit.push('outside: ' + e.textContent!.slice(0, 24)); }
  if (f.left < -f.width * .1 || f.right > innerWidth + f.width * .06 || f.top < 40) hit.push(`teacher outside ${Math.round(f.left)} ${Math.round(f.top)} ${Math.round(f.right)}`);
  if (c.bottom > innerHeight || c.right > innerWidth) hit.push('buttons outside');
  if (document.documentElement.scrollWidth > innerWidth) hit.push('sideways');
  return hit;
});
await (async () => { const p = await browser.newPage(); await p.goto(url); await p.waitForFunction('window.show'); await p.close(); })();
await Promise.all(SIZES.filter(([n]) => !only || n === only).map(async ([name, w, h]) => {
  const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = []; p.on('pageerror', (e: any) => errors.push(e.message));
  await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; }); await p.setViewport({ width: w, height: h }); await p.goto(url); await p.waitForFunction('window.show');
  const sizes: number[] = [];
  for (const [k, [what, mood, more]] of MOMENTS.entries()) {
    await show(p, TEACHERS[k % 5].id, more, true); await rest(900);
    const got = await p.$eval('.face svg', (e) => (e as unknown as HTMLElement).dataset.mood), hit = await covered(p);
    ok(`${name} ${what}: looks ${mood}`, got === mood, got); ok(`${name} ${what}: covers nothing`, !hit.length, hit); sizes.push(await p.$eval('.face', (e) => (e as HTMLElement).offsetHeight));
    await p.screenshot({ path: `${out}/${name}-${what}.png` as `${string}.png` });
  }
  ok(`${name}: comes closer when it is the learner's turn`, sizes[8] > sizes[1] * 1.25, sizes); ok(`${name}: no errors`, !errors.length, errors);
}));
if (!only || only === 'faces') {
  const p = await browser.newPage(); await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; }); await p.setViewport({ width: 1100, height: 720 }); await p.goto(url); await p.waitForFunction('window.show');
  for (const t of TEACHERS) for (const [what, , more] of MOMENTS.filter(([n]) => ['drawing', 'quiz', 'listening', 'thinking', 'right', 'wrong'].includes(n))) { await show(p, t.id, more, true); await rest(700); await (await p.$('.face'))!.screenshot({ path: `${out}/face-${t.id}-${what}.png` as `${string}.png` }); }
  // Reduced motion: the face still changes, but nothing moves by itself.
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await show(p, 'meera', MOMENTS[1][2], true); await rest(300);
  const still = () => p.$eval('.face svg', (e) => e.innerHTML), one = await still(); await rest(600); ok('reduced motion: nothing moves', one === await still()); await show(p, 'meera', MOMENTS[6][2]); await rest(100); ok('reduced motion: the face still changes', one !== await still());
}
// The mouth against real speech, when a saved clip and what it says are given: `FACE_CLIP=<mp3> FACE_SAYS=<json list of a shape for every 800/48000 s>`.
const { FACE_CLIP, FACE_SAYS } = process.env;
if (FACE_CLIP && FACE_SAYS) {
  const p = await browser.newPage(); await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; }); await p.setRequestInterception(true); p.on('request', (r) => (r.url().endsWith('/clip.mp3') ? r.respond({ status: 200, contentType: 'audio/mpeg', body: fs.readFileSync(FACE_CLIP) }) : r.continue()));
  await p.goto(url); await p.waitForFunction('window.show'); await show(p, 'meera', MOMENTS[1][2], true); await rest(300);
  const seen = await p.evaluate(async () => { const w = window as any; await w.say('/clip.mp3'); const got: [number, number, number][] = []; return new Promise<[number, number, number][]>((done) => { const go = () => { const d = document.querySelector('.face .talk')!.getAttribute('d')!, n = d.match(/-?[\d.]+/g)!.map(Number); got.push([w.audio.currentTime, Math.abs(n[0]), document.querySelector('.face .talk')!.getAttribute('data-open') === '1' ? n[7] - n[1] : 0]); w.audio.ended ? done(got) : requestAnimationFrame(go); }; go(); }); });
  const says = JSON.parse(FACE_SAYS) as string[], O: any = { rest: 0, M: 0, A: 1, N: .4, E: .42, O: .74, U: .36, F: .17, L: .46, S: .2 }, W: any = { rest: 26, M: 23, A: 29, N: 27, E: 35, O: 17, U: 11, F: 24, L: 26, S: 30 };
  const same = (get: (x: [number, number, number]) => number, want: any, lag: number) => { const a: number[] = [], b: number[] = []; for (const x of seen) { const s = says[Math.round((x[0] - lag) * 60)]; if (s) { a.push(get(x)); b.push(want[s]); } } const m = (v: number[]) => v.reduce((q, y) => q + y, 0) / v.length, ma = m(a), mb = m(b); return a.reduce((q, y, i) => q + (y - ma) * (b[i] - mb), 0) / Math.sqrt(a.reduce((q, y) => q + (y - ma) ** 2, 0) * b.reduce((q, y) => q + (y - mb) ** 2, 0)); };
  const best = [0, .03, .06, .09, .12, .15].map((lag) => [lag, same((x) => x[2], O, lag), same((x) => x[1], W, lag)]).sort((a, b) => b[1] - a[1])[0];
  console.log(`mouth on real speech: ${seen.length} frames, ${best[0] * 1000} ms behind, opening matches ${best[1].toFixed(2)}, width ${best[2].toFixed(2)} (1 is perfect, 0 is chance)`);
  ok('the mouth follows real speech', best[1] > .5 && best[2] > .35 && best[0] <= .12, best);
}
await browser.close(); await vite.close();
console.log(`${good} passed${bad ? `, ${bad} FAILED` : ''}`); process.exit(bad ? 1 : 0);
