import { describe, expect, it, vi } from 'vitest';
import type { Lesson } from '../shared/types.ts';
import { lessonOf, line } from './fake.ts';

vi.mock('../server/claude.ts', async (real) => ({ ...(await real<object>()), hasClaude: () => true, claude: async (label: string) => JSON.stringify(label === 'plan'
  ? { known: [], needs_basic: true, basic_title: 'Force kya hai', basic_about: 'A force is a push or a pull.', pace: 'normal', note: '' }
  : { say: 'Koi baat nahi.', slide: { title: 'Force', visual: { type: 'points', items: ['Push'], values: [], values2: [], names: [], unit: '', formula: '', brief: '', search: '', shows: '' }, lines: [{ say: 'Yeh push hai.', focus: ['1'] }] } }) }));
vi.mock('../server/sarvam.ts', async (real) => ({ ...(await real<object>()), chat: async () => ({ has: false, knows: false }) }));
const { plan } = await import('../server/lesson.ts'), { mend } = await import('../server/stuck.ts');

const doubt = { title: 'Force', about: 'A force is a push or a pull.', knows: 'force is a push', think: line('THINK'), ask: line('ASK') };
const missed = { answers: [{ idea: 'i1', quiz: 'wrong' as const }], said: [] };
const lesson = (): Lesson => lessonOf(3, (_s, i) => (i === 1 ? { basic: true } : i === 2 ? { state: 'planned' } : {}));

describe('one missing piece is taught once', () => {
  it('plans a basic after a miss, but not after the missing piece was taught', async () => {
    const l = lesson(); l.steps[1].basic = undefined;
    expect((await plan(l, 0, missed)).basic).toBeTruthy();
    await mend(l, 0, doubt, 'Pata nahi', () => {});
    expect((await plan(l, 0, missed)).basic).toBeNull();
    expect((await plan(l, 1, missed)).basic).toBeTruthy();
  });
  it('drops a basic that was added under another name', async () => {
    const l = lesson(), parts: string[] = [];
    await mend(l, 0, doubt, 'Pata nahi', (p) => parts.push(p.part));
    expect(l.steps.map((s) => s.state)[1]).toBe('dropped'); expect(l.steps[2].state).toBe('planned'); expect(parts[0]).toBe('steps'); expect(parts).toContain('slide');
  });
});
