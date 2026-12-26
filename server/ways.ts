/**
 * What works for this learner, found out from how their ideas really went, not from their face.
 * Something is only kept once it has held three times, in two different lessons, and most of the time. It goes again when it stops being true.
 */
import { memory, type Memory } from './memory.ts';
import { NEVER } from './student.ts';
import type { Outcome, Tried, Way } from '../shared/student.ts';

export const PROOF = { times: 3, lessons: 2, keep: 0.7, drop: 0.55 };
const middle = (n: number[]) => [...n].sort((a, b) => a - b)[Math.floor(n.length / 2)] ?? 0;
/** For the teacher to read, and for the learner to see. It is never spoken. */
const FACT: Record<Way, (n: number, detail: string) => string> = {
  again: () => 'Understands better when an idea is told again with an everyday example.',
  call: () => 'A quick, curious question brings their attention back.',
  time: (n) => `Finds the answer alone when given about ${n} quiet seconds before a hint.`,
  paper: () => 'Gets it right after working it out on paper.',
  unsure: () => 'Is often right but not sure of it, so asking why they chose it helps.',
  fade: (n) => `Attention drops after about ${n} minutes, so something different helps then.`,
  slip: (_n, d) => `Makes this slip at times: ${d}.`,
};
export function learnWays(student: string, lesson: string, step: string, outcome: Outcome, tried: Tried[], m: Memory = memory()) {
  const good = outcome === 'first' || outcome === 'second';
  for (const t of tried) {
    // Whether it helped shows in how the idea went. An idea that was skipped proves nothing.
    if (t.ok === undefined && !good && outcome !== 'missed') continue;
    const detail = t.way === 'slip' ? (t.detail ?? '').trim() : '';
    if (t.way === 'slip' && (!detail || NEVER.test(detail))) continue;
    const all = m.tried(student, lesson, step, { way: t.way, ok: t.ok ?? good, ...(t.n === undefined ? {} : { n: t.n }), ...(detail ? { detail } : {}) });
    const held = all.filter((x) => x.ok), part = held.length / all.length, source = detail ? `${t.way}:${detail}` : t.way;
    if (held.length >= PROOF.times && new Set(held.map((x) => x.lesson)).size >= PROOF.lessons && part >= PROOF.keep) m.noticed(student, source, FACT[t.way](middle(held.flatMap((x) => x.n ?? [])), detail));
    else if (part < PROOF.drop) m.noticed(student, source, null);
  }
}
