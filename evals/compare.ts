/** Learners ask for a theme, for ideas from many subjects. A comparison has to behave like the real thing. Costs about $0.10. */
import { claude, SKETCH } from '../server/claude.ts';
import { reply, type Moment } from '../server/tutor.ts';
import { IDEAS, teaching } from './ideas.ts';
import { suite } from './lib.ts';

const PAIRS: [string, string][] = [
  ['lever', 'Mujhe cooking pasand hai, kitchen se samjhao'], ['inertia', 'Cricket ke through samjhate raho'], ['boil', 'Isko cricket se samjhao na'], ['enzyme', 'Mujhe music pasand hai, usi se samjhao'],
  ['inflation', 'Football ke hisaab se samjhao mujhe'], ['evolution', 'Main bahut video games khelta hoon, waise samjhao'], ['current', 'Trains mujhe bahut pasand hain, unse samjhao'], ['current', 'Khana banane se jodkar samjhao'],
  ['fractions', 'Gaane aur taal se samjhao'], ['revolt', 'Cooking se samjhao mujhe yeh'], ['enzyme', 'Cricket wali bhasha mein samjhao'], ['lever', 'Mujhe dance pasand hai, usse samjhao'], ['inertia', 'Kheti baadi se samjhao, hum kisaan hain'], ['evolution', 'Kapdon aur fashion ke zariye samjhao'],
];
const waits: number[] = [], gaps: number[] = [], few = Number(process.argv[2]) || PAIRS.length;
await suite('true comparisons', 0.85, PAIRS.slice(0, few).map(([key, heard]) => ({ name: `${key}: ${heard}`, run: async () => {
  const l = teaching(key), m: Moment = { step: 1, stage: 'teach', line: l.steps[1].slide.lines[1].caption, history: [] }, t = Date.now();
  let first = 0, second = 0, told = '';
  const r = await reply(l, m, heard, (p) => { if (p.part !== 'line') return; if (!first) { first = Date.now() - t; told = p.line.caption; } else second ||= Date.now() - t; });
  waits.push(first); gaps.push(second - first - told.length * 65); // About 15 letters are spoken in a second.
  if (r.do !== 'answer') return JSON.stringify(r);
  const said = r.lines.map((x) => x.caption).join(' ');
  if (process.env.SHOW) console.log(`\n${key} | ${heard}\n  ${said}`);
  const x = JSON.parse(await claude('check', 'You check what a tutor said in a spoken lesson, in Hindi and English mixed. Judge only the truth of it, not the style. A simplification a good school teacher would make is fine.', `IDEA BEING TAUGHT: ${IDEAS[key].about}\nTHE LEARNER SAID: ${heard}\nTHE TUTOR SAID: ${said}\n\ntrue_facts: everything said about the idea and about the everyday things is true.\nbehaves: the comparison or example behaves like the real thing at the point being taught: the same cause gives the same effect. It is false if a careful learner would take away something wrong, or if the example does not show the point at all. A plain everyday example outside the theme is fine too.\ntaught: the idea itself was explained.`, { model: SKETCH, schema: { type: 'object', additionalProperties: false, required: ['why', 'true_facts', 'behaves', 'taught'], properties: { why: { type: 'string' }, true_facts: { type: 'boolean' }, behaves: { type: 'boolean' }, taught: { type: 'boolean' } } } }));
  return x.true_facts && x.behaves && x.taught ? null : `${said}\n     ${x.why}`;
} })), 4);
waits.sort((a, b) => a - b);
console.log(`first words after ${waits[waits.length >> 1]} ms (median), ${waits.at(-1)} ms (slowest)`);
console.log(`silence before the new explanation: ${gaps.sort((a, b) => a - b).map((x) => Math.max(0, Math.round(x))).join(', ')} ms`);
