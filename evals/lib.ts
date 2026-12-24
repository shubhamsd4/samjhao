import fs from 'node:fs';
import path from 'node:path';
import { spent } from '../server/budget.ts';
import type { Lesson } from '../shared/types.ts';

export const fixture = (n: string): Lesson => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures', n + '.json'), 'utf8'));
export interface Result { name: string; ok: boolean; note?: string; ms?: number }

/** Runs cases side by side, a few at a time, and prints what failed. */
export async function suite(name: string, need: number, cases: { name: string; run: () => Promise<string | null | void> }[], atOnce = 8): Promise<boolean> {
  const before = spent(), results: Result[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(atOnce, cases.length) }, async () => {
    while (next < cases.length) {
      const c = cases[next++], t = Date.now();
      let note: string | null | void;
      try { note = await c.run(); } catch (e) { note = 'threw: ' + (e as Error).message.slice(0, 300); }
      results.push({ name: c.name, ok: !note, note: note ?? undefined, ms: Date.now() - t });
    }
  }));
  const good = results.filter((r) => r.ok).length, times = results.map((r) => r.ms!).sort((a, b) => a - b), rate = good / results.length;
  console.log(`\n${rate >= need ? 'PASS' : 'FAIL'}  ${name}: ${good}/${results.length} (needs ${Math.round(need * 100)}%), median ${times[times.length >> 1]} ms, slowest ${times.at(-1)} ms, $${(spent() - before).toFixed(3)}`);
  for (const r of results.filter((x) => !x.ok)) console.log(`   ✗ ${r.name}\n     ${r.note}`);
  const out = path.join(import.meta.dirname, 'out');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, name.replace(/\W+/g, '-') + '.json'), JSON.stringify({ name, rate, need, at: new Date().toISOString(), results }, null, 1));
  if (rate < need) process.exitCode = 1;
  return rate >= need;
}
