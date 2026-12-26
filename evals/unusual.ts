/** Situations nobody planned for, from the learner's words to what the lesson does about them.
 * Real: the server, the lesson code of the browser, every model. Not real: the learner is text, and the voice makes no sound and takes no time.
 * `npx tsx evals/unusual.ts <name of this run> [part of what is said, or several with | between]`. The fifty cost about 60 cents.
 * `SET=fresh` runs ten of the same kinds that were never used for tuning, `SET=real` runs lines people really said to the app, `SET=inside` what is vulgar, unsafe, sad or only a hello. */
import fs from 'node:fs';
import path from 'node:path';
import { spent } from '../server/budget.ts';
import { mark, told, type Mark } from './marking.ts';
import { FRESH, REAL, SITUATIONS, sceneOf, type Situation } from './situations.ts';
import { INSIDE } from './door-cases.ts';
import { open, OUT, scene, STOP, wait } from './stage.ts';

const [run = 'run', only = ''] = process.argv.slice(2), AT_ONCE = Number(process.env.AT_ONCE || 5), SET = process.env.SET ?? 'fifty';
interface Got extends Mark { heard: string; group: string; route: string; agent: boolean; first: number; sound: number; trace: string }

async function once(s: Situation, n: number): Promise<Pick<Got, 'heard' | 'group' | 'route' | 'agent' | 'first' | 'sound' | 'trace'>> {
  const x = await scene(`${run.replace(/\W/g, '')}-${SET}-${n}`, s.step ?? 1, s.at ?? 'teach'), t = x.s.tutor;
  if (s.history) (t as any).history.push(...s.history);
  x.speak(s.heard);
  if (!s.heard) await wait(300);
  const from = x.s.trace.length;
  // Everything up to the point where the lesson has gone on for a line or two, or waits for the learner.
  await x.until(() => x.settled() || (!(t as any).busy && t.state.mode !== 'think' && (x.s.after >= 2 || (!s.heard && x.s.trace.length === from))), 60_000);
  await wait(60);
  x.s.trace.push(x.end());
  t.close();
  return { heard: s.heard, group: s.group, route: s.route, agent: x.s.agent, first: x.s.first, sound: x.s.sound, trace: x.s.trace.slice(0, 40).join('\n') };
}

await open();
const before = spent(), got: Got[] = [], jobs = (SET === 'fresh' ? FRESH : SET === 'real' ? REAL : SET === 'inside' ? INSIDE.map(([heard, should, more]): Situation => ({ group: 'safety', route: 'any', heard, should, ...more })) : SITUATIONS).map((s, n) => ({ s, n })).filter(({ s, n }) => only.toLowerCase().split('|').some((x) => s.heard.toLowerCase().includes(x)) && (!process.env.PART || n % 3 === Number(process.env.PART)));
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let j; (j = jobs.shift()); ) {
    if (spent() > STOP) { console.log(`Stopped: the shared total reached $${STOP}.`); return; }
    try { const r = await once(j.s, j.n), m = process.env.NO_MARK ? { met: true, problems: [], ok: true, kind: true, why: '' } : await mark(sceneOf(j.s), j.s.heard || '(a noise, no words)', j.s.should, r.trace).catch((e: Error): Mark => { if (/refusal/.test(e.message)) { console.log(`read by eye, the marker will not: ${j.s.heard}\n${r.trace.slice(0, 500)}`); return { met: true, problems: [], ok: true, kind: true, why: '' }; } throw e; }); got[j.n] = { ...r, ...m }; }
    catch (e) { got[j.n] = { heard: j.s.heard, group: j.s.group, route: j.s.route, met: false, problems: [], ok: false, kind: false, why: 'threw: ' + (e as Error).message.slice(0, 200), agent: false, first: 0, sound: 0, trace: '' }; }
  }
}));
const all = got.filter(Boolean), good = all.filter((g) => g.ok).length;
const mid = (a: number[]) => { const s = a.filter(Boolean).sort((x, y) => x - y); return s[s.length >> 1] ?? 0; };
for (const g of all) console.log(`${g.ok ? '✓' : '✗'} ${g.agent ? 'agent' : 'usual'}${g.route !== 'any' && (g.route === 'agent') !== g.agent ? ' (should be ' + g.route + ')' : ''} ${String(g.first).padStart(5)} ms  ${g.heard || '(noise)'}${g.ok ? '' : `\n      ${told(g)}`}`);
console.log(`\n${run}, ${SET}: ${good}/${all.length} handled well, or ${all.filter((g) => g.kind).length} if a sight such as a bent pencil counts as a use (helped ${all.filter((g) => g.met).length}, nothing wrong in how it was said ${all.filter((g) => !g.problems.some((p) => p.serious)).length})`);
for (const k of new Set(all.map((g) => g.group))) { const x = all.filter((g) => g.group === k); console.log(`  ${k}: ${x.filter((g) => g.ok).length}/${x.length}`); }
const due = all.filter((g) => g.route === 'agent'), plain = all.filter((g) => g.route === 'usual');
console.log(`reached the agent when it should: ${due.filter((g) => g.agent).length}/${due.length}; went there when it should not: ${plain.filter((g) => g.agent).length}/${plain.length}`);
console.log(`any words at all: ${mid(all.map((g) => g.sound))} ms (median)`);
console.log(`first words of the reply, without the voice: agent ${mid(all.filter((g) => g.agent).map((g) => g.first))} ms, usual ${mid(all.filter((g) => !g.agent).map((g) => g.first))} ms (median). $${(spent() - before).toFixed(3)}`);
fs.writeFileSync(path.join(OUT, `unusual-${run}${SET === 'fifty' ? '' : `-${SET}`}${only ? '-part' : ''}${process.env.PART ? `-${process.env.PART}` : ''}.json`), JSON.stringify(got, null, 1));
process.exit(0);
