/** Guess first: the question gives nothing away, and the comparison is true and never marks. `write` also writes four new ideas (about $0.20). `draw` saves two of them, with pictures, as lesson `guess-eval`. */
import fs from 'node:fs';
import path from 'node:path';
import { claude, SKETCH } from '../server/claude.ts';
import { compare, isGuess } from '../server/guess.ts';
import { draw, writeStep } from '../server/lesson.ts';
import type { Lesson, MadeSlide, Step } from '../shared/types.ts';
import { IDEAS, teaching } from './ideas.ts';
import { suite } from './lib.ts';

const bool = { type: 'boolean' };
async function check(text: string, ask: Record<string, string>): Promise<string | null> {
  const x = JSON.parse(await claude('check', 'You check one moment of a spoken lesson, in Hindi and English mixed. Be fair but strict. Judge meaning, not style.', `${text}\n\n${Object.entries(ask).map(([k, v]) => `${k}: ${v}`).join('\n')}`, { model: SKETCH, schema: { type: 'object', additionalProperties: false, required: ['why', ...Object.keys(ask)], properties: { why: { type: 'string' }, ...Object.fromEntries(Object.keys(ask).map((k) => [k, bool])) } } }));
  return Object.keys(ask).every((k) => x[k]) ? null : `${Object.keys(ask).filter((k) => !x[k]).join(', ')}: ${x.why}`;
}
/** Words that mark an answer. "Right" alone can be a direction. */
const MARKS = /\b(galat|wrong|incorrect|correct|mistake|galti|bilkul sahi|sahi (hai|tha|guess|jawab)|shabash|great|well done|almost|close)\b|गलत|ग़लत|शाबाश/i;

const slide = (key: string, ask: string): Lesson => { const l = teaching(key), s = l.steps[1].slide as MadeSlide; s.guess = { before: 2, ask: { say: ask, caption: ask, focus: [] } }; return l; };
const SAID: [string, string, string][] = [
  ['inertia', 'Bus achanak rukegi toh tum kis taraf jaoge?', 'Peeche ki taraf'], ['inertia', 'Bus achanak rukegi toh tum kis taraf jaoge?', 'Aage gir jaunga shayad'],
  ['current', 'Doosre bulb tak kitna current pahunchega?', 'Aadha, kyunki pehle ne kha liya'], ['fractions', 'Aath hisse karne par ek hissa kaisa hoga?', 'Bada hoga kyunki aath bada hai'],
  ['evolution', 'Kuch saal baad kaunse keede zyada dikhenge?', 'Bhoore wale hare ban jayenge'], ['revolt', 'Sipahi kis baat par bhadke honge?', 'Salary kam thi isliye'],
];
await suite('comparing a guess', 0.85, [
  ...SAID.map(([key, ask, heard]) => ({ name: `${key}: ${heard}`, run: async () => {
    const said = (await compare(slide(key, ask), 1, heard, []))?.caption ?? '';
    if (process.env.SHOW) console.log(`${heard} -> ${said}`);
    return MARKS.test(said) ? `marks it: ${said}` : (await check(`FACTS: ${IDEAS[key].about} ${IDEAS[key].lines.join(' ')}\nTHE TUTOR ASKED: ${ask}\nTHE LEARNER GUESSED: ${heard}\nTHE TUTOR SAID: ${said}`, { compares: 'the tutor names what the learner guessed and says how it compares with what really happens', true_facts: 'everything the tutor said is true', kind: 'the tutor neither marks nor praises nor scolds' }))?.concat(` | ${said}`) ?? null;
  } })),
  ...([['Seedhi jaayegi kya?', true], ['Neeche, hai na?', true], ['Inertia ka matlab kya hai?', false], ['Koi hint do na?', false]] as [string, boolean][]).map(([heard, yes]) => ({ name: `"${heard}" is ${yes ? '' : 'not '}a guess`, run: async () => ((await isGuess(slide('inertia', 'Chalti ball kahan jaayegi?'), 1, heard)) === yes ? null : 'taken the other way') })),
], 4);

if (process.argv.includes('write') || process.argv.includes('draw')) {
  const keys = process.argv.includes('draw') ? ['inertia', 'evolution'] : ['inertia', 'fractions', 'evolution', 'revolt'], steps: Step[] = [];
  await suite('stopping before the outcome', 0.75, keys.map((key) => ({ name: key, run: async () => {
    const x = IDEAS[key], s = await writeStep([{ title: x.idea, about: x.about, refs: [], guess_first: true }], 0, [], 'hinglish', 'meera', 'topic', x.subject);
    const m = s.slide as MadeSlide, g = m.guess, v = m.visual;
    steps.push(s);
    if (!g) return key === 'revolt' ? null : 'chose not to ask';
    const before = m.lines.slice(0, g.before - 1).map((l) => l.caption).join(' '), after = m.lines.slice(g.before - 1).map((l) => l.caption).join(' '), labels = v.type === 'diagram' ? v.labels.join(', ') : '';
    console.log(`\n${m.title}\n  ${before}\n  ASK: ${g.ask.caption}\n  THEN: ${after}\n  labels: ${labels}\n  ${v.type === 'diagram' ? v.brief : ''}`);
    return check(`ON SCREEN AND SAID BEFORE THE QUESTION\nTitle: ${m.title}\n${before}\nQUESTION: ${g.ask.caption}\n\nSHOWN AND SAID AFTER THE GUESS: ${after}\nFACTS: ${x.about}`, { hidden: 'what comes before the question, and the question itself, do not tell the learner the answer', guessable: 'the question can be answered in a few words or with a simple drawing, without knowing the subject', answered: 'what comes after shows the answer to that question, and it is true' });
  } })), 4);
  if (process.argv.includes('draw')) {
    const l = { ...teaching('inertia'), id: 'guess-eval', title: 'Guess first', steps: steps.map((s, i) => { s.id = `g${i}`; s.slide.id = `s-g${i}`; s.again.id = `a-g${i}`; delete s.quiz.picture; return s; }) };
    await Promise.all(steps.map((s) => draw(s.slide as MadeSlide)));
    fs.writeFileSync(path.join(import.meta.dirname, '../.data/lessons/guess-eval.json'), JSON.stringify(l));
    console.log('saved lesson guess-eval');
  }
}
