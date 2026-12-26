/** The deep teacher: plans, uses a tool, reads the result, and goes on until it is good. It works on what the fast teacher hands over, and on its own when the code wakes it. */
import { z } from 'zod';
import { hasClaude, loop, type LoopTool } from './claude.ts';
import { forDeep, forLesson } from './context.ts';
import { checked, evidence, plan, planRules, type Plan } from './lesson.ts';
import { possible, runTool, speak, type Hand, type Tool } from './tools.ts';
import { newTurn, trace, type Session } from './session.ts';
import type { Moment } from './tutor.ts';
import { LEVELS } from '../shared/level.ts';
import type { Learner, Lesson } from '../shared/types.ts';

export const schemas = (tools: Pick<Tool, 'name' | 'about' | 'input'>[]): LoopTool[] => tools.map((t) => { const { $schema: _, ...s } = z.toJSONSchema(t.input) as Record<string, unknown>; return { name: t.name, description: t.about, input_schema: s }; });

/** Work the learner is waiting for. True when something came of it. */
export async function deepTeach(h: Hand, job: string): Promise<boolean> {
  if (!hasClaude()) return false;
  const tools = possible(h).filter((t) => t.speed === 'slow' && !t.quiet), seen = forDeep(h.l, h.m, job, h.s, true), t0 = Date.now(), before = h.lines.length + h.slides.length;
  let good = 0;
  try {
    const r = await loop('deep', seen.system, seen.user, schemas(tools), async (t) => { const x = await runTool(t.name, t.input, h); if (x.ok) good++; return x; }, { rounds: 4, ms: 60_000 });
    trace({ turn: h.turn, lesson: h.l.id, who: 'deep', what: 'hand-over', ok: good > 0, ms: Date.now() - t0, more: `${r.rounds} rounds, ${r.tools.join(' ')}, ${r.ended}` });
    // It answered in words although it was told to use a tool: better heard than lost.
    if (!good && r.text && h.lines.length + h.slides.length === before) good = +(await speak(h, r.text.slice(0, 400)));
  } catch (e) {
    if ((e as Error).name === 'BudgetError') throw e;
    console.error('deep:', (e as Error).message);
    trace({ turn: h.turn, lesson: h.l.id, who: 'deep', what: 'hand-over', ok: good > 0, ms: Date.now() - t0, more: (e as Error).message.slice(0, 160) });
  }
  return good > 0;
}

const NEXT = z.object({
  known: z.array(z.object({ idea: z.number().int(), their_words: z.string() })).max(4),
  needs_basic: z.boolean(), basic_title: z.string(), basic_about: z.string(),
  pace: z.enum(['quick', 'normal', 'slow']), note: z.string(), level: z.enum(['same', ...LEVELS]).default('same'),
});
/** Woken when a quiz is done: what the next idea should be like for this learner. When it takes too long the quick planner decides, because the next idea has to be written. */
export async function decide(l: Lesson, after: number, w: Learner, s: Session): Promise<Plan> {
  const last = w.answers.at(-1), left = l.steps.some((x, i) => i > after && x.state === 'planned');
  if (!hasClaude() || !left || (!last && !w.said.length) || (last?.skipped && !last.quiz)) return plan(l, after, w);
  const turn = newTurn(), t0 = Date.now(), rules = planRules(l, after, w), about = forLesson(s.student, l.title, s.note, undefined, false);
  let made: Plan | null = null;
  try {
    const r = await loop('decide', rules.system, `${about ? `${about}\n` : ''}${rules.user}`, schemas([{ name: 'plan_next', about: 'Set what comes next for this learner. Use it exactly once.', input: NEXT }]), async (t) => {
      const x = NEXT.safeParse(t.input);
      if (!x.success) return { ok: false, text: x.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
      made = await checked(l, after, w, x.data);
      return { ok: true, stop: true, text: 'Set.' };
    }, { rounds: 2, ms: 9000 });
    trace({ turn, lesson: l.id, who: 'deep', what: 'quiz done', ok: !!made, ms: Date.now() - t0, more: `${r.rounds} rounds, ${r.ended}` });
  } catch (e) { if ((e as Error).name === 'BudgetError') throw e; trace({ turn, lesson: l.id, who: 'deep', what: 'quiz done', ok: false, ms: Date.now() - t0, more: (e as Error).message.slice(0, 160) }); }
  s.note = '';
  return made ?? plan(l, after, w);
}

/** Woken by a long silence. Nobody is spoken to: it only decides how the next idea should win them back. */
export async function quiet(l: Lesson, m: Moment, s: Session): Promise<void> {
  if (!hasClaude() || s.busy.has('quiet')) return;
  s.busy.add('quiet');
  const turn = newTurn(), t0 = Date.now(), seen = forDeep(l, m, 'The learner has not answered several questions in a row and the lesson is waiting for them. Decide how the next idea should be taught so that it is easy to join in again: shorter, simpler, or tied to something they enjoy. Use keep_in_mind once, with one plain English sentence for the teacher who writes the next idea.', s, false);
  try {
    await loop('quiet', seen.system, seen.user, schemas([{ name: 'keep_in_mind', about: 'Keep one sentence for whoever writes the next idea.', input: z.object({ text: z.string().min(3).max(300) }) }]), async (t) => { const x = (t.input as { text?: unknown })?.text; if (typeof x !== 'string' || !x.trim()) return { ok: false, text: 'text is missing.' }; s.note = x.trim().slice(0, 300); return { ok: true, stop: true, text: 'Kept.' }; }, { rounds: 2, ms: 20_000 });
    trace({ turn, lesson: l.id, who: 'deep', what: 'long silence', ok: !!s.note, ms: Date.now() - t0 });
  } catch (e) { console.error('quiet:', (e as Error).message); } finally { s.busy.delete('quiet'); }
}
