/** A question comes only where there is something to use elsewhere, and then it is a real situation. About 30 cents. `npx tsx evals/asks.ts [plan]` */
import { claude } from '../server/claude.ts';
import { outline, writeStep } from '../server/lesson.ts';
import { suite } from './lib.ts';
const TOPICS: [string, number, number][] = [['Elon Musk ki kahani', 1, 2], ['1857 ki kranti', 0, 2], ['Compound interest kaise kaam karta hai', 2, 5], ['Newton ke laws of motion', 2, 5]];
await suite('asks only where it helps', 1, TOPICS.map(([topic, min, max]) => ({ name: topic, run: async () => {
  const o = await outline([], topic, 'hinglish', 'dadi' as never), asks = o.ideas.filter((x) => x.check);
  console.log(`\n${topic}\n${o.ideas.map((x) => `   ${x.check ? 'ASK ' : 'tell'} ${x.title}${x.takeaway ? ` | ${x.takeaway}` : ''}`).join('\n')}`);
  if (asks.some((x) => !x.takeaway)) return 'asks about something with no takeaway';
  if (asks.length < min || asks.length > max) return `${asks.length} questions, expected ${min} to ${max}`;
  if (process.argv[2] === 'plan' || (min !== 1 && topic !== TOPICS[2][0])) return null;
  const i = o.ideas.findIndex((x) => x.check), told = o.ideas.findIndex((x) => !x.check);
  const [s, plain] = await Promise.all([writeStep(o.ideas, i, [], 'hinglish', 'dadi' as never, 'topic', topic), told >= 0 ? writeStep(o.ideas, told, [], 'hinglish', 'dadi' as never, 'topic', topic) : null]);
  console.log(`\n${topic}: ${s.idea}\n   ${s.slide.lines.map((x) => x.caption).join(' ')}\n   Q ${s.quiz.ask}\n   ${s.quiz.options.map((x, k) => (k === s.quiz.answer ? `[${x}]` : x)).join(' / ')}\n   ${s.quiz.right.caption}${plain ? `\n   told: ${plain.slide.lines.map((x) => x.caption).join(' ')}` : ''}`);
  if (plain && (plain.quiz.options.length || plain.explain.mustSay.length)) return 'asked about an idea that is only told';
  const v = JSON.parse(await claude('grade', 'You check a quiz question in a lesson. retold: true if it only retells what was taught with another person, place or object, or asks what someone in the lesson did, so that memory alone answers it. real: true if it puts the learner in a real situation and the principle has to be used. right: true if the marked answer is the only correct one.', `TAUGHT: ${s.slide.lines.map((x) => x.caption).join(' ')}\nPRINCIPLE: ${o.ideas[i].takeaway}\nQUESTION: ${s.quiz.ask}\nOPTIONS: ${s.quiz.options.join(' / ')}\nMARKED: ${s.quiz.options[s.quiz.answer]}`, { model: 'claude-sonnet-5-6' as never, schema: { type: 'object', additionalProperties: false, required: ['retold', 'real', 'right'], properties: { retold: { type: 'boolean' }, real: { type: 'boolean' }, right: { type: 'boolean' } } } }));
  return v.retold || !v.real || !v.right ? JSON.stringify(v) : null;
} })), 4);
