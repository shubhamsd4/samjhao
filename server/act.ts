/** Carries out what the backup agent planned, one step at a time, with the same code that answers everything else. */
import { MOST_STEPS, plan, type Plan } from './agent.ts';
import { forScreen, forVoice } from './words.ts';
import type { Moment } from './tutor.ts';
import type { Lesson, Line, MadeSlide, Reply, ReplyPart } from '../shared/types.ts';

/** No new step begins after this long. */
const LONGEST = 20_000;

export interface Tools {
  /** Answers, draws or finds something the usual way, as if the learner had asked for only that. */
  usual(want: 'ask' | 'slides' | 'home', text: string, web?: boolean): Promise<Reply>;
  /** Teaches what is on screen again. */
  redo(how: string): Promise<Reply>;
  /** Changes how the rest of the lesson is taught. False when it couldn't be worked out. */
  style(wish: string): Promise<boolean>;
  /** Puts a later idea next, or leaves it out. */
  order(first: number[], out: number[]): void;
  /** Whether a sentence gives the quiz on screen away. */
  tells(text: string): Promise<boolean>;
  /** A few words written for this moment. Null when none could be written, and then nothing is said. */
  brief(which: 'failed' | 'later' | 'hint'): Promise<Line | null>;
}

export const sayOf = (p: Plan, l: Lesson): Line | null => { if (!p.say.trim()) return null; const say = forVoice(p.say.trim(), l.lang); return { say, caption: forScreen(say, l.lang), focus: [] }; };

/** Null when no plan came out, so the usual path answers instead. */
export async function act(l: Lesson, m: Moment, heard: string, tell: (p: ReplyPart) => void, made: Promise<Plan | null> | null | undefined, use: Tools): Promise<Reply | null> {
  const p = await (made ?? plan(l, m, heard)).catch((e) => { if (e.name === 'BudgetError') throw e; console.error('agent:', e.message); return null; });
  if (process.env.SHOW_INTENT) console.log('agent', JSON.stringify(p));
  if (!p) return null;
  // Nothing in it was meant for the teacher.
  if (!p.steps.length && !p.say.trim()) return { do: 'command', command: 'go' };
  const lines: Line[] = [], slides: MadeSlide[] = [], ids = l.steps.map((s) => s.id), at = Date.now();
  const speak = (line: Line) => { lines.push(line); tell({ part: 'line', line }); };
  const short = async (which: 'failed' | 'later' | 'hint') => { const line = await use.brief(which); if (line) speak(line); };
  const first = sayOf(p, l);
  // A plan that would give the quiz away becomes a hint that doesn't.
  if (first && !(await use.tells(first.caption))) speak(first); else if (first) await short('hint');
  let more: Partial<Extract<Reply, { do: 'answer' }>> = {};
  for (const s of p.steps.slice(0, MOST_STEPS + 1)) {
    const text = s.text.trim(), now = (i: number) => l.steps.findIndex((x) => x.id === ids[i]);
    // Moves cost no time, so they are never given up.
    if (s.do === 'next' || s.do === 'quiz' || s.do === 'repeat') { more = { then: s.do }; continue; }
    // Moved to right after this one first, so the ideas in between are still taught afterwards.
    if (s.do === 'go_to') { if (s.idea > m.step) use.order([now(s.idea)], []); more = { then: 'goto', to: ids[s.idea] }; continue; }
    if (s.do === 'pick') { more = { then: 'pick', to: text.toUpperCase() }; continue; }
    if (s.do === 'pause') { more = { stay: true }; continue; }
    if (s.do === 'plan_next') { use.order([now(s.idea)], []); continue; }
    if (s.do === 'leave_out') { use.order([], [now(s.idea)]); continue; }
    if (s.do === 'slower' || s.do === 'faster' || s.do === 'page' || s.do === 'clip') { tell({ part: 'do', act: s.do }); continue; }
    if (Date.now() - at > LONGEST) { await short('later'); break; }
    try {
      if (s.do === 'style') { if (!(await use.style(text || heard))) await short('failed'); continue; }
      const waiting = ['quiz', 'guess', 'check'].includes(m.stage);
      const r = s.do === 'explain' ? await (waiting ? use.usual('ask', `${heard} (${text})`) : use.redo(text || 'more simply than before')) : await use.usual(s.do === 'draw' ? 'slides' : s.do === 'home' ? 'home' : 'ask', text || heard, s.do === 'search');
      if (r.do === 'answer') { lines.push(...r.lines); slides.push(...r.slides); } else await short('failed');
    } catch (e) { if ((e as Error).name === 'BudgetError') throw e; console.error('agent step:', s.do, (e as Error).message); await short('failed'); }
  }
  return { do: 'answer', heard, lines, slides, from: 'made', agent: true, ...(p.asks ? { asks: true } : {}), ...more };
}
