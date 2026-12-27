/** Writes the start page's words, in every language and in each teacher's way of talking, into src/lib/page. Then a second reader checks them.
 *  npx tsx evals/page.ts [language …] */
import fs from 'node:fs';
import { claude, SKETCH } from '../server/claude.ts';
import { language, LANGUAGES } from '../shared/languages.ts';
import { TEACHERS } from '../shared/teachers.ts';
import { SCREEN } from '../src/lib/words.ts';

const str = { type: 'string' }, list = { type: 'array', items: str }, obj = (p: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(p), properties: p });
const old = JSON.parse(fs.readFileSync('src/lib/sample.json', 'utf8'));
/** The page as it is in English. `sample` parts are in the learner's own way of talking. */
const EN = {
  card: 'A teacher you can talk to', lead: 'Just talk. It teaches you live, out loud.', hear: 'Hear them talk', again: 'Hear it again', stop: 'Stop',
  can: ['Stops when you speak', 'You can draw too', 'Remembers you', 'Sees your work', 'Draws as it talks', 'Speaks 12 languages'],
  wait: 'Wait!', cut: 'Wait! Why didn’t the ball fall behind me?',
  bring: 'You bring something to understand', bringSub: 'Tap one to start with it.', question: 'Why does food cook faster in a pressure cooker?',
  rows: ['A question', 'Your PDFs', 'A YouTube video', 'A voice note'],
  more: ['Try “{question}”', 'Up to 5 at once. It teaches from the real pages and shows them.', 'Paste the link. It plays the part it is explaining.', 'A recorded class or a friend’s explanation becomes a lesson.'],
  people: 'You pick a teacher and a language', peopleSub: 'Tap a face to hear them. The rest of this page follows your choice.',
  how: 'You choose how to learn', howSub: 'You get this choice with a PDF or a YouTube video.', ways: ['The teacher teaches', 'Read or watch it yourself'], waysMore: ['It picks out what matters and explains it step by step.', 'Go at your own speed. Select any words, or stop at any frame, and ask about it.'],
  lesson: 'It plans your lesson, then draws as it talks', lessonSub: 'Your question becomes a few small ideas. Keep scrolling to follow the first one.',
  ideas: ['Boiling water gets no hotter', 'Pressure changes the boiling point', 'What steam does in a closed cooker', 'Why 20 degrees more matters so much'], title: 'Boiling water and a bigger flame', labels: old.visual.labels,
  clip: 'It plays a video clip when you need one', clipSub: 'Paste a YouTube link, and the teacher builds the lesson from that video.',
  clips: ['Plays the right part', 'Then explains it', 'Plays it again when you ask'], clipsMore: ['Not the whole video, only the clip for this idea.', 'The teacher draws what the clip showed.', 'Just say it, even in the middle of the lesson.'], clipAsk: 'Show me that clip again.',
  talk: 'You stop it whenever you like', talkSub: 'Just speak, in the middle of a sentence. The teacher stops, answers you, and goes back to the lesson.',
  heard: ['One second, so more gas won’t make my tea faster?', 'I just need a two-minute break.', 'Wait, wait. Where is Bijapur?'],
  quiz: 'It checks that you got it', quizSub: 'This is the question from that same lesson. Try it.',
  ask: 'You are boiling potatoes in an open pot and the water is boiling hard. You want to save gas, but the potatoes must cook just as fast. What do you do?',
  options: ['Keep the flame on full, so the water stays hot', 'Turn the flame down, as long as the water keeps boiling', 'Turn the flame down until the boiling stops'],
  right: 'Even on a low flame, boiling water stays at about 100 degrees, so the potatoes cook just as fast.', wrong: 'You may have thought a bigger flame makes boiling water hotter, but while it boils only the amount of steam changes.',
  next: 'Next time, it remembers you', nextSub: 'Tell your teacher something once and later lessons can use it. You also carry on from the idea you stopped at.',
  told: ['I’m a spin bowler.', 'I play the guitar.', 'I have a physics exam on Monday.'], when: ['Later, in a lesson on why a ball curves', 'Later, in a lesson on why the sky is blue', 'Later, when asked for more on inertia'],
  start: 'Start a lesson', footer: 'Samjhao is an AI teacher and can get things wrong, so check anything important. You can see and delete everything it remembers about you.',
};
const by = obj({ before: str, answer: str, lines: list, said: list, back: { type: 'array', items: obj({ mark: str, rest: str }) } });
const schema = obj({ page: obj(Object.fromEntries(Object.entries(EN).map(([k, v]) => [k, Array.isArray(v) ? list : str]))), by: obj(Object.fromEntries(TEACHERS.map((t) => [t.id, by]))) });

const system = (l: (typeof LANGUAGES)[number]) => `You write the start page of Samjhao, an AI teacher that people in India talk to. Write it in ${l.say}.
HOW TO WRITE
- Say it the way a native speaker really would. Do not translate word for word. Short, plain words. No em dashes. Digits as 0-9.
- ${l.roman ? 'Hinglish in Latin letters, except "cut", "before" and "answer": those are read aloud, so Hindi words there are in Devanagari and English words in Latin letters.' : l.id === 'en' ? 'Simple Indian English.' : `Everything in the ${l.script} script, common English words too (written the way people say them), except AI, PDF, YouTube, Samjhao and {question}. Say "degrees" as a word, without C.`}
- The learner is spoken to as in these texts of the same app: ${JSON.stringify(Object.fromEntries(['ask', 'what', 'tapFace', 'noSound', 'stop', 'explain'].map((k) => [k, (SCREEN[l.id] as any)[k]])))}
PAGE: every text below in this language, the same number of items in each list. "can": at most 22 characters each. "wait": one word shouted to stop someone, at most 8 characters, and "cut" starts with it. "labels": one word each. "told", "heard", "cut", "clipAsk" are the learner speaking. Keep {question} as it is.
BY: the same teaching in the words of each of these five teachers. Keep the facts exactly the same for all five; what changes is how they talk.
${TEACHERS.map((t) => `- ${t.id} (${t.man ? 'a man' : 'a woman'}): ${t.manner}`).join('\n')}
For each teacher:
- before: one sentence of 12 to 18 words that is cut off near its end by the learner and so ends with "…". You are in a train moving at a steady speed and throw a cricket ball straight up; it comes straight back into your hand. The words up to "…" must include that it comes back to the hand.
- answer: the reply to "cut", at most 24 words. The ball was already moving forward at the train's speed, 20 metres a second, and keeps that speed in the air. It never says the ball stops or slows forward.
- lines: 4 sentences of at most 18 words, one per part of a drawing. 1: an open pot of water boils at about 100 degrees. 2: now we turn the flame up under the same boiling water. 3: the thermometer stays at 100, because the extra heat goes into turning water into steam. 4: so at a fixed pressure, extra heat gives more steam and not a higher temperature.
- said: 3 replies of at most 28 words, to the three things in "heard". 1: until it boils, more gas heats the tea faster; once it boils it stays at about 100 degrees, so the leaves do not brew faster. 2: of course, take two minutes, the lesson waits here. 3: Bijapur is an old city in Karnataka in south India, now called Vijayapura; Afzal Khan set out from there with his army (the lesson was about Shivaji).
- back: 3 items for the three things in "told", each showing the teacher using it. mark = the opening words that show it was remembered (3 to 7 words), rest = how the sentence goes on, at most 22 words. 1: in your spin bowling, spin drags the air to one side, so the ball curves the other way. 2: think of wavelength with a guitar string: an open string carries one long wave, a string pressed halfway a shorter one. 3: write this in your exam: inertia is the property by which a body resists any change in its state of rest or motion.`;

const checks = (d: any): string[] => {
  const p = d.page, bad: string[] = [];
  for (const [k, v] of Object.entries(EN)) if (Array.isArray(v) && p[k]?.length !== v.length) bad.push(`page.${k} needs ${v.length} items`);
  p.can.forEach((x: string, i: number) => { if ([...x].length > 26) bad.push(`page.can.${i} is longer than 26 characters: ${x}`); });
  if ([...p.wait].length > 9) bad.push('page.wait is too long');
  if (!p.more[0].includes('{question}')) bad.push('page.more.0 needs {question}');
  for (const t of TEACHERS) { const b = d.by[t.id]; if (b.lines.length !== 4 || b.said.length !== 3 || b.back.length !== 3) bad.push(`by.${t.id} has the wrong number of items`); if (!/(…|\.\.\.)$/.test(b.before.trim())) bad.push(`by.${t.id}.before must end with …`); }
  return bad;
};
const put = (d: any, at: string, text: string) => { const way = at.split('.'), last = way.pop()!; const o = way.reduce((x, k) => x?.[k], d); if (o && typeof o[last] === 'string') { o[last] = text; return true; } return false; };

async function one(id: string) {
  const l = language(id), job = JSON.stringify(EN, null, 1);
  let d: any, bad: string[] = [];
  for (let i = 0; i < 3; i++) {
    // The page and the teachers are written at the same time, because both together can be too long for one answer.
    const again = bad.length ? `\n\nLast time these were wrong, so get them right: ${bad.join('; ')}` : '', half = (k: 'page' | 'by') => claude('page', system(l), `${job}\n\nWrite only "${k}" now.${again}`, { model: SKETCH, effort: 'low', schema: obj({ [k]: schema.properties[k] }) }).then((x) => JSON.parse(x)[k]);
    const [page, all] = await Promise.all([half('page'), half('by')]); d = { page, by: all };
    bad = checks(d); if (!bad.length) break;
  }
  if (bad.length) throw new Error(`${id}: ${bad.join('; ')}`);
  // The two answers that came from real lessons stay as they were said.
  if (id === 'hinglish') { d.by.meera.lines = old.lines; d.page.wait = 'Ruko!'; d.page.cut = 'रुको! Ball पीछे क्यों नहीं गिरी?'; d.page.ideas = old.ideas; d.page.title = old.title; Object.assign(d.page, { ask: old.quiz.ask, options: old.quiz.options, right: old.quiz.right, wrong: old.quiz.wrong, question: 'Pressure cooker mein khana jaldi kyun pakta hai?' }); }
  const fixes = JSON.parse(await claude('page-check', `You are a native editor of ${l.say}, and you know school physics. You are given a page made by: ${system(l)}\n\nFind only real mistakes: wrong grammar or gender, a word nobody uses, a sentence that sounds translated, a wrong fact, a teacher speaking with the wrong gender or out of character, the wrong script. Leave what is fine. Give the path (like page.can.2 or by.rao.back.0.rest) and the full new text. An empty list is a good answer.`, JSON.stringify(d), { effort: 'low', schema: obj({ fixes: { type: 'array', items: obj({ path: str, text: str, why: str }) } }) })).fixes as { path: string; text: string; why: string }[];
  const before = JSON.stringify(d); let n = 0; for (const f of fixes) if (put(d, f.path, f.text)) n++;
  if (checks(d).length) { console.log(id, 'the check broke a rule, so it is left out:', checks(d)); d = JSON.parse(before); n = 0; }
  fs.writeFileSync(`src/lib/page/${id}.json`, JSON.stringify(d, null, 1) + '\n');
  console.log(id, 'ok,', n, 'fixed'); for (const f of fixes.slice(0, 4)) console.log('  ', f.path, '-', f.why.slice(0, 110));
}
const todo = process.argv.length > 2 ? process.argv.slice(2) : LANGUAGES.map((l) => l.id as string);
await Promise.all([0, 1, 2, 3].map(async () => { for (let id; (id = todo.shift());) await one(id).catch((e) => console.log(id, 'FAILED', (e as Error).message.slice(0, 300))); }));
