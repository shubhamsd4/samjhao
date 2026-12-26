/** What does the quick watcher make of each picture? Flat cartoons, so this checks the questions, not how well real faces are read. `npx tsx evals/watch.ts` */
import fs from 'node:fs';
import path from 'node:path';
import { watch } from '../server/watch.ts';
import { breakdown } from '../server/budget.ts';
import type { Glance } from '../shared/types.ts';
import { fixture, suite } from './lib.ts';
const light = fixture('light'), only = process.argv[2], show = !!process.env.SHOW, dir = process.env.PICS ?? path.join(import.meta.dirname, 'fixtures/looks');
const pic = (n: string) => fs.readFileSync(path.join(dir, n + '.jpg')).toString('base64');
type Want = { [K in keyof Glance]?: Glance[K][] } & { stage?: string };
const calm: Want = { doing: ['lesson'], seems: ['fine', 'pleased'], shows: ['nothing'], hand: [false] };
const WANT: Record<string, Want> = {
  watch1: calm, watch2: calm, sip1: calm, sip2: { ...calm, shows: ['nothing', 'object'] }, glance2: calm, think1: calm, think2: calm,
  write1: { doing: ['writing'], seems: ['fine'], hand: [false] }, write2: { doing: ['writing'], seems: ['fine'] },
  phone1: { doing: ['phone'], shows: ['nothing'] }, phone2: { doing: ['phone'], shows: ['nothing'] }, glance1: { doing: ['elsewhere', 'lesson'], hand: [false] },
  low1: { doing: ['elsewhere', 'lesson'] }, low2: { doing: ['elsewhere', 'lesson'] },
  sleep1: { seems: ['tired'] }, sleep2: { seems: ['tired'] }, yawn1: { seems: ['tired'] }, yawn2: { seems: ['tired'] }, bored1: { seems: ['bored'] }, bored2: { seems: ['bored'] },
  lost1: { seems: ['puzzled'], hand: [false] }, lost2: { seems: ['puzzled'], hand: [false] },
  gone1: { doing: ['away'], seems: ['fine'] }, talk1: { doing: ['person'] }, talk2: { doing: ['person'] }, dark1: { doing: ['dark'] }, dark2: { doing: ['dark'] },
  hand1: { hand: [true] }, hand2: { hand: [true] }, thumb1: { good: [true], hand: [false] }, guess1: { unsure: [true], stage: 'quiz' }, watch1q: { unsure: [false], stage: 'quiz' }, think1q: { unsure: [false], stage: 'quiz' },
  work1: { shows: ['page'], readable: [true], hand: [false] }, right1: { shows: ['page'], readable: [true] }, wrong1: { shows: ['page'], readable: [true] }, wrong2: { shows: ['page'], readable: [true] }, hindi1: { shows: ['page'], readable: [true] },
  blur1: { readable: [false] }, above1: { doing: ['writing'], shows: ['page'] }, above2: { doing: ['lesson', 'away'], shows: ['page'], readable: [true] },
  prism1: { shows: ['object'] }, glass1: { shows: ['object'] }, glass2: { shows: ['object'] },
};
const paid = () => breakdown()['sarvam:clef'] ?? 0, from = paid(), names = Object.keys(WANT).filter((n) => !only || n.startsWith(only));
await suite('sees what kind of moment it is', 0.9, names.map((n) => ({ name: n, run: async () => {
  const { stage = 'teach', ...want } = WANT[n], g = await watch(light, { frame: pic(n.replace(/q$/, '')), step: 1, stage });
  if (show) console.log(n, JSON.stringify(g));
  const off = Object.entries(want).filter(([k, v]) => !(v as unknown[]).includes(g[k as keyof Glance]));
  return off.length ? off.map(([k, v]) => `${k}: ${g[k as keyof Glance]}, not ${(v as unknown[]).join(' or ')}`).join('; ') : null;
} })), 6);
const each = (paid() - from) / names.length;
console.log(`A glance costs $${each.toFixed(6)}; ten minutes of them about $${(each * 200).toFixed(4)}.`);
