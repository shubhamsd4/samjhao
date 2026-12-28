/** Making a lesson anew on the server, for what they said about themselves. The models are faked. */
import { expect, it, vi } from 'vitest';
const box = vi.hoisted(() => ({ plans: [] as (() => Promise<unknown>)[] }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => false }));
vi.mock('../server/write.ts', () => ({ write: async (a: { label: string }, onText?: (t: string) => void) => {
  if (a.label !== 'outline') throw new Error('no step');
  const x = await box.plans.shift()!(); onText?.(JSON.stringify(x)); return x;
} }));
import { buildLesson, newLesson, rebuild } from '../server/lesson.ts';
import type { Pitch } from '../shared/level.ts';
import type { Progress } from '../shared/types.ts';
const pitch = (level: Pitch['level']): Pitch => ({ subject: 'Investing', level, age: 'adult', aim: 'x', sure: false });
const plan = (name: string, level: Pitch['level']) => ({ learner: pitch(level), title: name, keyterms: [], ideas: [1, 2, 3].map((n) => ({ title: `${name} ${n}`, about: 'about', refs: [], check: true })) });
const late = <T>(ms: number, x: T) => new Promise<T>((r) => { setTimeout(() => r(x), ms); });
const fresh = () => { const l = newLesson([], 'en', 'zoya' as never); l.topic = 'shares'; return l; };

it('lets the first one go unheard, however late it comes', async () => {
  const l = fresh(), seen: string[] = [], tell = (who: string) => (p: Progress) => { seen.push(`${who} ${p.type}`); };
  box.plans = [() => late(300, plan('Old', 'new')), () => late(60, plan('New', 'some'))];
  const first = buildLesson(l, 'shares', tell('old')).catch(() => {}); await late(20, 0);
  const second = rebuild(l, pitch('some'), tell('new')).catch(() => {}); await late(10, 0); seen.length = 0;
  await Promise.all([first, second]);
  expect(seen.filter((x) => x.startsWith('old'))).toEqual([]); expect(l.steps.map((s) => s.idea).join()).not.toContain('Old'); expect(l.pitch?.level).toBe('some'); expect(l.title).not.toBe('Old');
});
it('goes back to the first one when the new one cannot be made', async () => {
  const l = fresh(), kept = [1, 2].map((n) => ({ id: `i${n}`, idea: `Old ${n}`, state: 'full', slide: { lines: [] } })), seen: Progress[] = [];
  Object.assign(l, { steps: kept, title: 'Old', pitch: pitch('new') }); box.plans = [() => Promise.reject(new Error('down'))];
  await rebuild(l, pitch('strong'), (p) => { seen.push(p); });
  expect(l.steps).toBe(kept); expect(l.title).toBe('Old'); expect(l.pitch?.level).toBe('new'); expect(seen[0].type).toBe('refit'); expect(seen.slice(-3).map((p) => p.type)).toEqual(['plan', 'intro', 'title']);
});
