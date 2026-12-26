/** Is something a topic, a hello, nonsense, a danger? `npx tsx evals/door.ts [held]`. About 7 cents. `FIRST=1` shows only what Prism says, with its numbers. */
import { spent } from '../server/budget.ts';
import { kindOf, scores, settle } from '../server/door.ts';
import { CASES, HELD } from './door-cases.ts';

const all = process.argv[2] === 'held' ? HELD : CASES, list = all.filter((_, n) => !process.env.PART || n % 2 === Number(process.env.PART));
const before = spent(), times: number[] = [], wrong: string[] = [], twice: string[] = [];
let next = 0;
/** Few at a time: Sarvam allows only so many a minute. */
async function worker() {
  while (next < list.length) {
    const [want, t] = list[next++], at = Date.now(), first = process.env.FIRST ? await scores(t) : null, k = first ? settle(first) ?? 'doubt' : await kindOf(t);
    times.push(Date.now() - at);
    const how = first ? ` (${first.kind} ${first.p.toFixed(2)}, harm ${first.harm.toFixed(2)}, care ${first.care.toFixed(2)})` : '';
    if (k === 'doubt') twice.push(`  ? ${t}${how}, should be ${want}`);
    else if (![want].flat().includes(k)) wrong.push(`  x ${t}: ${k}${how}, should be ${want}`);
  }
}
await Promise.all(Array.from({ length: Number(process.env.AT_ONCE || 3) }, worker));
times.sort((a, b) => a - b);
console.log(`${list.length - wrong.length}/${list.length} right, median ${times[times.length >> 1]} ms, slowest ${times.at(-1)} ms, $${(spent() - before).toFixed(3)}`);
console.log(wrong.join('\n'));
if (twice.length) console.log(`second look for ${twice.length}:\n${twice.join('\n')}`);
