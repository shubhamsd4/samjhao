/**
 * The fast teacher answers every time the learner speaks. One call decides what to do and what to say, and its first sentence is spoken while the rest is still being written.
 * What takes thought is handed to the deep teacher, after the learner has heard that it is coming.
 */
import { claude, hasClaude, SKETCH } from './claude.ts';
import { lines } from './sarvam.ts';
import { env } from './env.ts';
import { cues, inLang } from './cues.ts';
import { deepTeach } from './deep.ts';
import { learnNow } from './student.ts';
import { askedNow, slipped, forFast } from './context.ts';
import { memory } from './memory.ts';
import { bareId } from './lesson.ts';
import { forScreen, forVoice } from './words.ts';
import { ABUSE, alarm, CALL, named, steady, type Alarm } from './guard.ts';
import { citeFor, dodges, sidestep, givesAway, revealsAnswer, worksOut, type Moment } from './tutor.ts';
import { MOVES, possible, runTool, toolOf, type Hand, type Tool } from './tools.ts';
import { newTurn, trace, type Session } from './session.ts';
import { isFiller } from '../shared/commands.ts';
import type { Cite, Lesson, Line, Reply, ReplyPart } from '../shared/types.ts';

export type FastModel = 'sarvam' | 'haiku' | 'sonnet';
/** On the same fifty situations Haiku handled 37 well and Sarvam 105B 22. Sarvam begins to speak 0.9 s sooner. */
export const FAST = (): FastModel => (!hasClaude() ? 'sarvam' : (['sarvam', 'sonnet'] as const).find((x) => x === env('SAMJHAO_FAST')) ?? 'haiku');

/** Several wishes in one breath, or a change of mind, are worth a second more: Sonnet got 9 of 11 such requests right, Haiku 5. Everything else goes to the quicker model, which does as well there. */
const JOINS = /(^|[^\p{L}\p{M}])(aur|and|phir|fir|pehle|then|first|but|lekin|par|nahi|nahin|actually|और|फिर|पहले|लेकिन|पर|नहीं|नही)(?![\p{L}\p{M}])/iu;
export const whoAnswers = (heard: string): FastModel => (FAST() === 'haiku' && heard.trim().split(/\s+/).length >= 8 && (JOINS.test(heard) || /[.?!।]\s+\S/.test(heard)) ? 'sonnet' : FAST());

/** Rows of a reply that is being written. Whoever reads it later still gets every row from the start. */
export interface Thinking { each(f: (row: string) => void): Promise<void> }
export function begin(system: string, user: string, by: FastModel, warmth = 0.2): Thinking {
  const rows: string[] = [], waiting = new Set<() => void>();
  let over = false, failed: unknown;
  const wake = () => { const w = [...waiting]; waiting.clear(); w.forEach((f) => f()); };
  const add = (r: string) => { if (r.trim()) { rows.push(r.trim()); wake(); } };
  const run = by === 'sarvam' ? lines({ label: 'fast', system, user, temperature: warmth, maxTokens: 500 }, add) : (async () => {
    let read = 0;
    const take = (t: string, all: boolean) => { const x = t.split('\n'), end = all ? x.length : x.length - 1; for (; read < end; read++) add(x[read]); };
    take(await claude('fast', system, user, { ...(by === 'haiku' ? { eyes: true, quick: true } : { model: SKETCH, quick: true }), keep: true, onText: (t) => take(t, false) }), true);
  })();
  run.catch((e) => { failed = e; }).finally(() => { over = true; wake(); });
  return { async each(f) { for (let k = 0; ;) { while (k < rows.length) f(rows[k++]); if (failed) throw failed; if (over) return; await new Promise<void>((r) => waiting.add(r)); } } };
}

const FORM = `REPLY IN EXACTLY THIS FORM, one thing on each line, with nothing before or after it:
SOURCE: the id of the one piece of MATERIAL that answers them, or none
QUOTE: 5 to 20 words copied exactly from that piece, in its own language, or none
DO: name of a tool | its input
SAY: a spoken sentence
SAY: another one, if needed

- DO lines are optional and come before the SAY lines. Write none when words alone are enough, which is most of the time. One line for each tool. Cover everything they asked for, after any change of mind, and nothing they did not ask for.
- SAY: 1 to 3 lines. With a tool that makes or looks up something, exactly one short SAY line that leads into it by its subject. Never do the tool's work in words, and do not say that you will try.
- If the MATERIAL states the fact or the reason you use, even in another language or other words, you must give SOURCE and QUOTE, and never change its numbers. Otherwise none for both, and answer from what you know.
Example, to "Iska ek chitra banao":
SOURCE: none
QUOTE: none
DO: draw | a pencil standing in a glass of water that looks bent at the surface
SAY: Pencil पानी में कैसे मुड़ी दिखती है, यह देखो।`;

const list = (tools: Tool[]) => [...tools.filter((t) => !t.deep).map((t) => `- ${t.name}${t.takes ? ` | ${{ text: 'text', idea: 'number of the idea', option: 'A, B or C' }[t.takes]}` : ''}: ${t.about}.`),
  '- deep | the whole wish in plain English: hand it to the deep teacher, who can plan. Only when it needs two or more of the tools that make something, or when no tool fits a wish that needs work.'].join('\n');

/** Starts on an answer before it is certain that the learner has finished. Nothing is said or done until it is used. */
export function thinkAhead(l: Lesson, m: Moment, heard: string, s: Session): Thinking {
  const seen = forFast(l, m, heard, s, list(possible({ l, m })), FORM), t = begin(seen.system, seen.user, whoAnswers(heard));
  return t;
}

interface Wish { name: string; input: string }
const inputFor = (t: Tool, raw: string): unknown => (t.takes === 'text' ? { text: raw } : t.takes === 'idea' ? { idea: Number(raw.match(/\d+/)?.[0] ?? NaN) } : t.takes === 'option' ? { option: raw.trim().toUpperCase().match(/[ABC]/)?.[0] ?? '' } : {});
/** The rows of a reply, sorted. Exported for the tests. */
export function readRow(row: string): { tag: 'SOURCE' | 'QUOTE' | 'SAY'; value: string } | { tag: 'DO'; wish: Wish } | null {
  const f = row.match(/^\W*(SOURCE|QUOTE|SAY|DO)\W*?:[\s*_]*(.*)$/i);
  if (!f) return null;
  const tag = f[1].toUpperCase(), value = f[2].trim();
  if (tag === 'DO') { const [name, ...rest] = value.split('|'), n = name.trim().toLowerCase().replace(/[^a-z_]/g, ''); return !n || n === 'none' ? null : { tag: 'DO', wish: { name: n, input: rest.join('|').trim().replace(/^["“](.*)["”]$/, '$1') } }; }
  return { tag: tag as 'SAY', value: value.replace(/^["“](.*)["”]$/, '$1') };
}
/** The words of a question, in the languages it is mostly asked in. */
const ASKS = /[?？]|(^|[^\p{L}\p{M}])(kya|kyun|kyu|kyon|kaise|kaun|kab|kahan|kitn[aei]|what|why|how|who|when|where|which|क्या|क्यों|कैसे|कौन|कब|कहाँ|कितन[ाेी])(?![\p{L}\p{M}])/iu;
/** With these the learner's words were an answer or not for the teacher, so nothing is said. */
const SILENT = ['their_answer', 'ignore', 'carry_on'];
/** "A, and where is this used?": an answer together with something else. Only then words are wanted next to the answer. */
const both = (heard: string) => heard.trim().split(/\s+/).length > 6;
const ALONE: Record<string, Extract<Reply, { do: 'command' }>['command']> = { next: 'next', repeat: 'repeat', slower: 'slower', faster: 'faster', show_page: 'page', show_clip: 'clip', carry_on: 'go' };

export async function teach(l: Lesson, m: Moment, heard: string, tell: (p: ReplyPart) => void, s: Session, early?: Thinking, by: FastModel = whoAnswers(heard)): Promise<Reply> {
  if (isFiller(heard)) return { do: 'unclear' };
  const turn = newTurn(), t0 = Date.now(), quiz = m.stage === 'quiz' ? l.steps[m.step]?.quiz ?? null : null, asked = askedNow(s, m);
  const h: Hand = { turn, l, m, heard, s, tell, lines: [], slides: [], after: {} };
  let cite: Cite | undefined, extra = '', wishes: Wish[] = [], bad: Alarm | null = null, looked = false, forgot = false, model = by, spokeAt = 0;
  for (let n = 0; n < 4; n++) {
    const tools = possible(h).filter((t) => !(looked && t.first)), seen = forFast(l, m, heard, s, list(tools), FORM);
    const rows = !n && early ? early : begin(seen.system, seen.user + extra, model, 0.2 + n * 0.15);
    // Looked at while the answer is already being written. Not a word of that answer is used before this is known.
    if (!n && (bad = await alarm(heard, m.history, m.line))) break;
    let source = '', dodged = false, mute = false;
    const held: Line[] = [];
    wishes = []; cite = undefined;
    try {
      await rows.each((row) => {
        const r = readRow(row);
        if (!r || dodged) return;
        if (r.tag === 'DO') { if (wishes.length < 4 && !wishes.some((w) => w.name === r.wish.name)) wishes.push(r.wish); if (toolOf(r.wish.name)?.first || SILENT.includes(r.wish.name) || (r.wish.name === 'pick' && !both(heard))) mute = true; return; }
        if (r.tag === 'SOURCE') { source = bareId(r.value); return; }
        if (r.tag === 'QUOTE') { cite = /^none\W*$/i.test(r.value) ? undefined : citeFor(l, source, r.value); if (cite && !quiz) tell({ part: 'cite', cite }); return; }
        const slow = wishes.some((w) => w.name === 'deep' || toolOf(w.name)?.speed === 'slow'), most = quiz || wishes.some((w) => w.name === 'just_talk') ? 2 : slow ? 1 : 3;
        if (mute || !/[\p{L}\p{M}\p{N}]{2}/u.test(r.value) || held.length >= most) return;
        const say = forVoice(r.value.replace(/\p{Extended_Pictographic}|\u200d|\ufe0f/gu, '').trim(), l.lang), line: Line = { say, caption: forScreen(say, l.lang), focus: cite?.blocks ?? [] };
        if (!held.length && n < 2 && !m.history.some((x) => slipped(x.heard, l)) && slipped(line.say, l, heard)) { dodged = true; extra = `\n\nYour last reply was not in the language of this lesson. ${inLang(l.lang)}`; return; }
        // One reaction is enough before the lesson: they are waiting for it.
        if (m.meeting && held.length && !/\?/.test(heard) && wishes.every((w) => w.name === 'just_talk' || w.name === 'next')) return;
        if (!held.length && n < 2 && !asked && !slow && dodges(`${line.caption} ${r.value}`)) { dodged = true; return; }
        // It is left out, and the answer after it is the first thing they hear.
        if (!held.length && !slow && n < 2 && sidestep(`${line.caption} ${r.value}`)) return;
        held.push(line);
        if (!quiz) { h.lines.push(line); tell({ part: 'line', line }); if (!spokeAt) spokeAt = Date.now() - t0; }
      });
    } catch (e) {
      if ((e as Error).name === 'BudgetError') throw e;
      console.error('fast:', (e as Error).message);
      // Something was already said, so the reply ends there instead of beginning again.
      if (h.lines.length) break;
      // The writer declined to touch it, which says enough about what was asked.
      if (/refusal/.test((e as Error).message)) { bad = 'harm'; break; }
    }
    trace({ turn, lesson: l.id, who: 'fast', what: `${model}: ${wishes.map((w) => w.name).join(' ') || 'words'}`, ok: !!(held.length || wishes.length), ms: Date.now() - t0, more: `${seen.size} letters, skills ${seen.skills.join(' ')}, first words ${spokeAt || '-'}` });
    // It has to know something before it can speak: it is found out, and then it writes its words.
    const look = wishes.find((w) => toolOf(w.name)?.first);
    if (look && !looked) {
      const r = await runTool(look.name, inputFor(toolOf(look.name)!, look.input || heard), h);
      looked = true; forgot ||= look.name === 'forget';
      extra = `\n\nYOU USED ${look.name}. WHAT CAME BACK:\n${r.text}\nNow write your reply with it. It is done, so do not name that tool again.`;
      continue;
    }
    // A question about something else was taken for talk with someone in the room. Before it is met with silence, a second look.
    if (!n && !held.length && wishes.length === 1 && wishes[0].name === 'ignore' && ASKS.test(heard)) {
      extra = '\n\nYou took this as not meant for you. It is a question, and it may well be for you, even if it has nothing to do with the lesson. If so, answer it in a few words. Use ignore again only if it is plainly said to someone else in the room.';
      if (hasClaude()) model = 'sonnet';
      continue;
    }
    if (dodged || (!held.length && !wishes.length)) {
      if (n >= 2) break;
      extra += '\n\nYour last reply did not deal with what they said. This time answer it directly, in the exact form.';
      if (hasClaude()) model = model === 'sarvam' ? 'haiku' : 'sonnet';
      continue;
    }
    if (quiz && held.length) {
      const said = held.map((x) => x.caption).join(' ');
      if (revealsAnswer(said, quiz.options, quiz.answer) || worksOut(said, quiz.options) || await givesAway(said, quiz, true)) {
        if (n < 2) { extra = '\n\nYour last reply gave the answer of the quiz away. Help without it: one everyday example of the general idea that is not the situation of the quiz, or one thing to think about.'; if (hasClaude() && model === 'sarvam') model = 'haiku'; continue; }
        const hint = (await cues(l, ['hint'], { step: m.step, heard, line: m.line })).hint;
        held.length = 0;
        if (hint) held.push(hint);
      }
      held.forEach((line) => { h.lines.push(line); tell({ part: 'line', line }); });
    }
    break;
  }
  if (asked) asked.open = false;
  if (bad) {
    // Who to call is on screen at once. The words take a few seconds more.
    const call = CALL[bad], often = ABUSE.includes(bad) && (s.rude = (s.rude ?? 0) + 1) >= 3;
    if (call) tell({ part: 'help', help: call });
    const said = await steady(l, bad, heard, m, often);
    trace({ turn, lesson: l.id, who: 'fast', what: `guard: ${bad}`, ok: said.length > 0, ms: Date.now() - t0 });
    // Without words the numbers still stand there. Anything else needs some.
    if (!said.length && !call) throw new Error('Nothing could be said.');
    said.forEach((line) => tell({ part: 'line', line }));
    const help = call && (named(said).length ? named(said) : call);
    return { do: 'answer', heard, lines: said, slides: [], from: 'made', guard: true, ...(help ? { help } : {}), ...(call || often ? { stay: true } : { chat: true }) };
  }

  // One plain command needs no words and no answer around it.
  const only = wishes.length === 1 && !h.lines.length ? wishes[0].name : '';
  let reply: Reply | null = only && ALONE[only] && toolOf(only)!.can(h) ? { do: 'command', command: ALONE[only] } : null;
  if (!reply) {
    // The idea they chose is fixed before anything else runs, because changing the plan gives the ideas new numbers.
    const aim = wishes.find((w) => w.name === 'go_to'), target = aim && l.steps[Number(aim.input.match(/\d+/)?.[0] ?? NaN)]?.id;
    const quick = wishes.filter((w) => toolOf(w.name)?.speed === 'quick' && !toolOf(w.name)!.first), slow = wishes.filter((w) => w.name === 'deep' || toolOf(w.name)?.speed === 'slow');
    for (const w of quick.filter((x) => !MOVES.includes(x.name))) await runTool(w.name, inputFor(toolOf(w.name)!, w.input), h);
    if (slow.length) await handOver(h, slow);
    if (target) aim!.input = String(l.steps.findIndex((x) => x.id === target));
    const moves = quick.filter((w) => MOVES.includes(w.name)), going = moves.filter((w) => w.name !== 'pause' && w.name !== 'carry_on'), move = going.find((w) => w.name === 'quiz') ?? going.at(-1) ?? moves.at(-1);
    if (move) await runTool(move.name, inputFor(toolOf(move.name)!, move.input), h);
    // "Quiz first, then the other one": the other idea is taught right after this one.
    const later = move?.name === 'quiz' ? moves.find((w) => w.name === 'go_to') : null;
    if (later) { const { rearrange } = await import('./tutor.ts'), n = Number(later.input.match(/\d+/)?.[0]); if (n > m.step) { rearrange(l.steps, m.step, [n], []); tell({ part: 'steer', wishes: l.wishes ?? [], steps: l.steps, lang: l.lang }); } }
    const a = h.after, any = h.lines.length + h.slides.length > 0;
    if (!any && a.answer) reply = { do: 'guess' };
    else if (!any && a.then === 'pick') reply = { do: 'pick', option: 'ABC'.indexOf(a.to!) };
    else if (!any && a.aside) {
      reply = { do: 'aside' };
      // "Someone is at the door" is easily taken for talk with that someone. After a pause it is the reason they stopped, so a closer look decides.
      if (m.paused) {
        const { whyPaused } = await import('./tutor.ts'), r = await whyPaused(l, m, heard).catch((e) => { console.error('paused:', e.message); return null; });
        if (r?.what === 'stay' && r.say.trim()) { const say = forVoice(r.say.trim(), l.lang), line: Line = { say, caption: forScreen(say, l.lang), focus: [] }; tell({ part: 'line', line }); reply = { do: 'answer', heard, lines: [line], slides: [], from: 'made', stay: true }; }
      }
    }
    else if (!any && a.command) reply = { do: 'command', command: a.command };
    else if (!any && !a.then && !a.stay) reply = { do: 'unclear' };
    else reply = { do: 'answer', heard, lines: h.lines, slides: h.slides, from: cite ? 'source' : 'made', ...(cite ? { cite } : {}), ...(a.then ? { then: a.then } : {}), ...(a.to ? { to: a.to } : {}), ...(a.stay ? { stay: true } : {}),
      ...(slow.length ? { agent: true } : a.chat || (asked && !a.then) ? { chat: true } : /[?？]\s*$/.test(h.lines.at(-1)?.caption ?? '') ? { asks: true } : {}) };
  }
  // What they said may hold something worth remembering. It is looked at after the lesson, and then thrown away.
  if (!forgot && reply.do === 'answer' && heard.split(/\s+/).length > 2) memory().heard(s.student, l.id, heard, asked?.text ?? m.line);
  if (asked && !asked.about && reply.do === 'answer' && !forgot) void learnNow(s, asked.text, heard, l.teacher);
  return reply;
}

/** The hand-over. One clear job is started at once, because the learner is waiting. Anything more, or a job that failed, goes to the deep teacher, who can plan. */
async function handOver(h: Hand, slow: Wish[]) {
  const one = slow.length === 1 && slow[0].name !== 'deep' ? slow[0] : null;
  let failed = '';
  if (one) {
    const r = await runTool(one.name, inputFor(toolOf(one.name)!, one.input || h.heard), h);
    if (r.ok) return;
    failed = ` You already tried ${one.name} and got: ${r.text} Do not try exactly that again.`;
  }
  const job = `They said: "${h.heard}". What they want: ${slow.map((w) => (w.name === 'deep' ? w.input : `${w.name}: ${w.input}`)).join('; ') || h.heard}.${failed} They have already heard: "${h.lines.map((x) => x.caption).join(' ')}"`;
  if (await deepTeach(h, job)) return;
  const line = (await cues(h.l, ['failed'], { step: h.m.step, heard: h.heard, line: h.m.line })).failed;
  if (line) { h.lines.push(line); h.tell({ part: 'line', line }); }
}
