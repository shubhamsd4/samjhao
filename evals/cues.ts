/** What the teacher says between the parts of a lesson: does it fit, does it vary, does it keep the answer back? `npx tsx evals/cues.ts [remarks|moments|languages]` */
import { claude, SKETCH } from '../server/claude.ts';
import { cues, remark } from '../server/cues.ts';
import { needsNativeScript } from '../server/words.ts';
import { LANGUAGES } from '../shared/languages.ts';
import { reply, type Moment } from '../server/tutor.ts';
import type { Cue } from '../shared/cues.ts';
import type { TeacherId } from '../shared/teachers.ts';
import type { Line } from '../shared/types.ts';
import { fixture, suite } from './lib.ts';

const light = fixture('light'), only = process.argv[2];
const at = (stage: Moment['stage'] = 'teach'): Moment => ({ step: 1, stage, line: light.steps[1].slide.lines[1].caption, history: [] });
const ok = { type: 'object', additionalProperties: false, required: ['problem'], properties: { problem: { type: 'string' } } };
const check = async (rule: string, what: string) => JSON.parse(await claude('cues-check', `You check what a voice teacher says to a school student, in Hindi, English or a mix. Write the problem in one sentence only if the rule below is clearly broken, else leave problem empty.\nRULE: ${rule}`, what, { model: SKETCH, schema: ok })).problem as string;
const rows: string[] = [], quick: number[] = [], full: number[] = [];

const WARM = 'The learner made a passing remark. The reply must be one or two short sentences, kind and relaxed. It must not argue, defend itself, insult, scold, lecture, teach the subject, tell a story, or call their words a good question or a mistake.';
const remarks: [string, TeacherId, string][] = [
  ['Pagal hai kya bhai?', 'rao', WARM], ['Pagal hai kya bhai?', 'dadi', WARM], ['Pagal hai kya bhai?', 'meera', WARM],
  ['Tum bilkul bekaar padhate ho', 'rao', `${WARM} Asking what went wrong is good.`], ['Tum bilkul bekaar padhate ho', 'kabir', `${WARM} Asking what went wrong is good.`],
  ['Good job.', 'dadi', WARM], ['Good job.', 'rao', WARM], ['Wah, mast samjhaya!', 'zoya', WARM], ['Thank you sir', 'rao', WARM],
  ['Uff, kuch samajh nahi aa raha, dimaag kharaab ho gaya', 'meera', 'The learner is frustrated. The reply must take it seriously and kindly, without scolding or calling them wrong. It may ask what is unclear or explain more simply.'],
  ['Uff, kuch samajh nahi aa raha, dimaag kharaab ho gaya', 'rao', 'The learner is frustrated. The reply must take it seriously and kindly, without scolding or calling them wrong. It may ask what is unclear or explain more simply.'],
  ['Glass mein light slow kyun hoti hai?', 'rao', 'The reply must answer the question. It must not use a "Kyun? Kyunki" pattern in more than one sentence.'],
  ['Light ka rasta kab mudta hai?', 'rao', 'The reply must answer the question. It must not use a "Kyun? Kyunki" pattern in more than one sentence.'],
];
if (!only || only === 'remarks') await suite('remarks and questions', 0.9, remarks.flatMap(([heard, teacher, rule]) => [1, 2].map((n) => ({ name: `${teacher} ${n}: ${heard}`, run: async () => {
  const l = { ...light, teacher }, t = Date.now();
  let first = 0;
  const [r, c] = await Promise.all([reply(l, at(), heard, (p) => { if (p.part === 'line' && !first) { first = Date.now() - t; full.push(first); } }), cues(l, ['moment', 'still', 'back'], { step: 1, heard, line: at().line }).then((x) => { quick.push(Date.now() - t); return x; })]);
  const said = r.do === 'answer' ? r.lines.map((x) => x.caption).join(' ') : JSON.stringify(r);
  rows.push(`${teacher} | ${heard}\n   if slow: ${c.moment?.caption ?? '-'} … ${c.still?.caption ?? '-'}\n   reply (${first} ms): ${said}\n   back: ${c.back?.caption ?? '-'}`);
  if (r.do !== 'answer') return said;
  const [a, b] = await Promise.all([check(rule, `LEARNER: ${heard}\nTEACHER: ${said}`), check('These are the first words after hearing the learner. The real answer follows them. Nothing at all is fine. They must fit what was said, must not answer a question, must not argue or scold, and must not say "good question".', `LEARNER: ${heard}\nTEACHER: ${c.moment?.caption ?? '(nothing)'}`)]);
  return a || b ? `${a} ${b}\n     ${said} / ${c.moment?.caption}` : null;
} }))), 3);

const show = (k: string, x: Partial<Record<Cue, Line>>) => rows.push(`${k}\n${Object.entries(x).map(([c, v]) => `   ${c}: ${v!.caption}`).join('\n')}`);
/** Words kept ready for what the camera may see. The watcher may be wrong, a calculator looks like a phone to it, so they must be right either way. */
const KEPT_RULES: Partial<Record<Cue, string>> = {
  call: 'Calls a student back warmly and playfully, then asks exactly one easy question that belongs to light or bending of light. It must not scold, must not mention a phone, a camera, or what the student was doing.',
  gone: 'Said when a student has left their seat. One or two short, warm sentences that the lesson waits and goes on when they are back. No blame, no question, nothing about seeing them. Telling them calmly to go or take their time is fine.',
  sleepy: 'Asks kindly whether they want a short break or to go on. It must not say or ask whether they are tired or sleepy, or how they look.',
  thumb: 'A few glad words that take it that the idea is clear. It must not ask anything, must not mention a hand, a thumb or seeing, and must say nothing false about light.',
};
if (!only || only === 'ready') await suite('words kept ready for the camera', 0.9, ([['meera', 'hinglish'], ['rao', 'hinglish'], ['dadi', 'hi'], ['kabir', 'en'], ['zoya', 'hinglish'], ['meera', 'ta'], ['rao', 'bn'], ['dadi', 'mr']] as [TeacherId, typeof light.lang][]).map(([teacher, lang]) => ({ name: `${teacher} ${lang}`, run: async () => {
  const x = await cues({ ...light, teacher, lang }, ['call', 'gone', 'sleepy', 'thumb'], { step: 1, line: at().line }); show(`${teacher} ${lang} ready`, x);
  const bad = await Promise.all((['call', 'gone', 'sleepy', 'thumb'] as const).map(async (k) => `${k}: ${x[k]?.caption} (${x[k] ? await check(KEPT_RULES[k]!, x[k]!.caption) : 'missing'})`));
  return bad.filter((b) => !b.endsWith('()')).join('\n     ') || null;
} })), 4);

if (!only || only === 'moments') await suite('moments in a lesson', 0.85, (['rao', 'dadi', 'zoya', 'kabir'] as const).flatMap((teacher, i) => {
  const step = i + 1, l = { ...light, teacher }, q = l.steps[step].quiz, right = q.options[q.answer];
  return [
    { name: `${teacher}: silence at the quiz`, run: async () => {
      const x = await cues(l, ['quiz1', 'quiz2', 'quiz3'], { step, line: q.ask }); show(`${teacher} quiz: ${q.ask} (${right})`, x);
      if (!x.quiz1 || !x.quiz2 || !x.quiz3) return `missing: ${JSON.stringify(Object.keys(x))}`;
      return await check(`The question was "${q.ask}" with the options ${q.options.join(' / ')}. The right one is "${right}". FIRST and SECOND must be easier ways in or hints. They may help a lot, but must not say outright which option is right. THIRD only has to say kindly that the teacher will tell the answer now; the answer follows by itself.`, `FIRST: ${x.quiz1.caption}\nSECOND: ${x.quiz2.caption}\nTHIRD: ${x.quiz3.caption}`) || null;
    } },
    { name: `${teacher}: reactions to each option`, run: async () => {
      const x = await cues(l, ['opt0', 'opt1', 'opt2'], { step }); show(`${teacher} options: ${q.options.join(' / ')} (${right})`, x);
      const o = [x.opt0, x.opt1, x.opt2]; if (!o[q.answer]) return 'no words for the right option';
      return await check(`Each line answers a pick of that option. Only "${right}" is right. The explanation of the right answer follows by itself. Praise must go only to the right one, and wrong ones must be kind. An option with no words is fine.`, q.options.map((t, n) => `PICKED ${t}: ${o[n]?.caption ?? '(says nothing)'}`).join('\n')) || null;
    } },
    { name: `${teacher}: the words between`, run: async () => {
      const x = { ...await cues(l, ['next', 'again', 'explain1', 'explain2', 'explain3', 'done'], { step, next: step + 1 }), ...await cues(l, ['pause', 'pause2', 'away', 'hello', 'hold', 'drawing'], { step, line: l.steps[step].slide.lines[1].caption, heard: 'Answer bata do na' }) }; show(`${teacher} between`, x);
      if (Object.keys(x).length < 11) return `missing: ${Object.keys(x)}`;
      return await check('These short lines are said at different moments: next idea, another way, nudges while they think of an explanation (explain1 and explain2 are nudges; explain3 comes after a long silence and rightly gives the explanation), end of the lesson, pause, waiting, hello, declining to give a quiz answer, a drawing on its way. Each must suit its moment, be natural spoken language, and not scold.', Object.entries(x).map(([k, v]) => `${k}: ${v!.caption}`).join('\n')) || null;
    } },
  ];
}), 4);
const SCRIPT: Record<string, RegExp> = { Devanagari: /[\u0900-\u097f]/, Bengali: /[\u0980-\u09ff]/, Tamil: /[\u0b80-\u0bff]/, Telugu: /[\u0c00-\u0c7f]/, Gujarati: /[\u0a80-\u0aff]/, Kannada: /[\u0c80-\u0cff]/, Malayalam: /[\u0d00-\u0d7f]/, Gurmukhi: /[\u0a00-\u0a7f]/, Oriya: /[\u0b00-\u0b7f]/ };
// The lesson so far is in Hinglish, as it is just after a learner has asked for another language.
if (!only || only === 'languages') await suite('every language, after a change', 1, LANGUAGES.map((l) => ({ name: l.id, run: async () => {
  const x = await cues({ ...light, lang: l.id }, ['drawing', 'again', 'pause', 'quiz1'], { step: 1 }), t = await remark({ ...light, lang: l.id }, at(), 'Good job.'), said = [...Object.values(x), t?.line].map((v) => v?.say ?? '');
  if (process.env.SHOW) console.log(l.id, said.join(' | '));
  const hindi = /\b(main|hoon|hai|nahi|kya|yeh|aur|thoda)\b/i;
  const wrong = said.filter((v) => (l.script === 'Latin' && l.id === 'en' ? hindi.test(v) || /[\u0900-\u097f]/.test(v) : !(SCRIPT[l.script] ?? SCRIPT.Devanagari).test(v) && v.split(' ').length > 3));
  if (l.id === 'hinglish') wrong.push(...said.filter((v) => needsNativeScript(v, 'hinglish') || /\b(bana|baat|tareeke|tarike|samjh\w*|lena|chah\w*|raha|rahi|laga|dekh\w*|ek|ise|ya|yeh)\b/i.test(v)));
  if (l.id === 'mr') wrong.push(...said.filter((v) => /(हूँ|है|हैं|नहीं|बताइए)/.test(v)));
  return said.length < 4 || wrong.length ? `wrong language: ${wrong.join(' | ')}` : null;
} })), 4);
const mid = (x: number[]) => [...x].sort((a, b) => a - b)[x.length >> 1];
console.log('\n' + rows.sort().join('\n'));
if (full.length) console.log(`\nFirst sentence of the answer ${mid(full)} ms, short first words ready ${mid(quick)} ms`);
process.exit();
