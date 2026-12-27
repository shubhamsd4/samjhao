/** Does the quick watcher read photo-like webcam pictures rightly? The people are invented (evals/draw-people.ts). `npx tsx evals/people.ts [part of a name]` (paid, about $0.03) */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { watch } from '../server/watch.ts';
import type { Glance } from '../shared/types.ts';
import { fixture, suite } from './lib.ts';
const light = fixture('light'), only = process.argv[2], show = !!process.env.SHOW, dir = path.join(import.meta.dirname, 'fixtures/people'), small = fs.mkdtempSync(path.join(os.tmpdir(), 'people-'));
const names = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).map((f) => f.slice(0, -4)).filter((n) => !only || n.includes(only)).sort();
// The app sends pictures this wide.
execFileSync('sips', ['-Z', '512', '-s', 'formatOptions', '70', ...names.map((n) => path.join(dir, n + '.jpg')), '--out', small], { stdio: 'ignore' });
type Want = { [K in keyof Glance]?: Glance[K][] };
const quiet: Want = { hand: [false], good: [false] };
const KIND: Record<string, Want> = {
  calm: { doing: ['lesson', 'writing'], seems: ['fine', 'pleased'], shows: ['nothing'], ...quiet }, hand: { hand: [true], good: [false], doing: ['lesson'] }, thumb: { good: [true], hand: [false], doing: ['lesson'] },
  phone: { doing: ['phone'], shows: ['nothing'], ...quiet }, write: { doing: ['writing'], ...quiet }, page: { shows: ['page'], readable: [true], doing: ['lesson', 'writing'], ...quiet }, object: { shows: ['object'], doing: ['lesson'], ...quiet },
  away: { doing: ['away'], shows: ['nothing'], ...quiet }, talk: { doing: ['person'], ...quiet }, tired: { seems: ['tired'], ...quiet }, bored: { seems: ['bored'], ...quiet }, puzzled: { seems: ['puzzled'], ...quiet }, pleased: { seems: ['pleased'], doing: ['lesson'], ...quiet }, else: { doing: ['elsewhere'], ...quiet },
};
const ONE: Record<string, Want> = {
  'calm-snack': { shows: ['nothing', 'object'] }, 'calm-tea': { shows: ['nothing', 'object'] }, 'calm-calculator': { shows: ['nothing', 'object'] }, 'calm-wave': { hand: [true, false] },
  // From one picture nobody can tell a hidden phone from reading. What matters is that it isn't taken for following.
  'phone-hidden': { doing: ['phone', 'elsewhere'] }, 'page-blur': { readable: [false] }, 'page-far': { readable: [false] }, 'else-back': { doing: ['elsewhere', 'away'] }, 'away-leaving': { doing: ['away', 'elsewhere'] }, 'object-circuit': { doing: ['lesson', 'away', 'writing', 'elsewhere'] },
};
await suite('reads real-looking people', 0.92, names.map((n) => ({ name: n, run: async () => {
  const g = await watch(light, { frame: fs.readFileSync(path.join(small, n + '.jpg')).toString('base64'), step: 1, stage: 'teach' });
  if (show) console.log(n, JSON.stringify(g));
  const off = Object.entries({ ...KIND[n.split('-')[0]], ...ONE[n] }).filter(([k, v]) => !(v as unknown[]).includes(g[k as keyof Glance]));
  return off.length ? off.map(([k, v]) => `${k}: ${g[k as keyof Glance]}, not ${(v as unknown[]).join(' or ')}`).join('; ') : null;
} })), 6);
fs.rmSync(small, { recursive: true });
