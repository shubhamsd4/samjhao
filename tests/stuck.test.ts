import { afterEach, describe, expect, it, vi } from 'vitest';
import { names } from '../server/stuck.ts';
import type { ApiLike } from '../src/lib/tutor.ts';
import type { CheckPart, Learner, Lesson, MadeSlide } from '../shared/types.ts';
import { lessonOf, line, start, tick, upTo } from './fake.ts';

afterEach(() => { vi.useRealTimers(); });
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const piece: MadeSlide = { id: 'x1', kind: 'made', title: 'piece', visual: { type: 'points', items: ['x'] }, lines: [line('PIECE 1'), line('PIECE 2')] };
const D = 'THINK ASK';

/** A learner who gets the first quiz wrong and then explains it wrongly. `verdicts` are what the judge says each time. */
function begin(verdicts: ('yes' | 'partly' | 'no')[] = ['no', 'yes'], over: Partial<ApiLike> = {}, lesson: Lesson = lessonOf(2)) {
  const seen: { asked: Learner[]; checked: string[]; stages: string[] } = { asked: [], checked: [], stages: [] };
  const x = start(lesson, {
    judge: async () => ({ verdict: verdicts.shift() ?? 'yes', line: line('JUDGED') }),
    stuck: async (_i, _s, w) => { seen.asked.push(w); await rest(3000); return { think: line('THINK'), ask: line('ASK') }; },
    check: async (_i, _s, heard, each) => { seen.checked.push(heard); await rest(500); each({ part: 'line', line: line('REACT') }); await rest(6000); each({ part: 'slide', slide: { ...piece, lines: piece.lines.slice(0, 1) }, more: true }); await rest(1000); each({ part: 'slide', slide: piece }); each({ part: 'end', missing: 'force' }); },
    reply: async (_i, heard, at, each) => { seen.stages.push(at.stage); await rest(300); each({ part: 'line', line: line('ANSWER') }); each({ part: 'end', reply: { do: 'answer', heard, lines: [line('ANSWER')], slides: [], from: 'made' } }); },
    ...over,
  });
  const quizWrong = async () => { await x.waits('quiz'); await x.say('B'); await x.waits('explain'); };
  const stuck = async () => { await quizWrong(); await x.say('Mujhe laga ulta hota hai'); await x.waits('check', 'the check'); };
  return { ...x, seen, quizWrong, stuck, after: (s: string) => x.voice.said.slice(x.voice.said.lastIndexOf(s)) };
}

describe('the real reason they are stuck', () => {
  it('notices when the answer is given away', () => {
    expect(names('Mujhe lagta hai friction wali baat atki hai', ['friction', 'घर्षण'])).toBe(true); expect(names('मुझे लगता है friction वाली बात', ['ragad', 'Friction'])).toBe(true);
    expect(names('Mujhe lagta hai forces wali baat atki hai', ['friction'])).toBe(false); expect(names('Anything', ['', 'a'])).toBe(false);
  });
  it('asks one question after two misses, teaches the piece and goes back to the idea', async () => {
    const x = begin(); await x.stuck();
    expect(x.after('JUDGED')).toEqual(['JUDGED', D]); expect(x.t.state.view).toMatchObject({ kind: 'check', ask: { caption: 'ASK' } });
    expect(x.seen.asked[0].answers).toMatchObject([{ quiz: 'wrong', picked: 'two', explained: 'Mujhe laga ulta hota hai', verdict: 'no' }]);
    await x.say('Ball ruk jaati hai'); await x.waits('explain', 'trying again');
    expect(x.after(D)).toEqual([D, 'REACT', 'PIECE 1', 'PIECE 2', 'retry', 'i1 explain']); expect(x.seen.checked).toEqual(['Ball ruk jaati hai']);
    await x.say('Ab samajh aaya, seedhi chalti hai'); await upTo(() => x.voice.said.at(-1) === 'i2 line 1', 'the next idea');
    expect(x.t.state.outcomes[0]).toBe('second'); expect(x.voice.clashes).toBe(0);
  });
  it('also after a right quiz and two wrong explanations', async () => {
    const x = begin(['no', 'no', 'yes']); await x.waits('quiz'); await x.say('A'); await x.waits('explain'); await x.say('Galat baat'); await upTo(() => x.voice.said.at(-1) === 'i1 again', 'again');
    expect(x.seen.asked).toEqual([]); await x.waits('explain'); await x.say('Phir galat baat'); await x.waits('check'); expect(x.seen.asked.length).toBe(1);
  });
  it('happens once for an idea, and a third miss moves on', async () => {
    const x = begin(['no', 'no', 'no']); await x.stuck(); await x.say('Pata nahi'); await x.waits('explain', 'trying again'); await x.say('Ab bhi ulta'); await upTo(() => x.voice.said.at(-1) === 'i2 line 1', 'the next idea');
    expect(x.seen.asked.length).toBe(1); expect(x.t.state.outcomes[0]).toBe('missed');
  });
  it.each(['Pata nahi', 'Haan', 'No idea'])('takes "%s" as the answer', async (word) => { const x = begin(); await x.stuck(); await x.say(word); await tick(100); expect(x.seen.checked).toEqual([word]); });
  it('"next" leaves the idea', async () => {
    const x = begin(); await x.stuck(); await x.say('Next'); await upTo(() => x.voice.said.at(-1) === 'i2 line 1', 'the next idea'); expect(x.t.state.outcomes[0]).toBe('skipped'); expect(x.seen.checked).toEqual([]);
  });
  it('answers a question, then still waits for the answer', async () => {
    const x = begin(); await x.stuck(); await x.say('Iska matlab kya hai?'); await upTo(() => x.voice.said.at(-1) === 'ANSWER', 'answer'); await tick(6000);
    expect(x.seen.stages).toEqual(['check']); expect(x.t.state.view.kind).toBe('check'); expect(x.t.state.mode).toBe('wait');
    await x.say('Ball ruk jaati hai'); await upTo(() => x.voice.said.at(-1) === 'REACT', 'reaction'); expect(x.voice.clashes).toBe(0);
  });
  it('an answer during the question is taken, and the question is not said again', async () => {
    const x = begin(); await x.quizWrong(); await x.say('Mujhe laga ulta hota hai'); await upTo(() => x.voice.said.at(-1) === D, 'asking'); await x.say('Ball ruk jaati hai'); await upTo(() => x.voice.said.at(-1) === 'REACT', 'reaction');
    expect(x.after('JUDGED')).toEqual(['JUDGED', D, 'REACT']); expect(x.voice.clashes).toBe(0);
  });
  it('waits while paused', async () => {
    const x = begin(); await x.stuck(); x.t.togglePause(); await tick(60_000); expect(x.t.state.view.kind).toBe('check'); expect(x.seen.checked).toEqual([]);
    x.t.togglePause(); await x.say('Ball ruk jaati hai'); await tick(100); expect(x.seen.checked.length).toBe(1);
  });
  it('an interruption while the piece is taught comes back to it', async () => {
    const x = begin(); await x.stuck(); await x.say('Pata nahi'); await upTo(() => x.voice.said.at(-1) === 'PIECE 1', 'the piece'); await x.say('Yeh kaise hota hai?'); await x.waits('explain', 'trying again');
    expect(x.after('REACT')).toEqual(['REACT', 'PIECE 1', 'ANSWER', 'back', 'PIECE 1', 'PIECE 2', 'retry', 'i1 explain']); expect(x.voice.clashes).toBe(0);
  });
  it.each(['asking', 'thinking', 'teaching'])('jumping to another idea while %s leaves nothing behind', async (when) => {
    const x = begin(); await x.stuck();
    if (when !== 'asking') { await x.say('Pata nahi'); if (when === 'teaching') await upTo(() => x.voice.said.at(-1) === 'PIECE 1', 'the piece'); else await tick(50); }
    x.t.goTo(1); await tick(12_000); expect(x.after('i2 line 1').slice(0, 2)).toEqual(['i2 line 1', 'i2 line 2']); expect(x.voice.said.slice(x.voice.said.indexOf('i2 line 1'))).not.toContain('PIECE 1'); expect(x.voice.clashes).toBe(0);
  });
  it('moves on as before when nothing is found, or it fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const over of [{ stuck: async () => null }, { stuck: async () => { throw new Error('down'); } }, { stuck: () => new Promise<null>(() => {}) }] as Partial<ApiLike>[]) { const x = begin(['no'], over); await x.quizWrong(); await x.say('Ulta'); await upTo(() => x.voice.said.at(-1) === 'i2 line 1', 'the next idea'); expect(x.t.state.outcomes[0]).toBe('missed'); x.t.close(); }
    const y = begin(['no'], { check: async (_i, _s, _h, each) => { each({ part: 'error' }); } }); await y.stuck(); await y.say('Pata nahi'); await upTo(() => y.voice.said.at(-1) === 'i2 line 1', 'the next idea');
  });
  it('a basic that was already coming is taught here and not again', async () => {
    const l = lessonOf(3, (_s, i) => (i === 1 ? { basic: true } : {})), dropped = l.steps.map((s, i) => (i === 1 ? { ...s, state: 'dropped' as const } : s));
    const x = begin(['no', 'yes'], { check: async (_i, _s, _h, each: (p: CheckPart) => void) => { each({ part: 'steps', steps: dropped }); each({ part: 'slide', slide: l.steps[1].slide as MadeSlide }); each({ part: 'end', missing: 'i2' }); } }, l);
    await x.stuck(); await x.say('Pata nahi'); await x.waits('explain', 'trying again'); expect(x.after(D)).toEqual([D, 'basic', 'i2 line 1', 'i2 line 2', 'i2 line 3', 'retry', 'i1 explain']);
    await x.say('Ab samajh aaya'); await upTo(() => x.voice.said.at(-1) === 'i3 line 1', 'the third idea'); expect(x.voice.said.filter((s) => s === 'i2 line 1').length).toBe(1);
  });
});
