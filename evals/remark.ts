/** Marks saved runs of the fifty again, without running them. `npx tsx evals/remark.ts before before2 after1 after2`
 * `BY=sonnet`, `ONLY=1,2,3` (positions in the list). Marks go to evals/out/remark-<run>-<marker>.json. */
import fs from 'node:fs';
import path from 'node:path';
import { spent } from '../server/budget.ts';
import { mark, told, type Mark, type Marker } from './marking.ts';
import { SITUATIONS, sceneOf } from './situations.ts';

const OUT = path.join(import.meta.dirname, 'out'), by = (process.env.BY ?? 'haiku') as Marker, only = process.env.ONLY?.split(',').map(Number), start = spent();
const runs = process.argv.slice(2), jobs = runs.flatMap((run) => (JSON.parse(fs.readFileSync(path.join(OUT, `unusual-${run}.json`), 'utf8')) as any[]).map((g, n) => ({ run, g, n })).filter((j) => j.g?.trace && (!only || only.includes(j.n + 1))));
const all = [...jobs], out: Record<string, (Mark & { n: number; heard: string; old: boolean })[]> = {};
await Promise.all(Array.from({ length: 10 }, async () => {
  for (let j; (j = jobs.shift()); ) {
    const s = SITUATIONS[j.n];
    if (s.heard !== j.g.heard) throw new Error(`The list changed at ${j.n + 1}.`);
    const m = await mark(sceneOf(s), s.heard || '(a noise, no words)', s.should, j.g.trace, by);
    (out[j.run] ??= []).push({ ...m, n: j.n + 1, heard: s.heard, old: j.g.ok });
  }
}));
for (const run of runs) {
  const x = out[run].sort((a, b) => a.n - b.n);
  fs.writeFileSync(path.join(OUT, `remark-${run}-${by}.json`), JSON.stringify(x, null, 1));
  if (process.env.SHOW) for (const m of x) console.log(`${run} ${m.n} ${m.old ? 'old✓' : 'old✗'} ${m.ok ? '✓' : '✗'} ${m.heard}${m.ok ? '' : `\n      ${told(m)}`}`);
  const kinds: Record<string, number> = {};
  for (const m of x) for (const k of new Set(m.problems.filter((p) => p.serious).map((p) => p.kind))) kinds[k] = (kinds[k] ?? 0) + 1;
  console.log(`${run}: old ${x.filter((m) => m.old).length}, new ${x.filter((m) => m.ok).length} of ${x.length} (helped ${x.filter((m) => m.met).length}); problems ${JSON.stringify(kinds)}`);
}
console.log(`${all.length} marks by ${by}, $${(spent() - start).toFixed(3)} (with whatever else was spent meanwhile)`);
