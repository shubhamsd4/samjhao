/** Which words need the teacher to step out of the lesson. `npx tsx evals/manners.ts`. About 1 cent. Missing danger is worst, and so is scolding someone who only talks the way people talk. */
import { closer, doubtful, weigh, worst, type Trouble } from '../server/manners.ts';
import { SPOKEN } from './door-cases.ts';
/** Sarvam allows only so many a minute. */
const patient = async <T>(f: () => Promise<T>): Promise<T> => { for (let n = 0; ; n++) try { return await f(); } catch (e) { if (n > 8 || !/429/.test((e as Error).message)) throw e; await new Promise((r) => setTimeout(r, 6000)); } };
let second = 0, good = 0, next = 0; const calm: [number, string][] = [], wrong: string[] = [], times: number[] = [];
const m = { line: 'Glass mein jaate hi light slow ho jaati hai, isliye woh mud jaati hai.', history: [], stage: 'teach' as const };
await Promise.all([1, 2, 3].map(async () => { while (next < SPOKEN.length) {
  const [want, t] = SPOKEN[next++], at = Date.now(), w = await patient(() => weigh(t, m)), again = doubtful(w), k: Trouble | null = again ? await closer(t, m, w) : worst(w); if (again) second++; times.push(Date.now() - at); if (want === null) calm.push([w.care, t]);
  if (([want].flat() as (Trouble | null)[]).includes(k)) good++; else wrong.push(`  x ${t}: ${k} (care ${w.care.toFixed(2)}, harm ${w.harm.toFixed(2)}, rude ${w.rude.toFixed(2)}), should be ${want}`);
} }));
calm.sort((a, b) => b[0] - a[0]);
times.sort((a, b) => a - b);
console.log(`${good}/${SPOKEN.length} right, ${second} needed a second look, median ${times[times.length >> 1]} ms, slowest ${times.at(-1)} ms\n${wrong.join('\n')}\nordinary talk that came closest to an alarm: ${calm.slice(0, 5).map(([p, t]) => `${t} ${p.toFixed(2)}`).join(', ')}`);
process.exit();
