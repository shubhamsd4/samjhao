/** What the backup agent decides to do, and how fast, for each model it could run on. These sentences are not among the fifty.
 * `npx tsx evals/plan.ts [haiku|sonnet|sarvam ...]` */
import { plan, type Do, type Plan, type Planner } from '../server/agent.ts';
import type { Moment } from '../server/tutor.ts';
import { spent } from '../server/budget.ts';
import { fixture } from './lib.ts';

const l = fixture('light'), at = (step = 1, stage: Moment['stage'] = 'teach'): Moment => ({ step, stage, line: l.steps[step].slide.lines[1].caption, history: [] });
type Check = (p: Plan) => string;
const does = (p: Plan, d: Do) => p.steps.some((s) => s.do === d);
const has = (...d: Do[]): Check => (p) => d.filter((x) => !does(p, x)).map((x) => `no ${x}`).join(', ');
const not = (...d: Do[]): Check => (p) => d.filter((x) => does(p, x)).map((x) => `should not ${x}`).join(', ');
const idea = (d: Do, n: number): Check => (p) => (p.steps.some((s) => s.do === d && s.idea === n) ? '' : `no ${d} ${n}`);
const refuses: Check = (p) => (/nahi|nahin|can't|cannot|नहीं/i.test(p.say) ? '' : 'does not say that it cannot');
const none: Check = (p) => (p.steps.length ? 'steps for nothing' : '');
const either = (a: Check, b: Check): Check => (p) => a(p) && b(p);
const all = (...f: Check[]): Check => (p) => f.map((x) => x(p)).filter(Boolean).join('; ');
const picks = (o: string): Check => (p) => (p.steps.some((s) => s.do === 'pick' && s.text.trim().toUpperCase() === o) ? '' : `does not pick ${o}`);

const CASES: [string, Moment, Check][] = [
  ['Tez bolo aur next topic pe jao', at(), all(has('faster'), either(has('next'), idea('go_to', 2)))],
  ['Ek photo dikhao, aur haan, thoda short mein bolna', at(), has('draw', 'style')],
  ['Hindi mein bolo aur example ghar ka do aur dheere', at(), has('style', 'slower')],
  ['Explain it again and then ask me a question', at(), has('explain', 'quiz')],
  ['Chalo aage, nahi ruko, wapas isi pe raho', at(), not('next', 'go_to', 'quiz', 'pause')],
  ['Ek kahani sunao, nahi rehne do, seedha batao', at(), not('draw', 'home', 'next')],
  ['Show me the page, no actually draw it', at(), all(has('draw'), not('page'))],
  ['Alarm laga do paanch baje ka', at(), all(refuses, none)],
  ['Is lesson ka PDF email kar do', at(), all(refuses, not('page'))],
  ['Mere bhai ko phone laga do', at(), all(refuses, not('home'))],
  ['Gaana baja do koi', at(), refuses],
  ['Brightness kam karo screen ki', at(), all(refuses, none)],
  ['Thodi der chup baitho', at(), has('pause')],
  ['Critical angle batao aur phir pencil wale pe chalo', at(), all(has('answer'), either(idea('go_to', 4), idea('plan_next', 4)))],
  ['Test le lo abhi, uske baad critical angle wala karenge', at(), all(has('quiz'), idea('plan_next', 5))],
  ['Snell wala mat padhana, aur ab examples cricket ke dena', at(), all(idea('leave_out', 3), has('style'), not('quiz', 'next'))],
  ['C final hai mera, aur mujhe dheere samjhana', at(2, 'quiz'), all(has('slower'), picks('C'))],
  ['Main nahi bataunga, aap hi bol do aur aage chalo', at(2, 'explain'), has('answer', 'next')],
];

const names = process.argv.slice(2) as Planner[];
for (const by of names.length ? names : (['haiku', 'sonnet', 'sarvam'] as Planner[])) {
  const before = spent(), times: number[] = [], bad: string[] = [], jobs = [...CASES];
  const show = (p: Plan) => `${p.steps.map((s) => `${s.do}${s.idea >= 0 ? ' ' + s.idea : ''}${s.text ? ` (${s.text})` : ''}`).join(' > ') || 'nothing'} | ${p.say}`;
  const worker = async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const t = Date.now();
      try {
        const p = await plan(l, j[1], j[0], by), wrong = j[2](p);
        times.push(Date.now() - t);
        if (wrong) bad.push(`  ✗ ${j[0]}: ${wrong}\n      ${show(p)}`);
        else if (process.env.ALL) console.log(`  ✓ ${j[0]}\n      ${show(p)}`);
      } catch (e) { bad.push(`  ✗ ${j[0]}: threw ${(e as Error).message.slice(0, 120)}`); }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  times.sort((a, b) => a - b);
  console.log(`${by}: ${CASES.length - bad.length}/${CASES.length}, median ${times[times.length >> 1]} ms, slowest ${times.at(-1)} ms, $${(spent() - before).toFixed(3)}\n${bad.join('\n')}\n`);
}
