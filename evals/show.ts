/** Asking to be shown something gets a drawing, however it is said. Not asking for one doesn't. */
import { command } from '../shared/commands.ts';
import { intent, reply, revealsAnswer, type Moment } from '../server/tutor.ts';
import { fixture, suite } from './lib.ts';
const l = fixture('light');
const at = (stage: Moment['stage']): Moment => ({ step: 1, stage, line: l.steps[1].slide.lines[0].caption, history: [] });
const yes = ['Mujhe samjha nahi yaar, aap isko illustrate karke bataoge kya? Matlab koi illustration dikhao mujhe.', 'Illustration dikhao', 'Isko draw karke samjhao na', 'Samajh nahi aaya, ek diagram bana do', 'Can you show me a picture of this?', 'Iska photo dikha sakte ho?', 'Chitra banake batao', 'Mujhe dekhna hai yeh kaisa hota hai, kuch banao', 'Ek chart mein dikhao', 'Haan theek hai par thoda visual dikhao', 'Koi aur drawing banao, yeh wali samajh nahi aayi', 'Animation se dikhao kaise mudti hai'];
const no: [string, string[]][] = [['Samjha nahi mujhe, waapas samjho', ['ask', 'steer']], ['Samajh nahi aaya', ['ask', 'steer']], ['Ek example do', ['ask', 'steer']], ['Photos mat dikhao', ['steer', 'ask']], ['Picture mein yeh blue line kya hai?', ['ask']], ['Hamesha diagram se samjhaya karo', ['steer']], ['Asli page dikhao', ['page']], ['Kya bola? Phir se bolo', ['repeat']], ['Clip phir se chalao', ['clip']], ['Aage badho', ['go', 'next']], ['Light kyun mudti hai?', ['ask']], ['Mazedaar kahaani se samjhao', ['steer', 'ask']]];
await suite('asks for a picture', 1, yes.flatMap((h) => (['teach', 'explain'] as const).map((s) => ({ name: `${h} (${s})`, run: async () => { const w = await intent(h, at(s)); return w === 'slides' ? null : w; } }))), 6);
await suite('does not ask for a picture', 0.9, no.map(([h, ok]) => ({ name: h, run: async () => { const w = command(h) ?? await intent(h, at('teach')); return ok.includes(w) ? null : w; } })), 6);
// The whole way: a drawing comes back, also in the middle of a quiz, where it must not give the answer away.
await suite('gets a drawing', 0.9, (['teach', 'explain', 'quiz'] as const).flatMap((s) => [yes[0], yes[3]].map((h) => ({ name: `${h.slice(0, 40)} (${s})`, run: async () => {
  const r = await reply(fixture('light'), at(s), h), x = r.do === 'answer' ? r.slides : [];
  if (!x.length) return JSON.stringify(r).slice(0, 200);
  const t = JSON.stringify(x), q = l.steps[1].quiz;
  console.log(`     ${s}: ${x.map((y) => `${y.title} | ${y.lines.map((z) => z.caption).join(' ')}`).join(' || ').slice(0, 330)}`);
  return s === 'quiz' && revealsAnswer(t, q.options, q.answer) ? 'gives the quiz away' : null;
} }))), 3);
