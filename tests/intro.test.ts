import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ApiLike } from '../src/lib/tutor.ts';
import { lessonOf, line, start, tick } from './fake.ts';

afterEach(() => { vi.useRealTimers(); });
const N = 3;

/** A whole lesson in which the learner says something once, at one moment, and answers everything after that. */
async function lesson(at: number, words: string) {
  const full = lessonOf(N), l = { ...lessonOf(N, (_s, i) => (i ? { state: 'planned' as const } : {})), intro: [line('INTRO 1'), line('INTRO 2'), line('INTRO 3')] };
  const next: ApiLike['next'] = async (_id, after, _w, each) => { await new Promise((r) => setTimeout(r, 6000)); const i = after + 1; if (i < N) each({ type: 'step', index: i, step: full.steps[i] } as never); };
  const x = start(l, { next });
  let over = false; void x.run.then(() => { over = true; });
  await tick(at);
  const during = x.voice.said.at(-1), before = x.voice.said.length;
  await x.say(words);
  for (let i = 0; i < 600 && !over && x.t.state.view.kind !== 'done'; i++) {
    await tick(500);
    if (x.t.state.mode !== 'wait') continue;
    if (x.t.state.view.kind === 'quiz') x.t.pick(0); else if (x.t.state.view.kind === 'explain') await x.say('Light slow hoti hai isliye mud jaati hai');
  }
  const r = { end: x.t.state.view.kind, during, after: x.voice.said.slice(before) };
  x.t.close(); await tick(0); vi.useRealTimers();
  return r;
}

describe('"aage badho"', () => {
  it('never ends the lesson, whenever it is said', async () => {
    const dead: unknown[] = [];
    for (let k = 0; k < 45; k++) { const r = await lesson(300 + k * 1400, 'aage badho'); if (r.end !== 'done') dead.push([300 + k * 1400, r.during]); }
    expect(dead).toEqual([]);
  }, 60_000);
  it('during the introduction goes straight to the first idea', async () => {
    const r = await lesson(500, 'aage badho');
    expect(r.during).toMatch(/^INTRO/);
    expect(r.after.filter((s) => s.startsWith('INTRO'))).toEqual([]);
    expect(r.after.some((s) => s.startsWith('i1 '))).toBe(true);
  });
});
