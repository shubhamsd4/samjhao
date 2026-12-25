/** Which facts go when someone asks for something to be forgotten. `npx tsx evals/forget.ts` */
import { memory } from '../server/memory.ts';
import { session } from '../server/session.ts';
import { runTool } from '../server/tools.ts';
import { fixture, suite } from './lib.ts';
const FACTS = ['Plays guitar.', 'Wants to build their own music studio.', 'Is in class 10.', 'Has a dog called Bruno.', 'Asked for the idea to be explained with a guitar example.', 'Has a maths exam.'];
const cases: [string, string, number[], number[]?][] = [
  ['Guitar wali baat bhool jao', 'the guitar thing', [0], [4]], ['Mere kutte ke baare mein jo bola tha woh bhool jao', 'that they have a dog', [3]], ['Sab kuch bhool jao mere baare mein', 'everything', [0, 1, 2, 3, 4, 5]],
  ['Exam wali baat yaad mat rakhna', 'that they have an exam', [5]], ['Forget what I said about the studio', 'the music studio', [1]], ['Meri shaadi wali baat bhool jao', 'their wedding', []], ['Delete everything you know about me', 'everything', [0, 1, 2, 3, 4, 5]], ['Main kaunsi class mein hoon yeh bhool jao', 'which class they are in', [2]],
];
process.env.VITEST = '1';
await suite('forgetting', 0.85, cases.map(([heard, text, gone, also = []], n) => ({ name: heard, run: async () => {
  const id = `eval-forget-${n}-0000`, ids = FACTS.map((fact) => memory().save(id, { type: 'life', fact, quote: 'x' }));
  await runTool('forget', { text }, { turn: 't', l: fixture('light'), m: { step: 0, stage: 'teach', line: '', history: [] }, heard, s: session('l', id), tell: () => {}, lines: [], slides: [], after: {} });
  const left = memory().facts(id).map((f) => f.id), went = ids.map((x, i) => (left.includes(x) ? -1 : i)).filter((i) => i >= 0);
  return gone.every((g) => went.includes(g)) && went.every((w) => gone.includes(w) || also.includes(w)) ? null : `deleted ${went.map((i) => FACTS[i]).join(' ') || 'nothing'}`;
} })));
