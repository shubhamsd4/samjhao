import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Reply } from '../shared/types.ts';
import { Tutor } from '../src/lib/tutor.ts';
import { FakeVoice, lessonOf, line, phrases, start, tick, upTo } from './fake.ts';

afterEach(() => { vi.useRealTimers(); });
const at = async (x: ReturnType<typeof start>, text: string) => upTo(() => x.voice.said.at(-1) === text, text);
const replies = (end: Reply, seen: { paused?: boolean }[] = []) => ({ reply: async (_i: string, _h: string, a: { paused?: boolean }, each: (p: any) => void) => { seen.push(a); await new Promise((r) => setTimeout(r, 300)); if (end.do === 'answer') end.lines.forEach((l) => each({ part: 'line', line: l })); each({ part: 'end', reply: end }); } });
const answer = (text: string, more: object = {}): Reply => ({ do: 'answer', heard: '', lines: [line(text)], slides: [], from: 'made', ...more });

describe('a pause', () => {
  it('asks once what happened, stays quiet, and carries on from the same line', async () => {
    const x = start(lessonOf(1)); await at(x, 'i1 line 2'); x.t.togglePause(); await tick(300);
    expect(x.voice.said.at(-1)).toBe('i1 line 2'); await tick(1000);
    expect(x.voice.said.at(-1)).toBe('whatsup'); expect(x.t.state.care).toMatchObject({ aloud: true });
    const n = x.voice.said.length; await tick(120_000); expect(x.voice.said.length).toBe(n); expect(x.t.state.paused).toBe(true);
    x.t.togglePause(); await tick(100); expect(x.voice.said.at(-1)).toBe('i1 line 2'); expect(x.t.state.care).toBeNull();
  });
  it('does not ask when the pause is taken back at once, or when the app paused it', async () => {
    const x = start(lessonOf(1)); await at(x, 'i1 line 1'); x.t.togglePause(); await tick(200); x.t.togglePause(); await tick(1500);
    x.t.togglePause(true); await tick(5000); expect(x.voice.said).not.toContain('whatsup'); expect(x.voice.said).not.toContain('here');
  });
  it('carrying on cuts the question off, and nothing overlaps', async () => {
    const x = start(lessonOf(1)); await at(x, 'i1 line 2'); x.t.togglePause(); await tick(1200); expect(x.voice.said.at(-1)).toBe('whatsup');
    x.t.togglePause(); await tick(100); expect(x.voice.said.at(-1)).toBe('i1 line 2'); expect(x.voice.playing).toBe(true); await at(x, 'i1 line 3');
  });
  it('does not ask the same thing again soon after', async () => {
    const x = start(lessonOf(1)); await at(x, 'i1 line 1'); x.t.togglePause(); await tick(1500); x.t.togglePause(); await tick(500); x.t.togglePause(); await tick(1500);
    expect(x.voice.said.filter((s) => s === 'whatsup')).toHaveLength(1); expect(x.voice.said.at(-1)).toBe('here');
  });
  it('says there is no hurry when a question is open', async () => {
    const x = start(lessonOf(1)); await x.waits('quiz'); x.t.togglePause(); await tick(1000); expect(x.voice.said.at(-1)).toBe('easy');
    x.t.pick(0); await tick(200); expect(x.t.state.paused).toBe(false);
  });
  it('"phone aa gaya" gets a kind word, and the lesson stays paused until they are back', async () => {
    const seen: { paused?: boolean }[] = [], x = start(lessonOf(1), replies(answer('KIND', { stay: true }), seen)); await at(x, 'i1 line 2'); x.t.togglePause(); await tick(3500);
    await x.say('Phone aa gaya'); await at(x, 'KIND'); await tick(60_000);
    expect(seen[0].paused).toBe(true); expect(x.t.state.paused).toBe(true); expect(x.t.state.care?.text).toBe('KIND'); expect(x.voice.said.at(-1)).toBe('KIND');
    await x.say('Chalo'); await tick(200); expect(x.t.state.paused).toBe(false); expect(x.voice.said.at(-1)).toBe('i1 line 2');
  });
  it('"samajh nahi aaya" is answered, and then the lesson goes on', async () => {
    const x = start(lessonOf(1), replies(answer('SIMPLER'))); await at(x, 'i1 line 2'); x.t.togglePause(); await tick(1500);
    await x.say('Yeh loop wala samajh nahi aaya'); await at(x, 'SIMPLER'); await at(x, 'i1 line 2'); expect(x.t.state.paused).toBe(false);
  });
  it('an explanation given during a pause still counts as the explanation', async () => {
    const x = start(lessonOf(1), replies({ do: 'guess' })); await x.waits('quiz'); x.t.pick(0); await x.waits('explain'); x.t.togglePause(); await tick(1500);
    await x.say('Light slow hoti hai isliye mudti hai'); await at(x, 'JUDGED');
  });
  it('a filler keeps it paused', async () => {
    const x = start(lessonOf(1)); await at(x, 'i1 line 2'); x.t.togglePause(); await tick(3500); await x.say('umm'); await tick(3000); expect(x.t.state.paused).toBe(true);
  });
});

describe('the opening', () => {
  const open = (hello: boolean) => {
    vi.useFakeTimers(); const l = { ...lessonOf(1), intro: [] }, voice = new FakeVoice();
    const t = new Tutor(voice, { reply: async () => {}, judge: async () => ({ verdict: 'yes', line: line('x') }), draw: async () => {} }, phrases); t.setMic('on'); void t.run(0, () => {}, hello);
    t.progress({ type: 'read', lesson: { ...l, steps: [] } }); return { t, voice, l };
  };
  it('says hello the first time, then the words written for this topic, then the first idea', async () => {
    const x = open(true); await tick(3000); expect(x.voice.said).toEqual(['hello']);
    x.t.progress({ type: 'intro', lines: [line('HOOK'), line('PROMISE')] }); x.t.progress({ type: 'idea', index: 0, step: { ...x.l.steps[0], state: 'writing' } }); x.t.progress({ type: 'step', index: 0, step: x.l.steps[0] });
    await upTo(() => x.voice.said.length >= 4, 'the first idea'); expect(x.voice.said.slice(0, 4)).toEqual(['hello', 'HOOK', 'PROMISE', 'i1 line 1']);
  });
  it('skips hello for a teacher they know, and goes on when no opening could be written', async () => {
    const x = open(false); await tick(1000); x.t.progress({ type: 'intro', lines: [] }); x.t.progress({ type: 'idea', index: 0, step: { ...x.l.steps[0], state: 'writing' } }); x.t.progress({ type: 'step', index: 0, step: x.l.steps[0] });
    await upTo(() => x.voice.said.length >= 1, 'the first idea'); expect(x.voice.said[0]).toBe('i1 line 1');
  });
});
