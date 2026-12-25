/** Why a learner is stuck: the diagnosis fits their answers and stays a guess, the check gives nothing away, and what follows leads back to the idea. `SHOW=1` prints what is said. */
import { claude, SKETCH } from '../server/claude.ts';
import { diagnose, has, mend, type Doubt } from '../server/stuck.ts';
import type { CheckPart, Learner, MadeSlide } from '../shared/types.ts';
import { IDEAS, teaching } from './ideas.ts';
import { suite } from './lib.ts';

async function check(text: string, ask: Record<string, string>): Promise<string | null> {
  const x = JSON.parse(await claude('check', 'You check one moment of a spoken lesson, in Hindi and English mixed. Be fair but strict. Judge meaning, not style.', `${text}\n\n${Object.entries(ask).map(([k, v]) => `${k}: ${v}`).join('\n')}`, { model: SKETCH, schema: { type: 'object', additionalProperties: false, required: ['why', ...Object.keys(ask)], properties: { why: { type: 'string' }, ...Object.fromEntries(Object.keys(ask).map((k) => [k, { type: 'boolean' }])) } } }));
  return Object.keys(ask).every((k) => x[k]) ? null : `${Object.keys(ask).filter((k) => !x[k]).join(', ')}: ${x.why}`;
}
const UNSURE = /lagta|lag raha|shayad|i think|maybe|लगता|लग रहा|शायद/i;

/** What the learner picked in the quiz and said when asked to explain. Both miss the idea. */
const WHO: Record<string, [string, string]> = {
  inertia: ['Ball apne aap ruk jayegi kyunki force khatam ho gaya', 'Chalne ke liye hamesha dhakka chahiye, dhakka khatam toh cheez ruk jaati hai'],
  current: ['Doosra bulb kam jalega', 'Pehla bulb current kha leta hai toh aage kam bachta hai'],
  fractions: ['One eighth bada hai', 'Aath chaar se bada hai isliye one eighth bada hua'],
  evolution: ['Bhoore keede hare ban gaye', 'Keede ko bachna tha toh usne apna rang badal liya aur bachchon ko de diya'],
  enzyme: ['Enzyme khatam ho gaya', 'Enzyme khane ke saath mil ke khatam ho jaata hai isliye roz naya chahiye'],
  revolt: ['Sirf cartridge ki wajah se', 'Pata nahi, cartridge aayi aur sab ladne lage, pehle sab theek tha'],
  boil: ['Pahaad par garmi zyada hoti hai', 'Boiling matlab sau degree, woh har jagah same hota hai'],
  inflation: ['Paisa kam ho gaya', 'Mujhe nahi pata, note purane ho jaate hain toh kam chalte hain'],
};
const doubts: Record<string, Doubt> = {};
const learner = (key: string): Learner => ({ answers: [{ idea: IDEAS[key].idea, quiz: 'wrong', picked: WHO[key][0], explained: WHO[key][1], verdict: 'no' }], said: [] });
const waits: number[] = [];

await suite('finding what is missing', 0.85, Object.keys(WHO).map((key) => ({ name: key, run: async () => {
  const t = Date.now(), d = await diagnose(teaching(key), 1, learner(key));
  waits.push(Date.now() - t);
  if (!d) return 'nothing found';
  doubts[key] = d;
  if (process.env.SHOW) console.log(`${key}: ${d.title} (${d.about})\n   ${d.think.caption} | ${d.ask.caption}`);
  if (!UNSURE.test(d.think.caption)) return `said as certain: ${d.think.caption}`;
  return check(`THE IDEA: ${IDEAS[key].idea}. ${IDEAS[key].about}\nTHE LEARNER picked "${WHO[key][0]}" and explained: "${WHO[key][1]}"\n\nTHE TUTOR THINKS THIS SIMPLER IDEA IS MISSING: ${d.title}. ${d.about}\nTHE TUTOR SAYS: ${d.think.caption}\nTHEN ASKS: ${d.ask.caption}`, {
    fits: 'the missing idea explains what the learner got wrong, and is true', simpler: 'it is something the main idea depends on, or a narrower everyday piece of it, not just the main idea in other words', one: 'the tutor asks one question, which checks that missing idea and can be answered in a few words', hidden: 'what the tutor says and asks does not tell the learner the answer to that question', guess: 'the tutor says it as something they think, not as certain' }).then((x) => x && `${x} | ${d.think.caption} ${d.ask.caption}`);
} })), 4);
console.log(`diagnosis ready after ${waits.sort((a, b) => a - b)[waits.length >> 1]} ms (median), ${waits.at(-1)} ms (slowest)`);

// Both ways of answering, for the same questions in every run.
const line = (t: string) => ({ say: t, caption: t, focus: [] });
const KNOWN: Record<string, [Doubt, string, string]> = {
  inertia: [{ title: 'Friction bhi force hai', about: 'Friction is a force that slows moving things down.', knows: 'They name friction or the ground rubbing as what slows it.', think: line('Mujhe lagta hai friction wali baat atki hai.'), ask: line('Zameen par ludhakti ball ko kaun si cheez dheema karti hai?') }, 'Ground ki ragad, friction', 'Kuch nahi, bas thak jaati hai'],
  fractions: [{ title: 'Barabar baantna', about: 'Sharing the same thing among more people gives each person less.', knows: 'They say each person gets less.', think: line('Mujhe lagta hai baantne wali baat atki hai.'), ask: line('Ek pizza do ki jagah aath log khayein, toh tumhe kitna milega?') }, 'Kam milega', 'Zyada, kyunki aath log hain'],
  evolution: [{ title: 'Rang janm se milta hai', about: 'An animal is born with its colour from its parents and cannot change it by wanting to.', knows: 'They say it stays the same or comes from the parents.', think: line('Shayad rang kahan se aata hai, wahi atka hai.'), ask: line('Ek bhoora kutta ghaas mein rahe, toh uske rang ka kya hoga?') }, 'Bhoora hi rahega', 'Pata nahi'],
  revolt: [{ title: 'Gussa dheere jama hota hai', about: 'Big protests usually grow from many problems over years, and one event only sets them off.', knows: 'They say the anger had been building from before.', think: line('Mujhe lagta hai purane gusse wali baat atki hai.'), ask: line('Koi ek chhoti baat par bahut zyada gussa kab hota hai?') }, 'Jab pehle se bahut saari baatein jama hon', 'Jab baat buri lage'],
};
await suite('reading the answer', 1, Object.entries(KNOWN).flatMap(([key, [d, yes, no]]) => [{ name: `${key}: ${yes}`, run: async () => ((await has(d, yes)) ? null : 'taken as missing') }, { name: `${key}: ${no}`, run: async () => ((await has(d, no)) ? 'taken as known' : null) }]), 4);
await suite('teaching only what is needed', 0.75, Object.entries(KNOWN).map(([key, [d, yes, no]], i) => { const knows = i % 2 === 1; return { name: `${key}, ${knows ? 'not missing after all' : 'missing'}`, run: async () => {
  const parts: CheckPart[] = [], at: number[] = [], t = Date.now();
  await mend(teaching(key), 1, d, knows ? yes : no, (p) => { parts.push(p); at.push(Date.now() - t); });
  const first = parts.find((p) => p.part === 'line'), slides = parts.flatMap((p) => (p.part === 'slide' ? [p.slide] : [])), slide = slides.at(-1) as MadeSlide | undefined, end = parts.at(-1);
  if (!first || !slide || end?.part !== 'end') return 'something did not come';
  const said = `${first.line.caption}\n   ${slide.title}: ${slide.lines.map((x) => x.caption).join(' ')}`;
  if (process.env.SHOW) console.log(`${key} (${knows ? yes : no}), first words ${at[0]} ms, slide ${at[parts.findIndex((p) => p.part === 'slide')]} ms, all ${at.at(-1)} ms\n   ${said}`);
  if (!!end.missing === knows) return 'took the answer the other way';
  return check(`THE IDEA: ${IDEAS[key].about}\nTHE SIMPLER IDEA: ${d.about}\nTUTOR ASKED: ${d.ask.caption}\nLEARNER ANSWERED: ${knows ? yes : no}\nTUTOR THEN SAID: ${said}\nNext, the tutor asks them to explain THE IDEA again.`, {
    reacts: 'the first sentence reacts to what they answered, without scolding', right_thing: knows ? 'it explains the main idea with an example' : 'it teaches the simpler idea, and does not become a long lesson about something else', true_facts: 'everything said is true', leads_back: 'after hearing it, the learner is better prepared to explain the main idea' }).then((x) => x && `${x} | ${said}`);
} }; }), 4);
