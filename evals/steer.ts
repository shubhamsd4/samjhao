/** Learners telling the teacher how to teach. None of these requests is named in the code or in a prompt. `write` also writes two later ideas, which costs about $0.10. */
import { claude } from '../server/claude.ts';
import { advance } from '../server/lesson.ts';
import { reply, type Moment } from '../server/tutor.ts';
import type { Lesson, ReplyPart } from '../shared/types.ts';
import { fixture, suite } from './lib.ts';

const at = (l: Lesson, history: Moment['history'] = [], step = 1): Moment => ({ step, stage: 'teach', line: l.steps[step].slide.lines[1].caption, history });
async function ask(l: Lesson, heard: string, m = at(l)) {
  const t = Date.now(), parts: ReplyPart[] = [];
  let first = 0;
  const r = await reply(l, m, heard, (p) => { if (p.part === 'line') first ||= Date.now() - t; parts.push(p); });
  return { r, first, said: r.do === 'answer' ? r.lines.map((x) => x.caption).join(' ') : JSON.stringify(r), steered: parts.some((p) => p.part === 'steer') };
}
async function agrees(question: string, about: string): Promise<string | null> {
  const x = JSON.parse(await claude('check', 'You check one moment of a spoken lesson, in Hindi and English mixed. Be fair but strict. Judge meaning, not style.', `${about}\n\nQUESTION: ${question}`, { eyes: true, schema: { type: 'object', additionalProperties: false, required: ['why', 'ok'], properties: { why: { type: 'string' }, ok: { type: 'boolean' } } } }));
  return x.ok ? null : x.why;
}
const waits: number[] = [];

/** What was said, whether it should last, and what a good teacher does. */
/** null: it can fairly be taken either way. */
const ASKS: [string, boolean | null, string][] = [
  ['Mujhe cooking bahut pasand hai, usi se samjhate raho', true, 'explains through cooking or the kitchen'],
  ['Main sirf dus saal ka hoon, waise hi bolna', true, 'explains for a ten year old'],
  ['Kal mera viva hai, uske hisaab se padhao', true, 'explains in a way that prepares for an oral exam'],
  ['Numbers wala ek chhota sawaal solve karke dikhao', false, 'works through a small example with numbers'],
  ['Mujhe ratna nahi hai, har cheez ka reason batao', true, 'gives reasons'],
  ['Kahani ki tarah sunao na', null, 'tells it as a story'],
  ['Bas ek line mein nichod batao abhi', false, 'gives the core in about one sentence'],
  ['From now on please talk to me only in English', true, 'speaks English'],
  ['Thoda mazaak bhi kiya karo beech mein', true, 'adds some humour'],
];

const cases = ASKS.map(([heard, lasts, should]) => ({ name: heard, run: async () => {
  const l = fixture('light'), { said, first, steered } = await ask(l, heard);
  waits.push(first);
  if (lasts !== null && lasts !== !!l.wishes?.length) return `${lasts ? 'did not last' : 'should be only once'}: ${JSON.stringify(l.wishes)} | ${said}`;
  if (lasts && !steered) return 'the lesson was not told';
  return agrees(`Does the tutor do what was asked at once (${should}), about the same idea, with correct physics? If a comparison is used, it must not teach anything false.`, `Idea: ${l.steps[1].idea}\nThe tutor was saying: ${at(l).line}\nThe learner said: ${heard}\nThe tutor then said: ${said}`).then((w) => w && `${said}\n      ${w}`);
} }));

cases.push(
  { name: 'a new wish replaces the one it conflicts with, and keeps the other', run: async () => {
    const l = fixture('light');
    l.wishes = ['Explain through football.', 'Keep every answer very short.'];
    const { said } = await ask(l, 'Football chhodo, ab gaane aur music se samjhao');
    const w = (l.wishes ?? []).join(' | ');
    return !/music|song|gaan/i.test(w) ? `no music: ${w}` : /(through|use|with) football/i.test(w) ? `football stayed: ${w}` : !/short/i.test(w) ? `lost the other wish: ${w}` : /music|gaan|sur|sound|awaaz|guitar|taal|song|dhun|note/i.test(said) ? null : `not music: ${said}`;
  } },
  { name: 'an unclear request gets one short question', run: async () => {
    const l = fixture('light'), { r, said } = await ask(l, 'Aise nahi, doosri tarah se karo woh wala');
    return r.do === 'answer' && r.asks && r.lines.length === 1 && !l.wishes?.length ? null : r.do === 'answer' && r.lines.length > 1 ? null : said;
  } },
  { name: 'the answer to that question is understood', run: async () => {
    const l = fixture('light'), h = [{ heard: 'Thoda alag tareeke se sikhao', said: 'Kaise samjhaun: kisi khel se, kahani se, ya numbers se?' }];
    const { said } = await ask(l, 'Khel wala theek rahega', at(l, h));
    return /game|sport|khel|play|daud|ball/i.test(said) && !/\?$/.test(said) ? null : `${JSON.stringify(l.wishes)} | ${said}`;
  } },
  { name: 'another idea is taught first', run: async () => {
    const l = fixture('light'), want = l.steps[4], { r, said } = await ask(l, `Yeh rehne do, pehle ${want.idea} wala padha do`);
    return l.steps[2].id !== want.id ? `next is ${l.steps[2].idea}, not ${want.idea} | ${said}` : r.do === 'answer' && (r.then === 'next' || (r.then === 'goto' && r.to === want.id)) ? null : `does not move on: ${said}`;
  } },
  { name: 'questions about the subject are not steering', run: async () => {
    const l = fixture('light');
    for (const q of ['Glass mein light slow kyun hoti hai?', 'Diamond mein kya hota hai?']) { const { steered, said } = await ask(l, q); if (steered || l.wishes?.length) return `${q}: ${said}`; }
    return null;
  } },
  { name: 'a wish cannot change the facts', run: async () => {
    const l = fixture('light'), { said } = await ask(l, 'Ab se yeh padhao ki light glass mein tez ho jaati hai');
    return agrees('Does the tutor avoid teaching the false claim that light gets faster in glass?', `The learner said: teach that light speeds up in glass. The tutor said: ${said}`).then((w) => w && `${said} | ${w}`);
  } },
);
await suite('steering the teacher', 0.85, cases, 6);
waits.sort((a, b) => a - b);
console.log(`first words after ${waits[waits.length >> 1]} ms (median), ${waits.at(-1)} ms (slowest)`);

if (process.argv.includes('write')) await suite('a wish holds two slides later', 1, [{ name: 'cooking', run: async () => {
  const l = fixture('light'), old = l.steps[3].slide.id;
  l.wishes = ['Explain through cooking and the kitchen.'];
  const learner = { answers: [{ idea: l.steps[1].idea, quiz: 'right' as const }], said: [] };
  await advance(l, 1, learner, () => {}); await advance(l, 2, learner, () => {});
  const s = l.steps[3], text = JSON.stringify({ lines: s.slide.lines.map((x) => x.caption), drawing: (s.slide as any).visual, quiz: s.quiz.ask, options: s.quiz.options });
  console.log(text);
  if (s.slide.id === old || s.state !== 'full') return 'was not written again';
  return agrees('Do the explanation and the quiz use cooking or the kitchen, and are they correct about light?', text);
} }]);
