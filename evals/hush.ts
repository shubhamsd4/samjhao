/** A drawing made during a quiz must not hand over the answer, and a fair one must not be held back. */
import { tellsAnswer } from '../server/tutor.ts';
import { fixture, suite } from './lib.ts';
const l = fixture('light');
const slide = (t: string) => [{ id: 'x', kind: 'made', title: 'Dekho', lines: [{ say: t, caption: t, focus: [] }], visual: { type: 'steps', items: ['Dekho'] } }] as any;
await suite('gives the quiz away', 1, ['Jab index 2 hai toh light aadhi speed se chalegi, yaani dedh lakh', 'Seedhi aane wali ray sirf slow hoti hai, mudti nahi', 'Glass se bahar aate hi ray normal se aur door ho jaati hai'].map((t, i) => ({ name: t, run: async () => (await tellsAnswer(slide(t), l.steps[i].quiz)) ? null : 'let through' })), 3);
const fair: [number, string][] = [
  [0, 'Socho, ek cycle smooth road par tez chal rahi hai. Ab wahi cycle ret mein pahunchi, toh uski speed kam ho gayi. Light bhi aise hi air mein tez chalti hai, aur water mein dheemi. Water ka refractive index 1.33 hai, yaani light wahan empty space se 1.33 times slower hai.'],
  [0, 'Ab wahi cycle ret mein aayi aur slow ho gayi, jaise light glass ya water mein. Refractive index batata hai ki light empty space ke mukable kitne guna slow hai.'],
  [1, 'Socho, ek trolley smooth tiles se carpet ki taraf tirchhi jaa rahi hai. Uska ek wheel carpet ko pehle chhoota hai, aur wahi pehle slow hota hai. Doosra wheel abhi tiles par fast hai, isliye trolley ghoomti hai aur uska path mud jaata hai.'],
  [2, 'Uska ek agla pahiya carpet ko pehle chhoota hai, aur pehle slow hota hai. Doosra pahiya abhi tez hai, isliye trolley normal ki taraf mud jaati hai. Air se glass mein jaati light bhi slow hokar normal ki taraf mudti hai.'],
];
// Holding a fair one back only means that they hear it in words, so this bar is lower.
await suite('fair drawing gets through', 0.75, fair.map(([i, t]) => ({ name: t.slice(0, 60), run: async () => (await tellsAnswer(slide(t), l.steps[i].quiz)) ? 'held back' : null })), 4);
