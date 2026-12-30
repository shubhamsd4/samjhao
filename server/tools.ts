/**
 * Everything a teacher can do, in one format, and the one place where it is carried out.
 * The teachers only name a tool. Code checks that it exists, that it is possible at this moment, that its input is right,
 * and that there is money and time left; then it runs it and writes down what happened.
 */
import { z } from 'zod';
import { hasClaude } from './claude.ts';
import { showBody } from './body.ts';
import { moveScene, noteScene, sceneNow } from './film.ts';
import { BODIES, bodyFor } from '../shared/play/bodies.ts';
import { LIMIT, spent } from './budget.ts';
import { activity } from './home.ts';
import { describe } from './look.ts';
import { prism } from './sarvam.ts';
import { searchWeb } from './web.ts';
import { memory, wordsOf } from './memory.ts';
import { factText } from './context.ts';
import { keepFacts } from './student.ts';
import { accounts } from './accounts.ts';
import { skillText } from './pitch.ts';
import { reshape, reply, makeSlides, steer, tellsAnswer, givesAway, type Moment } from './tutor.ts';
import { forScreen, forVoice } from './words.ts';
import { voiceRules, manner } from './lesson.ts';
import { turnTo } from './tongue.ts';
import { language, type Lang } from '../shared/languages.ts';
import { noteText } from './notes.ts';
import { forgetSessions, trace, type Session } from './session.ts';
import { step } from './smith.ts';
import { FACT_TYPES } from '../shared/student.ts';
import type { Lesson, Line, MadeSlide, Reply, ReplyPart } from '../shared/types.ts';

/** What a tool needs to know about the reply it is part of. */
export interface Hand {
  turn: string; l: Lesson; m: Moment; heard: string; s: Session;
  tell: (p: ReplyPart) => void;
  lines: Line[]; slides: MadeSlide[];
  /** Where the lesson goes afterwards. */
  after: { then?: 'next' | 'quiz' | 'repeat' | 'goto' | 'pick'; to?: string; stay?: boolean; command?: 'go' | 'next' | 'repeat' | 'slower' | 'faster' | 'page' | 'clip'; aside?: boolean; answer?: boolean; chat?: boolean };
}
export interface Result { ok: boolean; text: string; /** Nothing more is needed. */ stop?: boolean }
type Shape = z.ZodType<any>;
export interface Tool {
  name: string;
  /** Quick tools are done at once by the fast teacher. Slow ones are the deep teacher's. */
  speed: 'quick' | 'slow';
  about: string;
  /** How the fast teacher writes its input after the name, or nothing. */
  takes: '' | 'text' | 'idea' | 'option';
  input: Shape;
  /** Seconds before it is given up. */
  limit: number;
  /** Whether it costs money, so it needs some to be left. */
  paid?: boolean;
  /** The words have to wait for what it finds out. */
  first?: boolean;
  /** Only for the deep teacher, or only for work nobody waits for. */
  deep?: boolean; quiet?: boolean;
  can: (h: Pick<Hand, 'l' | 'm'>) => boolean;
  run: (h: Hand, input: any) => Promise<Result> | Result;
}

const none = z.object({}), words = z.object({ text: z.string().trim().min(1).max(1500) }), idea = z.object({ idea: z.number().int().min(0).max(60) });
const ok = (text = 'Done.'): Result => ({ ok: true, text }), no = (text: string): Result => ({ ok: false, text });
const always = () => true, waitingFor = (m: Moment) => ['quiz', 'guess', 'explain', 'check'].includes(m.stage);
const open = (l: Lesson, m: Moment, n: number) => n !== m.step && !!l.steps[n] && !['dropped', 'known'].includes(l.steps[n].state);
const lineOf = (t: string, l: Lesson): Line => { const say = forVoice(t.trim(), l.lang); return { say, caption: forScreen(say, l.lang), focus: [] }; };
/** During a quiz nothing is said that settles it. */
export async function speak(h: Hand, text: string): Promise<boolean> {
  const q = h.m.stage === 'quiz' ? h.l.steps[h.m.step]?.quiz : null, line = lineOf(text, h.l);
  if (!/[\p{L}\p{M}\p{N}]{2}/u.test(line.say) || (q && await givesAway(line.caption, q, true))) return false;
  h.lines.push(line); h.tell({ part: 'line', line });
  return true;
}
const took = (h: Hand, r: Reply): Result => { if (r.do !== 'answer' || !(r.lines.length || r.slides.length)) return no('It did not work out.'); h.lines.push(...r.lines); h.slides.push(...r.slides); return ok(`Shown and said: ${[...r.lines.map((x) => x.caption), ...r.slides.map((s) => s.title)].join(' ').slice(0, 500)}`); };
const steered = (h: Hand) => h.tell({ part: 'steer', wishes: h.l.wishes ?? [], steps: h.l.steps, lang: h.l.lang, title: h.l.title });
async function draw(h: Hand, ask: string): Promise<Result> {
  const q = h.m.stage === 'quiz' ? h.l.steps[h.m.step]?.quiz : null;
  h.tell({ part: 'making' });
  const slides = await makeSlides(h.l, h.m, ask, (slide) => { if (!q) h.tell({ part: 'slide', slide }); }, h.lines.at(-1)?.caption ?? '');
  // In a quiz the picture is looked at before it is shown.
  if (q && slides.length && await tellsAnswer(slides, q)) return no('The picture would have given the quiz away, so it was not shown. Help in words, with another everyday example.');
  if (q) slides.forEach((slide) => h.tell({ part: 'slide', slide }));
  h.slides.push(...slides);
  slides.forEach((s) => { if (s.visual.type === 'diagram' && s.visual.film) noteScene(h.l, h.m.step, s); });
  return slides.length ? ok(`Shown and explained: ${slides.map((s) => s.title).join('; ')}`) : no('No picture came out.');
}

export const TOOLS: Tool[] = [
  // ---- Quick: where the lesson goes. Only one of these, and it is done last.
  { name: 'next', speed: 'quick', takes: '', limit: 1, input: none, can: ({ m }) => m.stage !== 'done', about: 'go on in the lesson ("aage badho", "tum aage jao", "next"). During an explanation its short quiz question comes now, and the next idea after that, so never promise the next idea at once', run: (h) => { h.after.then = 'next'; return ok(); } },
  { name: 'go_to', speed: 'quick', takes: 'idea', limit: 1, input: idea, can: ({ l, m }) => l.steps.some((_, i) => open(l, m, i)), about: 'leave this idea and teach another one now. Its number from the list of ideas', run: (h, i) => { if (!open(h.l, h.m, i.idea)) return no('That idea cannot be taught now.'); h.after.then = 'goto'; h.after.to = h.l.steps[i.idea].id; return ok(); } },
  { name: 'quiz', speed: 'quick', takes: '', limit: 1, input: none, can: ({ m }) => ['teach', 'again'].includes(m.stage) && m.picked === undefined, about: 'ask the quiz question about the idea on screen now', run: (h) => { h.after.then = 'quiz'; return ok(); } },
  { name: 'repeat', speed: 'quick', takes: '', limit: 1, input: none, can: always, about: 'say the interrupted sentence again, because they did not hear it. Not for someone who did not understand', run: (h) => { h.after.then = 'repeat'; return ok(); } },
  { name: 'pick', speed: 'quick', takes: 'option', limit: 1, input: z.object({ option: z.enum(['A', 'B', 'C']) }), can: ({ m }) => m.stage === 'quiz', about: 'their answer to the quiz on screen: A, B or C', run: (h, i) => { h.after.then = 'pick'; h.after.to = i.option; return ok(); } },
  { name: 'their_answer', speed: 'quick', takes: '', limit: 1, input: none, can: ({ m }) => ['guess', 'explain', 'check'].includes(m.stage), about: 'what they said is their answer to the question you are waiting on', run: (h) => { h.after.answer = true; return ok(); } },
  { name: 'pause', speed: 'quick', takes: '', limit: 1, input: none, can: always, about: 'stop the whole lesson until they speak again: they are going away, need a break, want quiet, or are done for today. Not when they also ask or want something', run: (h) => { h.after.stay = true; return ok(); } },
  { name: 'carry_on', speed: 'quick', takes: '', limit: 1, input: none, can: always, about: 'they only agree or want you to continue from where you were, and nothing has to be said', run: (h) => { h.after.command = 'go'; return ok(); } },
  { name: 'ignore', speed: 'quick', takes: '', limit: 1, input: none, can: always, about: 'their words were clearly not meant for you: talk with someone else in the room or on the phone, a TV, or a meaningless scrap. Then write no SAY line. Never for a question, an answer, "yaar", "bhai", or a complaint to you', run: (h) => { h.after.aside = true; return ok(); } },
  { name: 'just_talk', speed: 'quick', takes: '', limit: 1, input: none, can: always, about: 'your SAY line only answers a remark, a greeting, a joke, thanks, or something they told you about themselves, so the lesson goes on right after it', run: (h) => { h.after.chat = true; return ok(); } },
  // ---- Quick: small changes on the way.
  { name: 'slower', speed: 'quick', takes: '', limit: 1, input: none, can: always, about: 'speak more slowly from now on', run: (h) => { h.tell({ part: 'do', act: 'slower' }); return ok(); } },
  { name: 'faster', speed: 'quick', takes: '', limit: 1, input: none, can: always, about: 'speak faster from now on', run: (h) => { h.tell({ part: 'do', act: 'faster' }); return ok(); } },
  { name: 'show_page', speed: 'quick', takes: '', limit: 1, input: none, can: ({ l, m }) => l.kind === 'pdf' && !!l.steps[m.step]?.slide?.cite?.page, about: 'show the page of the book this idea is from', run: (h) => { h.tell({ part: 'do', act: 'page' }); return ok(); } },
  { name: 'show_clip', speed: 'quick', takes: '', limit: 1, input: none, can: ({ l }) => l.kind === 'video', about: 'play the part of the video this idea is from', run: (h) => { h.tell({ part: 'do', act: 'clip' }); return ok(); } },
  // ---- Quick: memory. What comes back is read before anything is said.
  { name: 'read_memory', speed: 'quick', takes: '', limit: 2, input: z.object({}).loose(), first: true, can: always, about: 'look up everything you know about them, when they ask what you know or remember about them, or refer to something you do not have here', run: (h) => { const f = memory().facts(h.s.student), k = memory().skills(h.s.student), name = accounts().callName(h.s.student); return ok(f.length || k.length || name ? `Everything you know about them:\n${[...(name ? [`Their name is ${name}, from their Google account.`] : []), ...f.map(factText), ...k.map((x) => skillText(x))].map((x) => `- ${x}`).join('\n')}\nThey can see and delete all of it under "What I know about you" on the home screen.` : 'You know nothing about them yet.'); } },
  { name: 'look_closer', speed: 'quick', takes: '', limit: 6, paid: true, input: z.object({}).loose(), first: true, can: ({ m }) => !!m.camera && hasClaude(), about: 'look through their camera at what they are showing or have written, before you answer', run: async (h) => {
    if (!h.s.frame) return no('There is no picture right now. Ask them to hold it up to the camera.');
    const t = await describe(h.l, h.s.frame, h.heard);
    return ok(t ? `You see: ${t}` : 'Nothing is being shown. Ask them to hold it up, closer to the camera.');
  } },
  { name: 'forget', speed: 'quick', takes: 'text', limit: 7, paid: true, input: words, first: true, can: always, about: 'delete something you know about them, when they ask you to forget it. What they want forgotten, or "everything"', run: forget },
  // ---- Slow: the deep teacher's.
  { name: 'draw', speed: 'slow', takes: 'text', limit: 60, paid: true, input: words, can: always, about: 'make a new picture, diagram, chart or slide and explain it. What it should show, in full, and in which language if they said so', run: (h, i) => draw(h, i.text) },
  { name: 'show_model', speed: 'slow', takes: 'text', limit: 20, paid: true, input: words, can: ({ m }) => hasClaude() && !waitingFor(m), about: `show a real 3D model and move it yourself: turn it to any side or angle, open it or pull it apart, light a part up, hide parts and bring them back, make it go faster or slower, run it in slow motion, have it make a movement and show what works in it. You have: ${Object.keys(BODIES).join(', ')}. Always this and never draw for a question or a wish about one of these. What to show or change, in full`, run: async (h, i) => {
    const b = bodyFor(`${i.text} ${h.heard}`) ?? (h.l.model ? BODIES[h.l.model] : null) ?? bodyFor(`${h.l.steps[h.m.step]?.idea ?? ''} ${h.l.title} ${h.l.topic ?? ''}`);
    if (!b) return no('There is no 3D model of that. Use draw.');
    const slide = await showBody(h.l, b, i.text, h.m.line, h.lines.at(-1)?.caption ?? '');
    if (!slide) return no('The model could not show that.');
    h.tell({ part: 'slide', slide }); h.slides.push(slide); return ok(`Shown and explained: ${slide.lines.map((x) => x.caption).join(' ')}`);
  } },
  { name: 'move_scene', speed: 'slow', takes: 'text', limit: 20, paid: true, input: words, can: ({ l, m }) => hasClaude() && !waitingFor(m) && !!sceneNow(l, m.step), about: 'change the living scene on screen yourself and explain what happens: more or less of something in it, faster, start it again, what if there were none. Always this and never draw when the wish is about what is already in the scene. What to change, in full', run: async (h, i) => {
    const on = sceneNow(h.l, h.m.step), slide = on && await moveScene(h.l, h.m.step, on, i.text, h.m.line, h.lines.at(-1)?.caption ?? '');
    if (!slide) return no('The scene on screen cannot show that. Use draw.');
    h.tell({ part: 'slide', slide }); h.slides.push(slide); return ok(`Shown and explained: ${slide.lines.map((x) => x.caption).join(' ')}`);
  } },
  { name: 'find_photo', speed: 'slow', takes: 'text', limit: 60, paid: true, input: words, can: () => hasClaude(), about: 'find a real photo of a real person, place, animal or thing and explain it. What it should show', run: (h, i) => draw(h, `Show a real photo of this, not a drawing: ${i.text}`) },
  { name: 'web_search', speed: 'slow', takes: 'text', limit: 25, paid: true, input: words, can: ({ m }) => hasClaude() && !waitingFor(m), about: 'look up a fact that changes or is recent: news, prices, scores, who holds an office now. The full question, with nothing about the learner in it', run: search },
  { name: 'teach_again', speed: 'slow', takes: 'text', limit: 40, paid: true, input: words, can: ({ l, m }) => !!l.steps[m.step] && !waitingFor(m), about: 'teach the idea on screen again in another way. How, in one English sentence, such as "with a cricket example" or "much shorter". Only for the idea on screen', run: async (h, i) => took(h, await reply(h.l, { ...h.m, paused: undefined, doing: undefined, redo: i.text }, h.heard, h.tell)) },
  { name: 'change_plan', speed: 'slow', takes: 'text', limit: 30, paid: true, input: words, can: ({ l }) => l.steps.length > 0, about: 'change how you teach, for good or only this once, or what the rest of the lesson holds: language, kind of examples, level, order, leaving something out, making the lesson shorter, longer or deeper, only certain things, or for another purpose. The full wish in one English sentence, with "only this once" in it if that is what they said; then never tell them it is from now on. If they want another language, what you SAY is already in that language. It is heard at once, so do not add teach_again', run: change },
  { name: 'try_at_home', speed: 'slow', takes: 'text', limit: 30, paid: true, input: words, can: ({ m }) => m.stage !== 'quiz' && hasClaude(), about: 'find something safe they can try with their own hands. What they asked for', run: async (h, i) => { const a = await activity(h.l, h.m.step, i.text); if (!a) return no('Nothing safe and simple fits this.'); h.lines.push(...a.lines); h.tell({ part: 'home', activity: a }); return ok(`Shown: ${a.title}`); } },
  { name: 'say', speed: 'slow', deep: true, takes: 'text', limit: 8, input: words, can: always, about: 'say one or two short sentences to the learner, for a part of their wish that no other tool covers, or to say plainly that something did not work', run: async (h, i) => (await speak(h, i.text)) ? ok('Said.') : no('That would give the quiz away, so it was not said.') },
  { name: 'save_memory', speed: 'slow', deep: true, quiet: true, takes: 'text', limit: 15, paid: true, can: always, about: 'keep facts about the learner for later lessons. Every fact is checked against what they really said',
    input: z.object({ facts: z.array(z.object({ type: z.enum(FACT_TYPES), fact: z.string().min(3).max(200), quote: z.string().min(1).max(300).describe('their own words, copied exactly'), days: z.number().int().min(-30).max(400).optional().describe('for a plan: how many days from today it is'), replaces: z.number().int().optional().describe('the number of the known fact it takes the place of') })).max(8) }),
    run: async (h, i) => { const r = await keepFacts(h.s.student, i.facts, undefined, undefined, h.l.teacher); return ok(`Kept ${r.kept.length}.${r.left.length ? ` Left out: ${r.left.join('; ')}` : ''}`); } },
  { name: 'write_profile', speed: 'slow', deep: true, quiet: true, takes: 'text', limit: 5, can: always, about: 'write the short summary every teacher sees first: at most 45 plain English words on who they are as a learner and what works for them. Only from known facts', input: z.object({ text: z.string().trim().max(500) }), run: (h, i) => { memory().setProfile(h.s.student, i.text); return ok(); } },
];
export const toolOf = (name: string) => TOOLS.find((t) => t.name === name);
/** The tools that can be used right now. */
export const possible = (h: Pick<Hand, 'l' | 'm'>) => TOOLS.filter((t) => t.can(h));
/** These say where the lesson goes, so there is at most one, and it comes last. */
export const MOVES = ['next', 'go_to', 'quiz', 'repeat', 'pick', 'their_answer', 'pause', 'carry_on', 'ignore'];

/** Carries out one tool. It never throws, except when the money is used up: a teacher is told what went wrong and can try something else. */
export const runTool = (name: string, input: unknown, h: Hand): Promise<Result> => step(name, { kind: 'tool', in: { input } }, async (end) => {
  const r = await carryOut(name, input, h);
  end.out = { text: r.text, ok: r.ok };
  if (!r.ok && !toolOf(name)?.quiet) end.bad = r.text || 'It did not work.';
  return r;
});
async function carryOut(name: string, input: unknown, h: Hand): Promise<Result> {
  const at = Date.now(), t = toolOf(name);
  const over = (r: Result, why = r.text) => { trace({ turn: h.turn, lesson: h.l.id, who: 'tool', what: name, ok: r.ok, ms: Date.now() - at, ...(r.ok || t?.quiet ? {} : { more: why.slice(0, 200) }) }); return r; };
  if (!t) return over(no(`There is no tool called ${name}.`));
  if (!t.can(h)) return over(no(`${name} is not possible at this moment.`));
  const parsed = t.input.safeParse(input);
  if (!parsed.success) return over(no(`The input for ${name} is not right: ${parsed.error.issues.map((x) => `${x.path.join('.')} ${x.message}`).join('; ')}`));
  if (t.paid && spent() + 0.02 > LIMIT) return over(no('There is no money left for this today.'));
  let timer: ReturnType<typeof setTimeout> | undefined;
  // What a tool still finds after its time is up may not break into whatever is happening by then.
  let late = false;
  const mine: Hand = { ...h, tell: (p) => { if (!late) h.tell(p); } };
  try {
    return over(await Promise.race([Promise.resolve(t.run(mine, parsed.data)), new Promise<Result>((r) => { timer = setTimeout(() => { late = true; r(no(`${name} took too long.`)); }, t.limit * 1000); })]));
  } catch (e) {
    late = true;
    if ((e as Error).name === 'BudgetError') { over(no('no money left')); throw e; }
    console.error(`tool ${name}:`, (e as Error).message);
    return over(no(`${name} did not work.`), (e as Error).message);
  } finally { clearTimeout(timer); }
}

async function forget(h: Hand, i: { text: string }): Promise<Result> {
  const facts = memory().facts(h.s.student).slice(0, 30), skills = memory().skills(h.s.student).slice(0, 15), notes = memory().notes(h.s.student).slice(0, 15), about = (t: string, p: number) => p >= 0.5 || (p >= 0.05 && [...wordsOf(i.text)].some((w) => w.length > 3 && wordsOf(t).has(w)));
  // What was said in this lesson and not looked at yet is dropped as well.
  memory().read(h.s.student, Number.MAX_SAFE_INTEGER);
  if (!facts.length && !notes.length && !skills.length) return ok('There was nothing kept about them, and nothing will be kept from this.');
  const a = await prism(`A learner said to their teacher: "${h.heard}"\nThey want this forgotten: ${i.text}`, {
    all: { type: 'noul', instructions: 'They want everything the teacher knows about them forgotten, not one particular thing.' },
    ...Object.fromEntries(facts.map((f) => [`f${f.id}`, { type: 'noul' as const, instructions: `What they want forgotten covers this fact, wholly or in part: ${f.fact}` }])),
    ...Object.fromEntries(skills.map((x) => [`s${x.id}`, { type: 'noul' as const, instructions: `What they want forgotten is how much they know about ${x.subject}, or which parts of it they do or don't understand` }])),
    ...Object.fromEntries(notes.map((n, k) => [`n${k}`, { type: 'noul' as const, instructions: `What they want forgotten is how this earlier lesson went, or that they took it: ${noteText(n)}` }])),
  });
  if (a.all.noul >= 0.8) {
    memory().forgetAll(h.s.student); forgetSessions(h.s.student); h.s.touched = [];
    return ok('Everything you knew about them is deleted. Say so in one short sentence.');
  }
  const gone = facts.filter((f) => about(f.fact, a[`f${f.id}`].noul)), lessons = notes.filter((_, k) => a[`n${k}`].noul >= 0.5), known = skills.filter((x) => a[`s${x.id}`].noul >= 0.5);
  if (!gone.length && !lessons.length && !known.length) return no('It is not clear which thing they mean, so nothing was deleted. Ask them which one, naming nothing private.');
  memory().forget(h.s.student, gone.map((f) => f.id)); lessons.forEach((n) => memory().unnote(h.s.student, n.lesson)); known.forEach((x) => memory().unlearn(h.s.student, x.id));
  h.s.touched = [];
  return ok(`Deleted: ${[...gone.map((f) => f.fact), ...lessons.map((n) => `the note about the lesson "${n.title}".`), ...known.map((x) => `what they know about ${x.subject}.`)].join(' ')} Say so in one short sentence, without repeating it.`);
}

async function search(h: Hand, i: { text: string }): Promise<Result> {
  let n = 0;
  const rows = (t: string, all: boolean) => { for (const x of t.split('\n').slice(0, all ? undefined : -1).flatMap((r) => r.match(/^\W*SAY\W*?:\s*(.*\S)/i)?.[1] ?? []).slice(0, 3).slice(n)) { n++; const line = lineOf(x, h.l); h.lines.push(line); h.tell({ part: 'line', line }); } };
  const found = await searchWeb('web', `You are the live voice teacher in a lesson. The learner asked something that needs the web.
Write nothing before the search. After it, reply with the FROM line and then 1 to 3 lines, each starting with "SAY: " and holding one spoken sentence. The first SAY line is the answer itself, with the source's name in passing, such as "ISRO ke mutabik".
${voiceRules(h.l.lang, h.l.teacher)}${manner(h.l)}`, `THE QUESTION: ${i.text}`, (t) => rows(t, false));
  if (found?.sites.length) h.tell({ part: 'web', sites: found.sites });
  if (found) rows(found.text, true);
  return n ? ok(`Said: ${h.lines.slice(-n).map((x) => x.caption).join(' ')}`) : no('Nothing usable was found.');
}

async function change(h: Hand, i: { text: string }): Promise<Result> {
  let turned: Promise<void> = Promise.resolve();
  try { return await changed(h, i, (lang) => { turned = turnTo(h.l, h.m.step, lang, () => steered(h)); }); }
  // The quiz on screen follows before the lesson goes on with it.
  finally { await turned; }
}
async function changed(h: Hand, i: { text: string }, turn: (lang: Lang) => void): Promise<Result> {
  const { l, m } = h, alone: Moment = { ...m, paused: undefined, doing: undefined }, s = await steer(l, alone, i.text, () => {}, h.heard);
  if (!s.about_teaching || !s.clear) return no('It is not clear what should change.');
  if (s.lasts) l.wishes = s.wishes.map((w) => w.trim().slice(0, 200)).filter(Boolean).slice(-6);
  const other = s.language !== 'same' && s.language !== l.lang ? s.language : null;
  // Only this once: the lesson itself keeps its language.
  if (other && !s.lasts) return l.steps[m.step] && !waitingFor(m) && !m.doing && m.stage !== 'done' ? took(h, await reply({ ...l, lang: other }, { ...alone, redo: s.how || i.text }, h.heard, h.tell)) : no(`Say it yourself, this once, in this language: ${language(other).say}.`);
  if (other) turn(other);
  const later = () => l.steps.filter((x, n) => n > m.step && !['dropped', 'known'].includes(x.state)), old = later();
  const planning = reshape(l, m, s, (x) => h.s.went.has(x.id)).then((anew) => { if (anew) steered(h); return anew; });
  planning.catch((e) => console.error('replan:', e.message));
  steered(h);
  // The lesson goes on while the rest is planned, unless the very next thing depends on it.
  const wait = !!s.rest?.trim() && (m.stage === 'done' || s.now === 'move' || !old.length || old.some((x) => x.state !== 'planned'));
  // They hear the change at once, not only from the next idea on.
  if (l.steps[m.step] && !waitingFor(m) && !m.doing && m.stage !== 'done' && (s.now === 'explain' || (s.lasts && s.now === 'nothing' && !s.order.length && !s.leave_out.length && !s.rest)) && !h.after.then) {
    const [r] = await Promise.all([reply(l, { ...alone, redo: s.how || i.text }, h.heard, h.tell), wait && planning]);
    return took(h, r);
  }
  if (wait && !(await planning)) return no('The rest of the lesson could not be changed that way.');
  // After the end there is nothing to go on with, so what was added is begun.
  if (m.stage === 'done' && wait && later()[0]) { h.after.then = 'goto'; h.after.to = later()[0].id; }
  else if (s.now === 'move' && !waitingFor(m)) h.after.then = 'next';
  return ok(`Changed: ${[...(l.wishes ?? []), s.rest?.trim()].filter(Boolean).join('; ') || i.text}`);
}
