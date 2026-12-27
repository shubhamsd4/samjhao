/** Paid: writes the same scenes with different models, and says how long each part takes. `tsx evals/play.ts haiku,sonnet` */
import fs from 'node:fs';
import path from 'node:path';
import { spent } from '../server/budget.ts';
import { ROOT } from '../server/env.ts';
import { iconFor, writePlay, type PlayModel } from '../server/play.ts';
import { problems, type Row } from '../shared/play/scene.ts';

const TOPICS: Record<string, string> = {
  carrom: 'Carrom striker aur friction: board par powder daalne se striker door kyun jaata hai',
  plant: 'Photosynthesis: paudha dhoop, paani aur hawa se khaana kaise banata hai',
  interest: 'Compound interest: 20 saal mein paisa simple byaaj se zyada kyun badhta hai',
};
Object.assign(TOPICS, { boat: 'Naav paani mein kyun tairti hai aur kab doobti hai', heart: 'Dil daudne par tez kyun dhadakta hai', price: 'Pyaaz ka daam baarish ke baad kyun badh jaata hai', history: 'Silk Road se cheezein aur bimariyan kaise failin' });
const out = path.join(ROOT, 'evals/out/play'), models = (process.argv[2] ?? 'haiku,sonnet').split(',') as PlayModel[], only = process.argv[3]?.split(',') ?? Object.keys(TOPICS), before = spent();
fs.mkdirSync(out, { recursive: true });
await Promise.all(models.flatMap((m) => only.map(async (t) => {
  const t0 = performance.now(), s = () => +((performance.now() - t0) / 1000).toFixed(1), at: Record<string, number> = {}; let first: string[] = [];
  try {
    const rows = await writePlay(TOPICS[t] ?? t, 'hi', (r: Row) => { at.scene ??= s(); if (r.k === 'thing') at.thing ??= s(); if (r.k === 'try') at.try ??= s(); }, m, (n) => { at.ready = s(); first = n.bad; });
    at.done = s();
    fs.writeFileSync(path.join(out, `${t}-${m}.json`), JSON.stringify(rows, null, 1));
    console.log(JSON.stringify({ t, m, ...at, rows: rows.length, first, left: problems(rows, 'hi'), noIcon: rows.flatMap((r) => (r.k === 'thing' && r.icon && !iconFor(r.icon) ? [r.icon] : [])) }));
  } catch (e) { console.log(t, m, 'failed:', (e as Error).message); }
})));
console.log('spent about $' + (spent() - before).toFixed(4) + ' (others may be spending too)');
process.exit(0);
