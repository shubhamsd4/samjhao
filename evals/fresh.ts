/** Asking about something new gets a slide of its own. Asking about the slide on screen, a small fact or small talk doesn't. `npx tsx evals/fresh.ts [route]` */
import { reply, wants, type Moment } from '../server/tutor.ts';
import { fixture, suite } from './lib.ts';
const l = fixture('light'), at = (step = 1, stage: Moment['stage'] = 'teach'): Moment => ({ step, stage, line: l.steps[step].slide.lines[1].caption, history: [] });
const law: Moment = { step: 0, stage: 'teach', line: 'Court jhagde ka faisla karta hai.', history: [] }, SEEN = 'Are, ye sab chhodo mujhe, mujhe aap ye batao ki ek Parliament mein kitne seats hote hain? Lok Sabha aur Rajya Sabha mein kya difference hai? Sir, mujhe samjhao aap.';
const yes = ['Rainbow kaise banta hai?', 'Photosynthesis kya hota hai?', 'Yeh chhodo, mujhe black hole ke baare mein batao', 'Can you explain how a camera lens works?', 'Mirror aur lens mein kya difference hai?', 'Inflation kya hoti hai, samjhao', 'Cricket mein ball swing kyun hoti hai?', 'Aankh kaise dekhti hai?', 'World War 2 kaise shuru hua tha?'];
const no = ['Yeh toh samajh nahi aaya', 'Ek example do', 'Light yahan mudti kyun hai?', 'Haan samajh gaya', 'Aap kaise ho?', 'Kya aap mujhe dekh sakte ho?', 'Snell kis desh ka tha?', 'Mujhe lagta hai light glass mein tez ho jaati hai', 'Thoda simple mein batao', 'Boundary matlab?', 'Hindi mein samjhao', 'Aaj mann nahi lag raha', 'France ki capital kya hai?', 'Phir se samjhao', 'Pichhli baat dobara bolo'];
await suite('fresh routing', 0.9, [
  { name: 'the one that was missed', run: async () => { const w = await wants(SEEN, law, 'Sarkar ke teen hisse'); return w.fresh && ['ask', 'steer', 'slides'].includes(w.want) ? null : JSON.stringify(w); } },
  ...yes.map((h) => ({ name: 'new: ' + h, run: async () => { const w = await wants(h, at(), l.steps[1].idea); return (w.fresh && ['ask', 'steer'].includes(w.want)) || w.want === 'slides' ? null : JSON.stringify(w); } })),
  ...no.map((h) => ({ name: 'not new: ' + h, run: async () => { const w = await wants(h, at(), l.steps[1].idea); return w.fresh ? JSON.stringify(w) : null; } })),
], 4);
if (process.argv[2] !== 'route') await suite('fresh slide', 1, ([[SEEN, /543|545|taintalees/, 'teach'], ['Rainbow kaise banta hai?', /./, 'teach'], ['What is the critical angle for glass?', /42/, 'teach'], ['Rainbow kaise banta hai?', /./, 'quiz']] as [string, RegExp, Moment['stage']][]).map(([h, fact, stage], k) => ({ name: `${h.slice(0, 50)} (${stage})`, run: async () => {
  const t = Date.now(), log: string[] = [], x = fixture(k ? 'light' : 'topic');
  if (!k) { x.steps[0].idea = 'Sarkar ke teen hisse'; x.title = 'Parliament aur Judiciary Basics'; }
  const r = await reply(x, k ? at(1, stage) : law, h, (p) => log.push(`${((Date.now() - t) / 1000).toFixed(1)} ${p.part}${p.part === 'line' ? ': ' + p.line.caption : p.part === 'slide' ? `: ${p.slide.title} [${p.slide.visual.type}] ${p.slide.lines.map((y) => y.caption).join(' ')}` : ''}`));
  console.log(`\n${h}\n   ${log.join('\n   ')}`);
  if (r.do !== 'answer') return JSON.stringify(r);
  if (!fact.test(log.join(' '))) return 'wrong fact';
  // Their own page answers the third one, and a quiz is never covered.
  return (k < 2) === r.slides.length > 0 ? null : `${r.slides.length} slides`;
} })), 2);
