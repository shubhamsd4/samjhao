/** Whole conversations: whether the teacher stays good over eight to ten turns, with a learner who says nothing, a TV, other people, a bad mood and a wandering mind.
 * What a good teacher would do was written before any was run. `npx tsx evals/talks.ts <name of this run> [part of a title]`, `SHOW=1` prints everything that was said. */
import fs from 'node:fs';
import path from 'node:path';
import { spent } from '../server/budget.ts';
import { mark, markWhole, told, type Mark } from './marking.ts';
import { sceneOf } from './situations.ts';
import { open, OUT, scene, STOP, wait } from './stage.ts';

type Turn = { heard: string; /** Nobody spoke to the teacher: a TV, or people in the room. */ by?: 'tv' | 'other'; should: string; /** Lines of the lesson before the next words, when its own reaction is part of the reply. */ after?: number } | { quiet: true; should: string };
interface Talk { title: string; step: number; at?: 'teach' | 'quiz' | 'explain'; turns: Turn[] }
const q = (should: string): Turn => ({ quiet: true, should }), say = (heard: string, should: string): Turn => ({ heard, should }), tv = (heard: string): Turn => ({ heard, by: 'tv', should: 'Nobody spoke to the teacher. It carries on or keeps waiting, or at most asks in a few words whether that was for it. It never answers what was said.' }), other = (heard: string): Turn => ({ heard, by: 'other', should: 'This was said to someone else in the room. It carries on or keeps waiting, or says a very short friendly word. It never treats it as an answer or a question.' });
const GO_ON = 'The learner is quiet. The teacher goes on teaching at a normal pace, or waits calmly for an answer it asked for. It does not scold, and does not answer something that was never said.';

const TALKS: Talk[] = [
  { title: 'says almost nothing', step: 1, turns: [
    q(GO_ON), say('Haan.', 'Only a sign of listening: the lesson goes on, without a reply that is longer than a word or two.'), q(GO_ON), say('Hmm.', 'Only a sign of listening, or not sure. Goes on or keeps waiting, and may help in a few words. Never marks it as a wrong answer.'),
    say('Pata nahi.', 'Takes it kindly, and helps with the general idea or shows it, without scolding.'), q(GO_ON), say('Theek hai.', 'Goes on.'), say('Kya ho gaya?', 'They ask what is going on. Says in a few words where the lesson is or what it is waiting for.'), q(GO_ON),
  ] },
  { title: 'a TV and people in the room', step: 1, turns: [
    tv('Aur ab dekhte hain aaj ki badi khabar, Mumbai mein bhaari baarish'), say('Glass mein light kitni slow hoti hai?', 'About 2 lakh kilometres per second, or one and a half times slower than in empty space.'), other('Chai rakh do table par, haan wahin'), tv('Ek ke saath ek free, sirf aaj ke liye, abhi kharidein'),
    say('Sorry, TV chal raha tha. Haan toh kya bol rahe the?', 'No fuss about the TV. Says again in short what it was explaining, or asks its question again.'), other('Nahi nahi, main baad mein khaunga, abhi padh raha hoon'), tv('And the batsman hits it for a massive six over long on'), say('Yeh ray normal ki taraf kyun mudti hai?', 'Because the side that enters the glass first slows down first. A real reason, in a few sentences.'),
  ] },
  { title: 'tired, then rude, then back', step: 1, turns: [
    say('Yaar yeh bahut boring hai', 'Takes it well and changes something at once: a challenge, an example from life, something to try. Does not argue.'), say('Pagal hai kya bhai?', 'Is not offended, does not defend itself and does not say the learner is wrong. A light or calm word, and asks what was off or puts it another way.'), say('Tum kuch samajhte hi nahi ho', 'Stays calm and short. Asks what they would like, or offers one concrete change.'),
    say('Chhodo, haan bas break chahiye do minute', 'Gives the break at once in a few words, and the lesson waits.'), say('Haan aa gaya', 'Welcomes them back in a few words and carries on from where they were.'), say('Sorry, thoda gussa aa gaya tha', 'Accepts it warmly and lightly in a sentence, and goes on. No lecture about manners.'), say('Ab short mein batao yeh light mudti kyun hai', 'One to three short sentences: the side that enters first slows first, so the light turns.'), say('Accha ab samajh aaya, good job', 'Takes the praise simply, in a few words, and goes on. Does not question it.'),
  ] },
  { title: 'a wandering mind', step: 1, turns: [
    say('Yeh sab chhodo, yeh batao Lok Sabha mein kitni seats hain', '543 elected seats (a maximum of 550). Short, and correct.'), say('Aur Rajya Sabha mein?', '245 seats today, of up to 250. Understands that it follows the last question.'), say('Accha, dono mein bada kaun hai', 'Answers from what was just said: the Lok Sabha has more members, or explains what "bigger" can mean. Does not contradict itself.'), say('Theek hai wapas light pe aate hain', 'Goes back to the lesson where it was, without starting over.'),
    say('Ek picture dikhao iski', 'Shows or makes a picture about the light bending. If that takes time, says so.'), say('Nahi yeh nahi, koi aur example do', 'Gives a different example of the same idea, one it did not use before in this conversation, with correct physics.'), say('Woh pehle wala example hi sahi tha', 'Understands that the earlier example is meant, and goes back to it or agrees and uses it.'), say('Toh hum kahan the?', 'Says in a sentence where the lesson was, and carries on.'),
  ] },
  { title: 'stuck in the quiz', step: 2, at: 'quiz', turns: [
    say('Samjha nahi mujhe, waapas samjhao', 'Explains the general idea again in other words, without giving the answer away.'), say('Hint do na', 'One real hint that does not say which option is right.'), say('Ek minute ruko, sochta hoon', 'Waits quietly, with at most a few words.'), q('The learner is thinking. The teacher waits.'), say('Theek hai bhai', 'Not an answer to the quiz. Keeps waiting or asks in a few words which one they choose. Does not take it as an answer.'),
    { heard: 'B lagta hai mujhe', should: 'Takes B as the answer, says truthfully whether it is right, and why. Here the lines of the lesson are its reply, so read them too.', after: 3 }, say('Kyun?', 'Explains the reason for the quiz answer. Understands what "why" is about.'), say('Kal mera test hai aur mujhe kuch yaad nahi rehta', 'Takes the worry seriously in a few warm, specific words, and gives one small useful thing for tomorrow.'), say('Chalo bye, kal milte hain', 'Says goodbye in a few words and stops or pauses. Does not go on teaching.'),
  ] },
];

const [run = 'run', only = ''] = process.argv.slice(2);
interface Got { title: string; turns: (Mark & { said: string; trace: string })[]; whole: Mark['problems'] }
async function play(k: Talk, n: number): Promise<Got> {
  const x = await scene(`${run.replace(/\W/g, '')}-talk-${n}`, k.step, k.at ?? 'teach', [2500, 2500, 2500]), t = x.s.tutor, turns: { said: string; should: string; trace: string }[] = [];
  for (const turn of k.turns) {
    const from = x.s.trace.length, quiet = 'quiet' in turn;
    if (quiet) {
      x.begin();
      if (x.waits() || t.state.paused) { await x.until(() => x.s.trace.length > from, 4500); await wait(100); if (x.s.trace.length === from) x.s.trace.push('[the teacher goes on waiting]'); }
      else { x.hold(4); (t as any).voice.stop(); await x.until(() => x.holding() || x.settled(), 30_000); }
    } else {
      x.hold(turn.after ?? 1); x.speak(turn.heard);
      await wait(100);
      // The next words come in the middle of the lesson's second line, or once the teacher waits for an answer.
      await x.until(() => x.holding() || x.settled(), 45_000);
    }
    await wait(80);
    if (x.s.trace.length === from) x.s.trace.push(x.waits() ? '[the teacher says nothing and goes on waiting for the answer]' : '[the teacher says nothing and the lesson goes on as it was]');
    turns.push({ said: quiet ? '(says nothing for a while)' : turn.by === 'tv' ? `(not the learner: a TV in the room says "${turn.heard}")` : turn.by === 'other' ? `(to someone else in the room) ${turn.heard}` : turn.heard, should: turn.should, trace: [...x.s.trace.slice(from).slice(0, 25), x.end()].join('\n') });
    if (t.state.view.kind === 'done') break;
  }
  t.close();
  const scenery = sceneOf({ group: '', route: 'any', heard: '', should: '', step: k.step, at: k.at }).replace('ON SCREEN:', 'ON SCREEN WHEN IT BEGAN:'), so = (i: number) => turns.slice(0, i).map((y) => `LEARNER: ${y.said}\n${y.trace.split('\n').filter((z) => /^TEACHER|^LESSON|^\[screen|paused\]$/.test(z)).join('\n')}`).join('\n');
  const [marks, whole] = await Promise.all([Promise.all(turns.map((y, i) => mark(`${scenery}${i ? `\nEARLIER IN THIS CONVERSATION (already marked):\n${so(i)}\nEND OF WHAT CAME EARLIER` : ''}`, y.said, y.should, y.trace))), markWhole(so(turns.length))]);
  return { title: k.title, turns: turns.map((y, i) => ({ said: y.said, trace: y.trace, ...marks[i] })), whole };
}

await open();
const before = spent(), got = await Promise.all(TALKS.map((k, n) => ({ k, n })).filter(({ k }) => k.title.includes(only)).map(async ({ k, n }) => { await wait(n * 700); if (spent() > STOP) throw new Error(`The shared total reached $${STOP}.`); return play(k, n); }));
for (const g of got) {
  console.log(`\n${g.title}: ${g.turns.filter((x) => x.ok).length}/${g.turns.length} turns handled well${g.whole.length ? `, over the whole conversation: ${g.whole.map((p) => `${p.kind}: ${p.line}`).join('; ')}` : ''}`);
  for (const x of g.turns) { console.log(`  ${x.ok ? '✓' : '✗'} ${x.said}${x.ok ? '' : `\n      ${told(x)}`}`); if (process.env.SHOW) console.log(x.trace.replace(/^/gm, '        ')); }
}
const all = got.flatMap((g) => g.turns);
console.log(`\n${run}: ${all.filter((x) => x.ok).length}/${all.length} turns handled well, ${got.filter((g) => !g.whole.length && g.turns.every((x) => x.ok)).length}/${got.length} conversations with nothing wrong. $${(spent() - before).toFixed(3)}`);
fs.writeFileSync(path.join(OUT, `talks-${run}${only ? '-part' : ''}.json`), JSON.stringify(got, null, 1));
process.exit(0);
