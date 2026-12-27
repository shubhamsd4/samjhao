/** Changing what is still to come in a lesson. The models are faked. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
const box = vi.hoisted(() => ({ ideas: [] as string[], asked: '', during: () => {}, fail: false }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => false }));
vi.mock('../server/write.ts', async (real) => ({ ...(await real() as object), write: async (a: { user: string }) => {
  box.asked = a.user; box.during(); if (box.fail) throw new Error('down');
  return { title: 'New', keyterms: [], ideas: box.ideas.map((title) => ({ title, about: 'about', refs: [] })) };
} }));
import { advance, buildLesson, newLesson, replan } from '../server/lesson.ts';
import { reshape, type Moment, type Steer } from '../server/tutor.ts';
import type { Step } from '../shared/types.ts';

const lesson = (states: Step['state'][]) => { const l = newLesson([], 'en', 'zoya' as never); Object.assign(l, { title: 'Light', topic: 'light', steps: states.map((state, i) => ({ id: `i${i}`, idea: `Idea ${i}`, state, slide: { lines: [] } })) }); return l; };
const open = (l: ReturnType<typeof lesson>) => l.steps.filter((s) => s.state !== 'dropped').map((s) => s.idea);
beforeEach(() => { Object.assign(box, { ideas: ['A'], asked: '', during: () => {}, fail: false }); });

describe('planning the rest anew', () => {
  it('makes it shorter, longer or nothing at all', async () => {
    let l = lesson(['full', 'full', 'planned', 'planned', 'planned']); expect(await replan(l, 1, 'shorter')).toBe(true); expect(open(l)).toEqual(['Idea 0', 'Idea 1', 'A']);
    box.ideas = ['A', 'B', 'C']; l = lesson(['full', 'planned']); await replan(l, 0, 'deeper'); expect(open(l)).toEqual(['Idea 0', 'A', 'B', 'C']); expect(new Set(l.steps.map((s) => s.id)).size).toBe(4);
    l = lesson(['full']); await replan(l, 0, 'more'); expect(open(l)).toEqual(['Idea 0', 'A', 'B', 'C']);
    box.ideas = []; l = lesson(['full', 'planned']); expect(await replan(l, 0, 'only this')).toBe(true); expect(open(l)).toEqual(['Idea 0']);
  });
  it('tells the planner what was taught, what was planned and why', async () => { await replan(lesson(['full', 'planned']), 0, 'They want only the formula.'); expect(box.asked).toMatch(/ON SCREEN NOW: Idea 0[\s\S]*ALREADY TAUGHT.*Idea 0[\s\S]*PLANNED NEXT.*Idea 1[\s\S]*only the formula/); });
  it('only marks an idea that is being written, because it still reports back', async () => { const l = lesson(['full', 'writing', 'planned']); await replan(l, 0, 'x'); expect(l.steps.map((s) => [s.idea, s.state])).toEqual([['Idea 0', 'full'], ['A', 'planned'], ['Idea 1', 'dropped']]); });
  it('never grows without end', async () => { box.ideas = Array.from({ length: 8 }, (_, i) => `N${i}`); const l = lesson(Array(10).fill('full')); await replan(l, 9, 'more'); expect(open(l)).toHaveLength(12); expect(await replan(l, 11, 'more')).toBe(false); });
  it('keeps the plan when the new one fails, or the first one is still arriving', async () => {
    box.fail = true; let l = lesson(['full', 'planned']); expect(await replan(l, 0, 'x')).toBe(false); expect(open(l)).toEqual(['Idea 0', 'Idea 1']);
    box.fail = false; l = lesson(['full', 'planned']); l.title = ''; expect(await replan(l, 0, 'x')).toBe(false); expect(box.asked).not.toContain('Idea 9'); expect(open(l)).toEqual(['Idea 0', 'Idea 1']);
  });
  it('leaves a lesson alone that was made anew meanwhile', async () => { const l = lesson(['full', 'planned']), was = l.steps; box.during = () => { l.steps = []; }; expect(await replan(l, 0, 'x')).toBe(false); expect(l.steps).toEqual([]); expect(was).toHaveLength(2); });
});
describe('while the lesson goes on', () => {
  it('makes the next idea wait for the new plan, and shows it to the learner', async () => {
    box.ideas = []; const l = lesson(['full', 'planned', 'planned']), told: unknown[] = [];
    void replan(l, 0, 'only this'); await advance(l, 0, { answers: [], said: [] }, (p) => { told.push(p); });
    expect(told).toEqual([{ type: 'plan', steps: [expect.objectContaining({ idea: 'Idea 0' })] }]);
  });
  it('tells of a plan that was ready before it was asked for, once', async () => {
    box.ideas = []; const l = lesson(['full', 'planned']), told: string[] = [], tell = (p: { type: string }) => { told.push(p.type); };
    await replan(l, 0, 'only this'); await advance(l, 0, { answers: [], said: [] }, tell); await advance(l, 0, { answers: [], said: [] }, tell); expect(told).toEqual(['plan']);
  });
  it('a wish said before the first plan is there waits for it', async () => {
    const l = newLesson([], 'en', 'zoya' as never); let wish: Promise<boolean> | null = null; box.ideas = ['One', 'Two', 'Three'];
    box.during = () => { if (!wish) { wish = replan(l, 0, 'shorter'); box.during = () => { box.ideas = []; }; } };
    await buildLesson(l, 'light', () => {}).catch(() => {}); expect(await wish).toBe(true); expect(box.asked).toMatch(/PLANNED NEXT[^\n]*Two[^\n]*Three/); expect(open(l)).not.toContain('Two'); expect(open(l)).not.toContain('Three');
  });
  it('a second wish changes what the first one made', async () => { const l = lesson(['full', 'planned']); void replan(l, 0, 'one'); await replan(l, 0, 'two'); expect(box.asked).toMatch(/PLANNED NEXT until now: A\n/); expect(open(l)).toEqual(['Idea 0', 'A']); });
});
describe('from what the learner said', () => {
  const s = (more: Partial<Steer>): Steer => ({ meaning: '', about_teaching: true, clear: true, question: '', say: '', lasts: false, wishes: [], now: 'nothing', how: '', language: 'same', order: [], leave_out: [], rest: '', ...more }), m: Moment = { step: 0, stage: 'teach', line: '', history: [] };
  it('plans nothing anew for a wish about order', async () => { const l = lesson(['full', 'planned', 'planned']); expect(await reshape(l, m, s({ order: [2] }))).toBe(false); expect(box.asked).toBe(''); expect(open(l)).toEqual(['Idea 0', 'Idea 2', 'Idea 1']); });
  it('keeps later ideas that were taught before they went back', async () => { const l = lesson(['full', 'full', 'planned']); await reshape(l, m, s({ rest: 'Shorter.' }), (x) => x.id === 'i1'); expect(open(l)).toEqual(['Idea 0', 'Idea 1', 'A']); });
});
