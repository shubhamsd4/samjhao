import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Cue, CueAsk } from '../shared/cues.ts';
import type { Reply } from '../shared/types.ts';
import { Tutor } from '../src/lib/tutor.ts';
import { FakeVoice, lessonOf, line, start, tick, upTo } from './fake.ts';

afterEach(() => { vi.useRealTimers(); });
const at = async (x: ReturnType<typeof start>, text: string) => upTo(() => x.voice.said.at(-1) === text, text);
const replies = (end: Reply, seen: { paused?: boolean }[] = []) => ({ reply: async (_i: string, _h: string, a: { paused?: boolean }, each: (p: any) => void) => { seen.push(a); await new Promise((r) => setTimeout(r, 300)); if (end.do === 'answer') end.lines.forEach((l) => each({ part: 'line', line: l })); each({ part: 'end', reply: end }); } });
const answer = (text: string, more: object = {}): Reply => ({ do: 'answer', heard: '', lines: [line(text)], slides: [], from: 'made', ...more });

const asked: CueAsk[] = [];
const noting = { cues: async (_i: string, keys: Cue[], a: CueAsk) => { if (keys[0] === 'pause') asked.push(a); return Object.fromEntries(keys.map((k) => [k, line(k)])); } };

describe('a pause', () => {
  beforeEach(() => { asked.length = 0; });
  it('looks in once more after a couple of minutes, and then never again', async () => {
    const x = start(lessonOf(1)); await at(x, 'i1 line 2'); x.t.togglePause(); await tick(160_000); expect(x.voice.said.at(-1)).toBe('pause2');
    const n = x.voice.said.length; await tick(900_000); expect(x.voice.said.length).toBe(n); expect(x.t.state).toMatchObject({ paused: true, care: { text: 'pause2', aloud: false } });
  });
  it('shows who to call while the teacher still speaks, until the lesson goes on', async () => {
    const x = start(lessonOf(1), replies(answer('CALL THEM', { stay: true, help: ['mind', 'now'] } as never))); await at(x, 'i1 line 2'); expect(x.t.state.help).toBe(null);
    await x.say('Mujhe jeena nahi hai'); await at(x, 'CALL THEM'); expect(x.t.state.help).toEqual(['mind', 'now']);
    await tick(20_000); expect(x.t.state).toMatchObject({ paused: true, help: ['mind', 'now'] });
    x.t.togglePause(); expect(x.t.state.help).toBe(null);
  });
  it('says nothing more to someone who asked for a break', async () => {
    const x = start(lessonOf(1), replies(answer('KIND', { stay: true }))); await at(x, 'i1 line 2'); x.t.togglePause(); await tick(3500); await x.say('Chai peeke aata hoon'); await at(x, 'KIND'); await tick(900_000); expect(x.voice.said.at(-1)).toBe('KIND');
  });
  it('asks once what happened, stays quiet, and carries on from the same line', async () => {
    const x = start(lessonOf(1)); await at(x, 'i1 line 2'); x.t.togglePause(); await tick(300);
    expect(x.voice.said.at(-1)).toBe('i1 line 2'); await tick(1000);
    expect(x.voice.said.at(-1)).toBe('pause'); expect(x.t.state.care).toMatchObject({ aloud: true });
    const n = x.voice.said.length; await tick(120_000); expect(x.voice.said.length).toBe(n); expect(x.t.state.paused).toBe(true);
    x.t.togglePause(); await tick(100); expect(x.voice.said.at(-1)).toBe('i1 line 2'); expect(x.t.state.care).toBeNull();
  });
  it('does not ask when the pause is taken back at once, or when the app paused it', async () => {
    const x = start(lessonOf(1)); await at(x, 'i1 line 1'); x.t.togglePause(); await tick(200); x.t.togglePause(); await tick(1500);
    x.t.togglePause(true); await tick(5000); expect(x.voice.said).not.toContain('pause');
  });
  it('carrying on cuts the question off, and nothing overlaps', async () => {
    const x = start(lessonOf(1)); await at(x, 'i1 line 2'); x.t.togglePause(); await tick(1200); expect(x.voice.said.at(-1)).toBe('pause');
    x.t.togglePause(); await tick(100); expect(x.voice.said.at(-1)).toBe('i1 line 2'); expect(x.voice.playing).toBe(true); await at(x, 'i1 line 3');
  });
  it('does not ask the same thing again soon after', async () => {
    const x = start(lessonOf(1), noting); await at(x, 'i1 line 1'); x.t.togglePause(); await tick(1500); x.t.togglePause(); await tick(500); x.t.togglePause(); await tick(1500);
    expect(x.voice.said.filter((s) => s === 'pause')).toHaveLength(2); expect(asked.map((a) => a.why)).toEqual([undefined, 'soon']);
  });
  it('says there is no hurry when a question is open', async () => {
    const x = start(lessonOf(1), noting); await x.waits('quiz'); x.t.togglePause(); await tick(1000); expect(asked.at(-1)!.why).toBe('thinking');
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
    const t = new Tutor(voice, { reply: async () => {}, judge: async () => ({ verdict: 'yes', line: line('x') }), draw: async () => {}, cues: async (_i, keys) => Object.fromEntries(keys.map((k) => [k, line(k)])) }); t.setMic('on'); void t.run(0, () => {}, hello);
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
