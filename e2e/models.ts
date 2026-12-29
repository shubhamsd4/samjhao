/** Every 3D model on the real lesson screen of a phone, in every kind and every movement: does it open, is something drawn, and does each movement move? No server, no models, so it costs nothing.
 *  `npx tsx e2e/models.ts <out folder> [part/parts, such as 1/3] [only these, with commas]` */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { BODIES } from '../shared/play/bodies.ts';

const [out, share = '1/1', only] = process.argv.slice(2), [mine, parts] = share.split('/').map(Number), ROOT = path.resolve(import.meta.dirname, '..'); fs.mkdirSync(out, { recursive: true });
const vite = await createServer({ root: ROOT, logLevel: 'error', cacheDir: path.join(os.tmpdir(), `samjhao-models-${mine}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, appType: 'mpa', optimizeDeps: { entries: ['scripts/model/slide.html'] } }); await vite.listen();
const url = `http://127.0.0.1:${(vite.httpServer!.address() as any).port}/scripts/model/slide.html`, browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, protocolTimeout: 300_000, args: ['--mute-audio', '--enable-unsafe-swiftshader'] });
const p = await browser.newPage(), said: string[] = []; await p.setViewport({ width: 375, height: 740 }); let bad = 0; const fail = (m: string) => { bad++; console.log('FAIL', m); }, wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
p.on('pageerror', (e) => said.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) said.push(m.text().slice(0, 200)); });
/** The picture of the model alone, as small grey numbers. */
const look = async () => { const b = await (await p.$('.model canvas'))!.screenshot({ encoding: 'base64' }); return p.evaluate(async (b) => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement('canvas'); c.width = 120; c.height = 120; const g = c.getContext('2d')!; g.drawImage(i, 0, 0, 120, 120); const d = g.getImageData(0, 0, 120, 120).data; return Array.from({ length: 14400 }, (_, k) => d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2]); }, b as unknown as string); };
const differ = (a: number[], b: number[]) => a.filter((x, i) => Math.abs(x - b[i]) > 24).length;
const ids = Object.keys(BODIES).filter((id, i) => (only ? only.split(',').includes(id) : true) && i % parts === mine - 1);
for (const id of ids) {
  const b = BODIES[id], kinds = b.kinds?.length ? b.kinds.map((_, i) => i + 1) : [0], moves = (b.clips ?? []).map((_, i) => i + 1), moved = new Map<number, number>(); let still: number[] = []; said.length = 0;
  for (const k of kinds) for (const m of [0, ...moves]) {
    const at = `${id}${k ? ` kind ${k}` : ''}${m ? ` move ${m}` : ''}`;
    try {
      await p.goto(url); await p.waitForFunction('window.slide && window.show', { timeout: 60_000 }); await p.evaluate((...a) => (window as any).slide(...a), id, 'hi', '', { ...(k && { kind: k }), ...(m && { move: m }) }); await p.waitForSelector('.model.ready, .model.failed', { timeout: 40_000 });
      if (await p.$('.model.failed')) { fail(`${at} could not be opened`); continue; }
      await wait(1300); const one = await look(), page = one[0]; if (one.filter((x) => Math.abs(x - page) > 24).length < 250) fail(`${at}: hardly anything is drawn`);
      if (!m) still = one;
      // Some movements only light up what they are about.
      if (m) { let most = still.length ? differ(still, one) : 0; for (let i = 0; i < 3 && most < 12; i++) { await wait(500); most = Math.max(most, differ(one, await look())); } moved.set(m, Math.max(moved.get(m) ?? 0, most)); }
      await p.screenshot({ path: `${out}/${id}-${k}-${m}.png` as `${string}.png` });
    } catch (e) { fail(`${at}: ${(e as Error).message.slice(0, 160)}`); }
  }
  for (const [m, n] of moved) if (n < 12) fail(`${id}: "${b.clips![m - 1].id}" shows nothing (${n})`);
  if (said.length) fail(`${id} says: ${[...new Set(said)].join(' | ')}`);
  console.log('done', id, kinds.length, 'kinds', moves.length, 'moves', [...moved.values()].join(' '));
}
console.log(bad ? `${bad} FAILED` : 'all fine'); await browser.close(); await vite.close(); process.exit(bad ? 1 : 0);
