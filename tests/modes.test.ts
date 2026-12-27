/** The ways of learning: what they ask of the planner and the writer, and changing them in the middle. The models are faked. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const box = vi.hoisted(() => ({ asked: [] as string[], ideas: ['A'] }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => false }));
vi.mock('../server/write.ts', async (real) => ({ ...(await real() as object), write: async (a: { user: string }) => { box.asked.push(a.user); return { title: 'New', keyterms: [], ideas: box.ideas.map((title) => ({ title, about: 'about', refs: [] })) }; } }));
import { MODES, modeOf } from '../shared/modes.ts';
import { fits, wishesOf, type Step } from '../shared/types.ts';
import { buildLesson, manner, MODE, newLesson, replan } from '../server/lesson.ts';
import { lessonOf, start, upTo } from './fake.ts';
beforeEach(() => { box.asked = []; box.ideas = ['A']; }); afterEach(() => { vi.useRealTimers(); });

it('knows only its own modes', () => { expect(['fast', 'exam', 'normal', 'x', null, undefined].map(modeOf)).toEqual(['fast', 'exam', 'normal', 'normal', 'normal', 'normal']); });
it('asks nothing extra in the normal one, and something of its own in every other', () => {
  expect(manner({ mode: 'normal' })).toBe(manner({})); expect(manner({ mode: 'fast' })).toContain(MODE.fast); expect(manner({ mode: 'exam' })).toContain(MODE.exam);
  expect(new Set(MODES.map((m) => MODE[m])).size).toBe(MODES.length);
});
it('what the learner says comes after the mode and counts for more', () => { const m = manner({ mode: 'fast', wishes: ['Go deep'] }); expect(m.indexOf('Go deep')).toBeGreaterThan(m.indexOf(MODE.fast)); expect(m).toMatch(/their words count for more/); });
it('the first plan and a later one both follow the mode', async () => {
  const l = newLesson([], 'en', 'zoya' as never); l.mode = 'exam'; await buildLesson(l, 'light', () => {}).catch(() => {}); expect(box.asked[0]).toContain(MODE.exam);
  box.asked = []; Object.assign(l, { title: 'Light', mode: 'fast', steps: ['full', 'planned'].map((state, i) => ({ id: `i${i}`, idea: `Idea ${i}`, state, slide: { lines: [] } })) });
  await replan(l, 0, 'why'); expect(box.asked[0]).toContain(MODE.fast); expect(box.asked[0]).not.toContain(MODE.exam);
});
it('a slide written for another mode is written again', () => {
  const s = { state: 'full', wished: wishesOf({ mode: 'normal' }) } as unknown as Step;
  expect(wishesOf({ mode: 'normal' })).toBe(wishesOf({})); expect(fits(s, {})).toBe(true); expect(fits(s, { mode: 'exam' })).toBe(false);
});
it('changing it keeps what is on screen, and the rest is the new plan', async () => {
  const lesson = lessonOf(3), asked: unknown[] = [];
  const x = start(lesson, { mode: async (_i: string, step: number, mode: never) => { asked.push([step, mode]); return { mode, wishes: [], lang: lesson.lang, steps: x.t.state.lesson!.steps.slice(0, 1) }; } } as never);
  await upTo(() => x.voice.said.length > 0, 'the first line'); const at = x.t.state.view;
  await x.t.setMode('fast'); expect(asked).toEqual([[0, 'fast']]); expect(x.t.state.lesson!.mode).toBe('fast'); expect(x.t.state.lesson!.steps).toHaveLength(1); expect(x.t.state.view).toEqual(at);
  await x.t.setMode('fast'); expect(asked).toHaveLength(1);
});
it('goes back to the one before when the server cannot be reached, and says so', async () => {
  const x = start(lessonOf(2), { mode: async () => { throw new Error('down'); } } as never); const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  await upTo(() => x.voice.said.length > 0, 'the first line'); await x.t.setMode('exam');
  expect(modeOf(x.t.state.lesson!.mode)).toBe('normal'); expect(x.t.state.lesson!.steps).toHaveLength(2); expect(x.t.state.notice).toBeTruthy(); err.mockRestore();
});
