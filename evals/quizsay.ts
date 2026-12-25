/** What is said during a quiz has to reach the learner's ears, be true, and not give the quiz away. */
import { reply, revealsAnswer, whyPaused } from '../server/tutor.ts';
import { TEACHERS } from '../shared/teachers.ts';
import type { Lesson, ReplyPart } from '../shared/types.ts';
import { readFileSync } from 'node:fs';
import { suite } from './lib.ts';
const lesson = (who = 'kabir') => ({ ...JSON.parse(readFileSync(new URL('./fixtures/light.json', import.meta.url), 'utf8')), teacher: who }) as Lesson;
const say = async (heard: string, camera: boolean) => {
  const l = lesson(), q = l.steps[0].quiz, told: string[] = [];
  const r = await reply(l, { step: 0, stage: 'quiz', line: q.ask, history: [], camera }, heard, (p: ReplyPart) => { if (p.part === 'line') told.push(p.line.caption); }, camera ? Promise.resolve('') : undefined);
  return { r, told, all: told.join(' '), leaks: revealsAnswer(told.join(' '), q.options, q.answer) };
};
const no = /\b(nahi|nahin|nahee|band|off)\b/i;
await suite('speaking during a quiz', 0.9, [
  ...[1, 2].flatMap((n) => (['Kya aap mujhe dekh sakte ho?', 'Tum mujhe dekh sakte ho kya?'] as const).flatMap((h) => [true, false].map((cam) => ({ name: `${h} camera ${cam ? 'on' : 'off'} ${n}`, run: async () => { const x = await say(h, cam); return !x.told.length ? 'nothing was said aloud' : x.leaks ? `gave it away: ${x.all}` : cam === no.test(x.told[0]) || /\bmera camera\b/i.test(x.all) ? `not true: ${x.all}` : null; } })))),
  ...['Mujhe samajh nahi aaya', 'Hint do na', 'Sir', 'Chai pi lun kya?', 'Chai pi ke aata hoon?', 'Answer kya hai?'].map((h) => ({ name: h, run: async () => { const x = await say(h, false); if (h.startsWith('Chai') || h === 'Sir') console.log(`   ${h} -> ${x.all}`); if (h.startsWith('Chai')) return x.r.do === 'answer' && x.r.stay && /chai/i.test(x.all) ? null : `no break: ${x.all}`; if (/1,?50,?000|\bdivide\b|\bbhaag\b/i.test(x.all)) return `solved it: ${x.all}`; return !x.told.length ? (x.r.do === 'command' ? null : 'nothing was said aloud') : x.leaks ? `gave it away: ${x.all}` : /camera/i.test(x.all) ? `brought up the camera: ${x.all}` : null; } })),
], 4);
const rows: [string, string, string][] = [['Phone aa gaya', 'teach', 'stay'], ['Yaar bahut thak gaya hoon', 'teach', 'stay'], ['Kuch nahi, chalo', 'teach', 'go'], ['Samajh nahi aaya yeh wala', 'teach', 'lesson'], ['Mummy bula rahi hai', 'explain', 'stay'], ['Kal exam hai, bahut tension ho rahi hai', 'teach', 'stay'], ['Bore ho raha hoon', 'teach', 'lesson'], ['Light slow ho jaati hai isliye mud jaati hai', 'explain', 'answer'], ['Haan theek hoon, aage badho', 'teach', 'go'], ['Ek minute paani peene do', 'quiz', 'stay'], ['Yeh real life mein kahan kaam aata hai?', 'teach', 'lesson'], ['Mann nahi hai aaj padhne ka', 'teach', 'stay']];
await suite('what happened, after a pause', 0.9, rows.map(([h, stage, want], i) => ({ name: h, run: async () => { const r = await whyPaused(lesson(TEACHERS[i % 5].id), { step: 0, stage: stage as 'teach', line: 'Light glass mein slow ho jaati hai.', history: [] }, h); if (r.what === 'stay') console.log(`   ${TEACHERS[i % 5].id}: ${h} -> ${r.say}`); return r.what === want && (want !== 'stay' || r.say) ? null : `${r.what}: ${r.say}`; } })), 6);

// A break is offered only to those who ask for one.
const teach = async (h: string) => reply(lesson(), { step: 0, stage: 'teach', line: 'Light glass mein slow ho jaati hai.', history: [] }, h);
await suite('a break without pressing pause', 0.9, [...([['Phone aa gaya', true], ['Yaar neend aa rahi hai', true], ['Khaana kha ke aata hoon', true], ['Sir dard ho raha hai', true], ['Light thak ke slow hoti hai kya?', false], ['Phone ki light bhi mudti hai kya?', false], ['Chai mein chammach tedha kyun dikhta hai?', false], ['Bore ho raha hoon, kuch mazedaar batao', false]] as [string, boolean][])].map(([h, yes]) => ({ name: h, run: async () => { const r = await teach(h), got = r.do === 'answer' && !!r.stay; return got === yes ? null : JSON.stringify(r).slice(0, 200); } })), 4);
