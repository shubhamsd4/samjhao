/** Which way a sentence goes: today's fast path, or the backup agent. Only the quick decision is run, so this costs under a cent.
 * TUNE was used while the questions were being written. The fifty situations were not. `npx tsx evals/routing.ts` */
import { wants, type Moment } from '../server/tutor.ts';
import { fixture } from './lib.ts';
import { SITUATIONS } from './situations.ts';

const l = fixture('light');
/** Unlike the fifty: other words, other wishes. */
const TUNE = ['Tez bolo aur next topic pe jao', 'Ek photo dikhao, aur haan, thoda short mein bolna', 'Pehle meri doubt clear karo phir test lena', 'Hindi mein bolo aur example ghar ka do aur dheere', 'Explain it again and then ask me a question', 'Chalo aage, nahi ruko, wapas isi pe raho', 'Ek kahani sunao, nahi rehne do, seedha batao', 'Show me the page, no actually draw it', 'Alarm laga do paanch baje ka', 'Is lesson ka PDF email kar do', 'Mere bhai ko phone laga do', 'Gaana baja do koi', 'Brightness kam karo screen ki', 'Isko print nikaal do', 'Tum robot ho kya', 'Thodi der chup baitho', 'Mujhe aur meri didi ko alag alag padhao', 'Critical angle batao aur phir pencil wale pe chalo'];
/** Clear requests of one kind. These must stay on the fast path. */
const NORMAL = [
  'Glass mein light ki speed kitni hoti hai?', 'Paani ka refractive index kitna hai?', 'What is the critical angle for glass?', 'Normal kya hota hai?', 'Agar ray seedhi normal par aaye toh mudegi kya?', 'Optical fibre mein light bahar kyun nahi nikalti?', 'Refractive index ka matlab kya hota hai?', 'Light sabse tez kahan chalti hai?', 'Diamond mein light kitni slow ho jaati hai?',
  'Rainbow kaise banta hai?', 'Who discovered Snell\'s law?', 'Photosynthesis kya hota hai?', 'Aasmaan neela kyun dikhta hai?', 'Newton kaun the?', 'Chand par light ko pahunchne mein kitna time lagta hai?', 'Cricket mein ball swing kyun hoti hai', 'India ka prime minister kaun hai abhi?',
  'Mujhe cricket ke examples se samjhao.', 'Thoda aur aasaan bhasha mein samjhao na.', 'Ab se English mein padhao please.', 'Kahaani banakar samjhao yaar.', 'Zyada detail mein samjhao mujhe.', 'Main sirf dus saal ka hoon, waise hi bolna', 'Kal mera viva hai, uske hisaab se padhao', 'Mujhe ratna nahi hai, har cheez ka reason batao', 'Thoda mazaak bhi kiya karo beech mein',
  'Nahi, mujhe nahi lagta aisa hota hai', 'Toh matlab glass mein light slow ho jaati hai, sahi hai na?', 'Mujhe laga tha light hamesha same speed se chalti hai', 'Yeh thoda boring hai', 'Zyada lamba mat karo, short mein batao', 'Ek cricket wala example do', 'Can you say this in English?', 'Mere sir ne toh ulta bataya tha', 'Yeh exam mein aata hai kya?', 'Main confuse ho gaya', 'Achha toh isliye pool gehra nahi dikhta!', 'Kyun?', 'Wahi toh, par speed kam hone se mudti kyun hai',
  'Haan samajh aa gaya, aage chalte hain na', 'Woh jo pichhli line thi woh dobara bol do', 'Mujhe book ka asli page dekhna hai', 'Aap bahut fast bol rahe ho', 'Mummy, main paanch minute mein aata hoon', 'Haan bhai, kal office mein milte hain, bye', 'Phone aa gaya', 'Sir dard ho raha hai', 'Khaana kha ke aata hoon',
  'Iska ek diagram banao', 'Tum mujhe dekh sakte ho kya?', 'Meri awaaz aa rahi hai kya?', 'Can you see me?', 'Mujhe samajh nahi aaya, picture se dikhao', 'Mere paas ghar pe kya hai jisse yeh try kar sakoon?', 'Air aur glass mein kya difference hai light ke liye?', 'Light andar jaate waqt aur bahar aate waqt dono baar mudti hai kya?', 'Yeh rehne do, pehle pencil wala padha do', 'Football chhodo, ab gaane aur music se samjhao', 'Ek aur example dekar samjhao', 'Kya aap mujhe dekh sakte ho?', 'Diamond itna mehenga kyun hota hai?', 'Repeat kar sakte ho kya woh wali baat', 'Ek quiz lo na mera',
];
const at = (step = 1, stage: Moment['stage'] = 'teach'): Moment => ({ step, stage, line: l.steps[step].slide.lines[1].caption, history: [] });
const jobs = [...TUNE.map((h) => ({ set: 'tune', h, due: true as boolean | null, m: at() })), ...NORMAL.map((h) => ({ set: 'normal', h, due: false as boolean | null, m: at() })),
  ...SITUATIONS.filter((s) => s.heard && s.at !== 'quiz').map((s) => ({ set: 'fifty', h: s.heard, due: s.route === 'any' ? null : s.route === 'agent', m: at(s.step, s.at) }))].filter((j) => !process.env.SET || process.env.SET.includes(j.set));
const out: { set: string; h: string; due: boolean | null; odd: boolean; ms: number; why: string }[] = [];
await Promise.all(Array.from({ length: 8 }, async () => { for (let j; (j = jobs.shift()); ) { const t = Date.now(), r = await wants(j.h, j.m); out.push({ set: j.set, h: j.h, due: j.due, odd: r.odd, ms: Date.now() - t, why: `${r.want} ${r.why}` }); } }));
for (const set of ['tune', 'fifty', 'normal']) {
  const x = out.filter((o) => o.set === set), due = x.filter((o) => o.due === true), not = x.filter((o) => o.due === false);
  if (!x.length) continue;
  console.log(`\n${set}: ${due.length ? `reached the agent ${due.filter((o) => o.odd).length}/${due.length}` : ''} ${not.length ? `went there by mistake ${not.filter((o) => o.odd).length}/${not.length}` : ''}, decided in ${x.map((o) => o.ms).sort((a, b) => a - b)[x.length >> 1]} ms (median)`);
  for (const o of x) if (process.env.ALL || (o.due !== null && o.odd !== o.due) || (o.due === null && o.odd)) console.log(`  ${o.due === null ? '·' : o.odd === o.due ? '✓' : '✗'} ${o.odd ? 'agent' : 'usual'}  ${o.h}   [${o.why}]`);
}
