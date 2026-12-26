/** The same app for very different people: who the lesson thinks it is for, and what it then teaches. Text only, no pictures. Paid, about $0.10 a case. `npx tsx evals/level.ts [out file] [part of a name]` */
import fs from 'node:fs';
import { claude } from '../server/claude.ts';
import { buildLesson, newLesson } from '../server/lesson.ts';
import { refit, type Asked } from '../server/pitch.ts';
import { suite } from './lib.ts';
import type { Lang } from '../shared/languages.ts';
import type { Pitch } from '../shared/level.ts';

interface Case { name: string; topic: string; lang: Lang; who: string; age: Pitch['age'][]; level: Pitch['level'][]; said?: Asked[] }
const CASES: Case[] = [
  { name: 'an adult asks broadly about shares', topic: 'investing in shares', lang: 'kn', who: 'a 60 year old who asks about shares for the first time, and has run a household and a career', age: ['adult'], level: ['new'] },
  { name: 'the same words from someone with practice', topic: 'investing in shares', lang: 'en', who: 'someone who has invested through funds for ten years and now wants to pick companies', age: ['adult'], level: ['some', 'strong'], said: [{ asked: 'Have you put money in shares before, or is this new to you?', heard: 'I have been doing SIPs for ten years, but I never picked a company myself' }, { asked: 'What would you like to be able to do?', heard: 'choose good companies on my own' }] },
  { name: 'an expert question', topic: 'Why does implied volatility skew steepen before earnings?', lang: 'en', who: 'an options trader', age: ['adult'], level: ['strong'] },
  { name: 'a school student', topic: 'Class 10 light chapter, refraction samjhao, board exam hai', lang: 'hinglish', who: 'a class 10 student with a board exam', age: ['teen'], level: ['new', 'some'] },
  { name: 'a young child', topic: 'main class 2 mein hoon, aasman neela kyun hota hai?', lang: 'hinglish', who: 'a seven year old', age: ['child'], level: ['new'] },
  { name: 'an adult with a practical worry', topic: 'term insurance kaise kaam karta hai', lang: 'hi', who: 'a working parent who has never bought term insurance', age: ['adult'], level: ['new'] },
];
const said: string[] = [];
await suite('level', 0.8, CASES.filter((c) => !process.argv[3] || c.name.includes(process.argv[3])).map((c) => ({ name: c.name, run: async () => {
  const l = newLesson([], c.lang, 'zoya' as never), t0 = Date.now();
  let first = 0, spoke = 0;
  const note = (p: { type: string; step?: { slide?: { lines?: unknown[] } } }) => { if (p.type === 'idea') first ||= Date.now() - t0; if (p.type === 'step' && p.step?.slide?.lines?.length) spoke ||= Date.now() - t0; };
  let given: Pitch | undefined;
  if (c.said) { const r = await refit(c.topic, ['What a share is', 'Two ways to earn'], { subject: 'Investing', level: 'new', age: 'adult', aim: 'Decide whether to buy shares.', sure: false }, c.said); if (!r?.changed) return 'their answers changed nothing'; given = r.pitch; }
  await buildLesson(l, c.topic, note as never, false, given);
  const s = l.steps[0], v = s.slide.kind === 'made' ? s.slide.visual : null, text = `INTRO, spoken ${''}${l.intro.map((x) => x.caption).join(' ')}\nIDEAS (the title is shown; what follows it is an English note for the teacher, never shown or said)\n${l.steps.map((x) => `- ${x.idea}: ${x.about}`).join('\n')}\nFIRST IDEA, spoken ${s.slide.lines.map((x) => x.caption).join(' ')}\nPICTURE (instructions to the artist, never shown) ${v && 'brief' in v ? v.brief : JSON.stringify(v)}\nQUIZ ${s.quiz.ask} ${s.quiz.options.join(' / ')}\nOTHER WAY ${s.again.lines.map((x) => x.caption).join(' ')}`;
  said.push(`## ${c.name}\n${JSON.stringify(l.pitch)}\nfirst idea ${first} ms, first sentence ${spoke} ms\n${text}\n`);
  if (!c.age.includes(l.pitch!.age) || !c.level.includes(l.pitch!.level)) return `taken for ${l.pitch!.level} ${l.pitch!.age}`;
  const j = JSON.parse(await claude('judge', `You judge whether a lesson is pitched right for one person. Be strict. childish: an adult would feel talked down to, for example by nursery or kitchen stand-ins such as pizza slices for a company. too_basic: it spends ideas on what this person surely knows. too_hard: they could not follow it. useful: afterwards they could do or decide something they care about. why: one sentence, with the worst line quoted.`, `THE PERSON: ${c.who}\nTHEY ASKED: ${c.topic}\n\n${text}`, { model: 'claude-sonnet-5-6', schema: { type: 'object', additionalProperties: false, required: ['childish', 'too_basic', 'too_hard', 'useful', 'why'], properties: { childish: { type: 'boolean' }, too_basic: { type: 'boolean' }, too_hard: { type: 'boolean' }, useful: { type: 'boolean' }, why: { type: 'string' } } } } as never));
  said[said.length - 1] += `JUDGE ${JSON.stringify(j)}\n`;
  return (j.childish && !c.age.includes('child')) || j.too_basic || j.too_hard || !j.useful ? JSON.stringify(j) : null;
} })), 6);
if (process.argv[2]) fs.writeFileSync(process.argv[2], said.join('\n'));
