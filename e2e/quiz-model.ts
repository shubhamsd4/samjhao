/** A quiz that shows the lesson's own 3D model, before and after the answer, in real Chrome. No server and no paid call. `npx tsx e2e/quiz-model.ts <folder for the pictures>` */
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { quizModel } from '../server/lesson.ts';
import { BODIES, note, settle } from '../shared/play/bodies.ts';

const out = path.resolve(process.argv[2] ?? '.'), b = BODIES.solarsystem;
const taught = { type: 'model' as const, body: b.id, shows: settle(b, [note(b, 'whole')]) };
const picture = { id: 'q-i1', kind: 'made', title: '', visual: quizModel(taught, ['whole', 'saturn']), lines: [] };
const quiz = { ask: 'Aap ek space mission plan jaanch rahe hain. Lander ko utarne ke liye thos zameen chahiye. Plan mein Sun se chhatha grah chuna hai. Mukhya dikkat kya hai?', say: '', options: ['Wahan thos zameen nahi hai', 'Woh grah bahut chhota hai', 'Wahan ki zameen bahut pathreeli hai'], answer: 0, right: { say: '', caption: '', focus: [] }, wrong: { say: '', caption: '', focus: [] }, picture };
const vite = await createServer({ server: { port: 0 }, logLevel: 'error' }); await vite.listen();
const url = vite.resolvedUrls!.local[0].replace(/\/$/, '');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-unsafe-swiftshader'] });
let bad = 0;
try {
  for (const [name, width, height] of [['computer', 1280, 800], ['phone', 375, 812]] as const) {
    const p = await browser.newPage(); await p.setViewport({ width, height }); p.on('pageerror', (e) => { bad++; console.log('error:', (e as Error).message); });
    await p.goto(`${url}/scripts/model/slide.html`); await p.waitForFunction('window.show', { timeout: 40_000 });
    for (const pick of [undefined, 0]) {
      await p.evaluate((quiz: any, visual: any, pick: any) => {
        const slide = { id: 's-i1', kind: 'made', title: '', visual, lines: [] };
        (window as any).show({ lesson: { id: 'x', title: 'Saur mandal', lang: 'hinglish', teacher: 'zoya', kind: 'topic', topic: 'x', sources: [], keyterms: [], intro: [], steps: [{ id: 'i1', idea: 'x', where: '', state: 'full', slide, quiz }] }, building: false, view: { kind: 'quiz', step: 0, ...(pick === undefined ? {} : { pick }) }, mode: 'speak', caption: '', heard: '', focus: [], reached: 1, own: false, paused: false, muted: false, speed: 1, captions: true, mic: 'on', net: 'ok', noVoice: false, outcomes: {}, error: '', notice: '', pictures: {}, photos: {}, camera: false, holding: false, care: null, guess: null }, false);
      }, quiz as any, taught as any, pick as any);
      await p.waitForSelector('.quiz-slide .model.ready', { timeout: 30_000 }); await new Promise((r) => setTimeout(r, 2500));
      const seen = await p.evaluate(() => { const pic = document.querySelector('.quiz-slide .pic')!.getBoundingClientRect(); return { w: Math.round(pic.width), h: Math.round(pic.height), tag: document.querySelector('.model .tag span')?.textContent ?? '', wide: document.documentElement.scrollWidth - innerWidth, waiting: !!document.querySelector('.sketching') }; });
      const ok = seen.h > 100 && seen.wide <= 0 && !seen.waiting && (pick === undefined ? !seen.tag : !!seen.tag); if (!ok) bad++;
      console.log(ok ? 'ok  ' : 'FAIL', name, pick === undefined ? 'before' : 'after', JSON.stringify(seen));
      await p.screenshot({ path: path.join(out, `quiz-${name}-${pick === undefined ? 'before' : 'after'}.png`) as `${string}.png` });
    }
    await p.close();
  }
} finally { await browser.close(); await vite.close(); }
process.exit(bad ? 1 : 0);
