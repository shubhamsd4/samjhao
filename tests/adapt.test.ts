import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ApiLike } from '../src/lib/tutor.ts';
import type { Step } from '../shared/types.ts';
import { lessonOf, line, start, tick, upTo } from './fake.ts';

afterEach(() => { vi.useRealTimers(); });
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Only the first idea is written. `next` writes one more each time, after `ms`. */
function adapting(n: number, ms = 5000, change?: (steps: Step[], after: number) => Step[], extra: Partial<Step> = {}) {
  const full = lessonOf(n, () => extra), asked: number[] = [];
  const lesson = { ...full, steps: full.steps.map((s, i) => (i ? { ...s, state: 'planned' as const } : s)) };
  const next: ApiLike['next'] = async (_id, after, _w, each) => {
    asked.push(after);
    let steps = x.t.state.lesson!.steps;
    if (change) { await rest(200); steps = change(steps, after); each({ type: 'plan', steps }); }
    const at = steps.findIndex((s, i) => i > after && s.state === 'planned');
    if (at < 0) return;
    each({ type: 'step', index: at, step: { ...steps[at], state: 'writing' } });
    await rest(ms);
    each({ type: 'step', index: at, step: { ...(full.steps.find((s) => s.id === steps[at].id) ?? steps[at]), state: 'full' } });
  };
  const x = start(lesson, { next });
  return { ...x, asked };
}
const learn = async (x: { t: any; waits: any; say: any }, right = true) => { await x.waits('quiz'); x.t.pick(right ? 0 : 1); await x.waits('explain'); await x.say('Yeh mere apne shabdon mein samjhaya'); };
/** The longest silence before `text` was said. */
const silence = (v: { times: { text: string; from: number; to: number }[] }, text: string) => { const i = v.times.findIndex((x) => x.text === text); return v.times[i].from - v.times[i - 1].to; };

describe('a lesson that adapts', () => {
  it('asks for each next idea once, at the quiz answer, and leaves no silence', async () => {
    const x = adapting(3);
    await x.waits('quiz'); expect(x.asked).toEqual([]);
    await learn(x); await upTo(() => x.voice.said.includes('i2 line 1'), 'idea 2');
    expect(x.asked).toEqual([0]); expect(silence(x.voice, 'i2 line 1')).toBeLessThan(3000);
    await learn(x); await upTo(() => x.voice.said.includes('i3 line 1'), 'idea 3');
    await learn(x); await upTo(() => x.t.state.view.kind === 'done', 'done');
    expect(x.asked).toEqual([0, 1]);
  });
  it('says that the next idea is coming when it is needed sooner', async () => {
    const x = adapting(2, 4500, undefined, { quick: true });
    await x.waits('quiz'); await x.say('Skip'); await upTo(() => x.voice.said.includes('i2 line 1'), 'idea 2');
    expect(x.asked).toEqual([0]); expect(x.voice.said.slice(-2, -1)).toEqual(['next']); expect(silence(x.voice, 'i2 line 1')).toBeLessThan(3000);
  });
  it('adds something simpler next without disturbing what is on screen', async () => {
    let once = false;
    const x = adapting(2, 1000, (steps, after) => (once ? steps : (once = true, [...steps.slice(0, after + 1), { ...steps[after + 1], id: 'b', idea: 'b', basic: true, slide: { ...steps[after + 1].slide, id: 's-b', lines: [line('basic line')] } as Step['slide'] }, ...steps.slice(after + 1)])));
    await x.waits('quiz'); x.t.pick(1); await tick(3500);
    expect(x.t.state.lesson!.steps.map((s) => s.id)).toEqual(['i1', 'b', 'i2']); expect(x.t.state.view).toMatchObject({ step: 0 });
    await x.waits('explain'); await x.say('Yeh mere apne shabdon mein samjhaya');
    await upTo(() => x.voice.said.includes('basic line'), 'the basic'); expect(x.voice.said.at(-2)).toBe('basic'); expect(x.t.state.outcomes).toEqual({ 0: 'second' });
    await learn(x); await upTo(() => x.voice.said.includes('i2 line 1'), 'idea 2');
  });
  it('leaves out what the learner knows, and says so once', async () => {
    const x = adapting(4, 1000, (steps) => steps.map((s) => (['i2', 'i3'].includes(s.id) ? { ...s, state: 'known' as const } : s)));
    await learn(x); await upTo(() => x.voice.said.includes('i4 line 1'), 'idea 4');
    expect(x.voice.said.filter((v) => v === 'known').length).toBe(1); expect(x.voice.said.some((v) => /^i[23]/.test(v))).toBe(false); expect(x.t.state.outcomes).toMatchObject({ 1: 'known', 2: 'known' });
  });
  it('shows it, without a word, and moves on when an idea could not be written', async () => {
    const full = lessonOf(3), lesson = { ...full, steps: full.steps.map((s, i) => (i === 1 ? { ...s, state: 'planned' as const } : s)) };
    const x = start(lesson, { next: async () => { await rest(500); throw new Error('down'); } });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await learn(x); await upTo(() => x.voice.said.includes('i3 line 1'), 'idea 3'); expect(x.t.state.notice).toBeTruthy();
  });
  it('picks up a lesson whose next idea was never written', async () => {
    const full = lessonOf(3), asked: number[] = [], lesson = { ...full, steps: full.steps.map((s, i) => (i ? { ...s, state: 'planned' as const } : s)) };
    const x = start(lesson, { next: async (_i, after, _w, each) => { asked.push(after); await rest(1000); each({ type: 'step', index: after + 1, step: full.steps[after + 1] }); } }, 1);
    await upTo(() => x.voice.said.includes('i2 line 1'), 'idea 2'); expect(asked).toEqual([0]); expect(x.voice.said[0]).toBe('i2 line 1');
  });
  it('teaches an old lesson, written all at once, without asking for anything', async () => {
    const next = vi.fn(), x = start(lessonOf(2), { next });
    await learn(x); await learn(x); await upTo(() => x.t.state.view.kind === 'done', 'done'); expect(next).not.toHaveBeenCalled();
  });
});
