import { describe, expect, it } from 'vitest';
import { isUnusual, tidy, type Plan } from '../server/agent.ts';
import { added, command } from '../shared/commands.ts';
import type { Moment } from '../server/tutor.ts';
import type { Lesson } from '../shared/types.ts';

const l = { kind: 'topic', steps: ['a', 'b', 'c', 'd'].map((id, i) => ({ id, idea: id, state: i === 3 ? 'dropped' : 'todo' })) } as unknown as Lesson;
const at = (stage: Moment['stage'] = 'teach'): Moment => ({ step: 1, stage, line: '', history: [] });
const made = (steps: [string, number?, string?][], asks = false) => ({ wants: '', say: 'x', asks, steps: steps.map(([d, idea = -1, text = '']) => ({ do: d, idea, text })) }) as Plan;
const dos = (p: Plan) => p.steps.map((s) => s.do);

describe('the plan of the backup agent', () => {
  it('ends on one move, and changes how to teach first', () => expect(dos(tidy(made([['next'], ['draw'], ['style'], ['quiz']]), l, at()))).toEqual(['style', 'draw', 'quiz']));
  it('drops ideas that are not there', () => expect(tidy(made([['go_to', 9], ['go_to', 3], ['leave_out', 0]]), l, at()).steps).toEqual([]));
  it('keeps the quiz first when another idea was asked for too', () => expect(dos(tidy(made([['quiz'], ['go_to', 2]]), l, at()))).toEqual(['plan_next', 'quiz']));
  it('only picks an answer in a quiz', () => { expect(dos(tidy(made([['pick', -1, 'B']]), l, at('quiz')))).toEqual(['pick']); expect(tidy(made([['pick', -1, 'B']]), l, at()).steps).toEqual([]); });
  it('does nothing while it asks', () => expect(tidy(made([['draw']], true), l, at()).steps).toEqual([]));
});

describe('what goes to the backup agent', () => {
  const a = (many: number, changed: number, cannot: number) => ({ many: { noul: many }, changed: { noul: changed }, cannot: { noul: cannot } });
  it('leaves a clear request alone', () => expect(isUnusual(a(0.1, 0.1, 0.1), 0.9, 'glass mein speed kitni hai')).toBe(false));
  it('takes a likely change of mind only when the words show it', () => { expect(isUnusual(a(0, 0.42, 0), 0.9, 'diagram banao, nahi chhodo, rehne do')).toBe(true); expect(isUnusual(a(0, 0.42, 0), 0.9, 'diagram banao')).toBe(false); });
});

describe('something added or taken back', () => {
  const o = ['Slow hogi aur normal ki taraf mudegi', 'Tez hogi', 'Seedhi jayegi'];
  it('hears a question after an answer', () => expect(added('Answer A hai, aur yeh real life mein kahan use hota hai?', o)).toBe('more'));
  it('leaves an answer in their own words alone', () => { expect(added('Slow hogi aur mud bhi jayegi', o)).toBeNull(); expect(added('A', o)).toBeNull(); expect(added('option b', o)).toBeNull(); });
  it('is no longer a short command', () => { expect(command('aage badho aur dheere')).toBeNull(); expect(command('aage badho')).toBe('next'); expect(command('dheere bolo')).toBe('slower'); });
});
