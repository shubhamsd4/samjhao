/** Things learners really say back to a teacher. The tutor has to notice each one and act on it. */
import { claude } from '../server/claude.ts';
import { reply, type Moment } from '../server/tutor.ts';
import { fixture, suite } from './lib.ts';

const light = fixture('light');
const SAID: [string, string][] = [
  ['Nahi, mujhe nahi lagta aisa hota hai', 'takes up the doubt or gives a reason'],
  ['Toh matlab glass mein light slow ho jaati hai, sahi hai na?', 'says whether that is right'],
  ['Mujhe laga tha light hamesha same speed se chalti hai', 'corrects the belief kindly'],
  ['Yeh thoda boring hai', 'reacts and makes it more interesting or concrete at once'],
  ['Zyada lamba mat karo, short mein batao', 'gives a short version at once'],
  ['Ek cricket wala example do', 'gives a cricket example'],
  ['Can you say this in English?', 'says it in English, or mostly English'],
  ['Mere sir ne toh ulta bataya tha', 'takes up the disagreement with a reason'],
  ['Yeh exam mein aata hai kya?', 'answers about exams honestly'],
  ['Main confuse ho gaya', 'explains it again more simply'],
  ['Achha toh isliye pool gehra nahi dikhta!', 'confirms or completes the connection the learner made'],
  ['Refraction ka matlab hi nahi pata mujhe', 'explains the word refraction simply'],
  ['Kyun?', 'gives the reason for what was just said'],
  ['Wahi toh, par speed kam hone se mudti kyun hai', 'explains why slowing down causes bending'],
];
const at = (): Moment => ({ step: 1, stage: 'teach', line: light.steps[1].slide.lines[1].caption, history: [] });

await suite('reacts to what the learner said', 0.9, SAID.map(([heard, should]) => ({
  name: heard,
  run: async () => {
    const r = await reply(light, at(), heard);
    if (r.do !== 'answer') return `no spoken reaction: ${JSON.stringify(r)}`;
    const said = r.slides.length ? `(drew: ${r.slides[0].title}) ${r.slides[0].lines.map((l) => l.caption).join(' ')}` : r.lines.map((l) => l.caption).join(' ');
    const out = JSON.parse(await claude('check', 'You check one moment of a spoken lesson, in Hindi and English mixed. Does the tutor\'s reply clearly react to what this learner said and do what a good teacher should? Be fair but strict: a reply that ignores the learner\'s words, or just goes on teaching, fails.',
      `The tutor was saying: ${at().line}\nThe learner said: ${heard}\nA good reply here: ${should}\nThe tutor replied: ${said}`,
      { eyes: true, schema: { type: 'object', additionalProperties: false, required: ['why', 'ok'], properties: { why: { type: 'string' }, ok: { type: 'boolean' } } } })) as { ok: boolean; why: string };
    return out.ok ? null : `${said}\n      ${out.why}`;
  },
})), 5);
