/** How long a lesson becomes for what was asked, and what a wish in the middle of it does. Plans only, nothing is written or drawn. About $0.01 a case.
 * `npx tsx evals/length.ts`. The ranges are wide on purpose: they catch a lesson that is clearly too long or too short. */
import { outline } from '../server/lesson.ts';
import { reshape, steer, type Moment } from '../server/tutor.ts';
import { fixture, suite } from './lib.ts';
import type { Lang } from '../shared/languages.ts';

const ASKED: [string, Lang, number, number][] = [
  ['Resonance kya hai, short mein batao', 'hinglish', 1, 2], ['Resonance', 'hinglish', 2, 4], ['Resonance for JEE, poora padha do', 'hinglish', 4, 8], ['why is the sky blue?', 'en', 1, 3], ['aasman neela kyun hota hai, ek minute mein', 'hinglish', 1, 1],
  ['Explain photosynthesis in 2 slides', 'en', 2, 2], ['प्रकाश संश्लेषण को विस्तार से समझाओ', 'hi', 4, 8], ['quick recap of Newton\'s three laws', 'en', 1, 3], ['bas Pythagoras ka formula aur ek example', 'hinglish', 1, 2], ['term insurance kaise kaam karta hai', 'hinglish', 2, 5],
  ['Teach me Python loops from scratch, I have an interview', 'en', 3, 8], ['What does GDP mean?', 'en', 1, 3], ['kal exam hai, chemical bonding ka poora chapter', 'hinglish', 4, 8], ['TL;DR of the French Revolution', 'en', 1, 3], ['French Revolution', 'en', 3, 6],
  ['main class 2 mein hoon, baarish kaise hoti hai', 'hinglish', 1, 4], ['ஒளிவிலகல் சுருக்கமாக சொல்லுங்கள்', 'ta', 1, 2], ['investing in shares', 'en', 3, 6], ['difference between AC and DC', 'en', 1, 3], ['give me a full 7 part course on compound interest', 'en', 7, 7],
];
const cases = ASKED.map(([topic, lang, min, max]) => ({ name: topic, run: async () => {
  const t0 = Date.now(); let first = 0;
  const o = await outline([], topic, lang, 'meera', () => { first ||= Date.now() - t0; }), n = o.ideas.length;
  console.log(`${String(n).padStart(2)} (${min}-${max})  first idea ${first} ms  ${topic}  →  ${o.ideas.map((x) => x.title).join(' | ')}`);
  return n >= min && n <= max ? null : `${n} ideas, wanted ${min} to ${max}`;
} }));

/** Words said during idea 1 of the light lesson, and how many ideas may be left. `same`: only this idea or the manner changes. */
const l0 = fixture('light'), total = l0.steps.length, left = total - 2;
const SAID: [string, number, number, 'same'?][] = [
  ['Yeh lesson bahut lamba hai, jaldi khatam karo', 0, 1], ['Poore topic ko chhota kar do please', 0, Math.max(1, left - 1)], ['Is topic ko aur detail mein padhao, aur cheezein bhi batao', left + 1, 10], ['Bas ek formula aur ek example, baaki sab chhod do', 1, 2], ['Mera kal exam hai, baaki lesson exam ke hisaab se karo', 1, 10],
  ['Can you add something about rainbows at the end?', left, left + 2], ['Zyada lamba mat bolo, short mein batao', left, left, 'same'], ['Yeh wala thoda detail mein samjhao', left, left, 'same'], ['Cricket ke example se samjhao', left, left, 'same'], ['Ab se English mein padhao', left, left, 'same'],
];
const mid = SAID.map(([heard, min, max, same]) => ({ name: `said: ${heard}`, run: async () => {
  const l = structuredClone(l0); l.steps.forEach((s, i) => { if (i > 1) s.state = 'planned'; });
  const m: Moment = { step: 1, stage: 'teach', line: l.steps[1].slide.lines[1].caption, history: [] }, t0 = Date.now();
  const s = await steer(l, m, heard, () => {}), t1 = Date.now(), anew = await reshape(l, m, s), later = l.steps.slice(2).filter((x) => x.state !== 'dropped');
  console.log(`${later.length} left (was ${left}, wanted ${min}-${max})  ${t1 - t0} + ${Date.now() - t1} ms  now ${s.now}  "${heard}"  rest: ${s.rest || '-'}  →  ${later.map((x) => x.idea).join(' | ')}`);
  if (same && anew) return 'the rest was planned anew';
  if (!same && !s.rest) return 'no change to the rest was seen';
  return later.length >= min && later.length <= max ? null : `${later.length} ideas left`;
} }));
const only = process.argv[2];
if (only !== 'said') await suite('a lesson as long as it needs to be', 0.85, cases, 10);
if (only !== 'asked') await suite('a wish changes the rest of the lesson', 0.85, mid, 10);
