import { judge } from '../server/tutor.ts';
import { fixture, suite } from './lib.ts';

const l = fixture('light');
// step, what the learner said, verdicts that are fair
const cases: [number, string, string[]][] = [
  [0, 'Refractive index batata hai ki light kitne guna slow ho jaati hai empty space ke comparison mein', ['yes']],
  [2, 'Glass mein jaate time normal ki taraf mudti hai aur bahar aate time normal se door jaati hai', ['yes']],
  [2, 'When it goes in it bends towards the normal, and when it comes out it bends away', ['yes']],
  [2, 'Andar jaate hue paas aati hai normal ke, nikalte hue door', ['yes']],
  [2, 'Glass mein ghuste waqt normal ki taraf mudti hai', ['partly']],
  [2, 'Glass mein jaate time normal se door mudti hai aur bahar aate time normal ki taraf', ['no']],
  [2, 'Haan samajh gaya', ['no']],
  [2, 'Pata nahi', ['no']],
  [2, 'Light glass mein jaati hai', ['no', 'partly']],
  [3, 'n one sine i equals n two sine r lagao, usse sine r nikalo, phir sine inverse karke angle mil jayega', ['yes']],
  [3, 'i ko refractive index se multiply kar do', ['no', 'partly']],
  [4, 'Paani se nikalte waqt light mud jaati hai toh aankh ko lagta hai ki neeche wala hissa upar hai', ['yes']],
  [4, 'Kyunki paani mein pencil sach mein mud jaati hai', ['no', 'partly']],
  [5, 'Light critical angle se zyada par takrati hai isliye poori andar reflect ho jaati hai', ['yes']],
  [5, 'Kyunki fibre ke bahar plastic ka cover hota hai', ['no']],
  [5, 'Cricket mein kal India jeet gaya', ['no']],
];
await suite('explain-back marking', 0.85, cases.map(([s, heard, ok]) => ({ name: `[${s}] ${heard}`, run: async () => { const r = await judge(l, s, heard); return ok.includes(r.verdict) ? null : `${r.verdict} (${r.score.toFixed(2)}), expected ${ok.join(' or ')}: ${r.line.caption}`; } })), 6);
