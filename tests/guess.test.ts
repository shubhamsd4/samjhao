import { afterEach, describe, expect, it, vi } from 'vitest';
import { mayGuess } from '../server/lesson.ts';
import { isUnsure } from '../shared/commands.ts';
import type { ApiLike } from '../src/lib/tutor.ts';
import type { MadeSlide, Step } from '../shared/types.ts';
import { lessonOf, line, start, tick, upTo } from './fake.ts';

afterEach(() => { vi.useRealTimers(); });
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const withGuess = (n = 2) => lessonOf(n, (s, i) => (i ? {} : { slide: { ...(s.slide as MadeSlide), guess: { before: 2, ask: line('what happens') } } }));
const begin = (over: Partial<ApiLike> = {}) => {
  const seen: { text: string; marks: string[]; before: number }[] = [];
  const x = start(withGuess(), { guess: async (_i, _s, g) => { seen.push(g); await rest(1500); return line('COMPARED'); }, draw: async (_l, _s, each) => each('<svg><g data-part="1"/><g data-part="2"/><g data-part="3"/><g data-part="4"/></svg>'), ...over });
  const asked = () => upTo(() => x.t.state.guess?.open === true && x.t.state.mode === 'wait', 'the guess');
  return { ...x, seen, asked };
};
const order = (x: { voice: { said: string[] } }) => x.voice.said.slice(x.voice.said.indexOf('i1 line 1'));

describe('guess first', () => {
  it('stops before the outcome, then shows it and compares', async () => {
    const x = begin(); await x.asked();
    expect(x.voice.said).toEqual(['i1 line 1', 'what happens']); expect(x.t.state.reached).toBe(1);
    await x.say('Seedhi jaayegi'); await upTo(() => x.t.state.view.kind === 'quiz', 'quiz');
    expect(order(x).slice(0, 6)).toEqual(['i1 line 1', 'what happens', 'see', 'i1 line 2', 'COMPARED', 'i1 line 3']);
    expect(x.seen).toMatchObject([{ text: 'Seedhi jaayegi', marks: [], before: 2 }]); expect(x.voice.clashes).toBe(0);
  });
  it('keeps the drawing on screen next to the outcome', async () => {
    const x = begin(); await x.asked(); x.t.drew('M1 1L5 5'); x.t.drew('M5 5L9 1'); await tick(12_000);
    expect(x.t.state.guess?.open).toBe(true);
    x.t.guessDone(); await upTo(() => x.voice.said.at(-1) === 'i1 line 2', 'the outcome');
    expect(x.t.state.guess).toMatchObject({ slide: 's-i1', open: false, marks: ['M1 1L5 5', 'M5 5L9 1'] }); expect(x.seen[0].marks.length).toBe(2);
  });
  it.each(['Pata nahi', 'Skip', 'Rehne do yaar', 'पता नहीं', 'Aage badho'])('"%s" skips only the guess', async (word) => {
    const x = begin(); await x.asked(); await x.say(word); await upTo(() => x.voice.said.at(-1) === 'i1 line 3', 'the rest');
    expect(order(x)).toEqual(['i1 line 1', 'what happens', 'see', 'i1 line 2', 'i1 line 3']); expect(x.seen).toEqual([]); expect(x.t.state.guess).toBe(null);
  });
  it('takes words that are commands elsewhere as the guess', async () => {
    const x = begin(); await x.asked(); await x.say('It will slow down'); await tick(100); expect(x.seen[0].text).toBe('It will slow down'); expect(x.t.state.speed).toBe(1);
    expect(isUnsure('It will continue in a straight line')).toBe(false); expect(isUnsure('Continue')).toBe(true);
  });
  it('goes on by itself when nothing is said, but not while the learner is drawing', async () => {
    const x = begin(); await x.asked(); await tick(18_000); x.t.drew('M1 1L5 5'); await tick(5000); expect(x.t.state.guess?.open).toBe(true);
    await upTo(() => x.voice.said.at(-1) === 'i1 line 2', 'the outcome'); expect(x.seen[0].marks.length).toBe(1);
    const y = begin(); await y.asked(); await upTo(() => y.voice.said.at(-1) === 'i1 line 2', 'the outcome'); expect(y.seen).toEqual([]);
  });
  it('answers a question first, then still waits for the guess', async () => {
    const stages: string[] = [];
    const x = begin({ reply: async (_i, heard, at, each) => { stages.push(at.stage); await rest(300); each({ part: 'line', line: line('ANSWER') }); each({ part: 'end', reply: { do: 'answer', heard, lines: [line('ANSWER')], slides: [], from: 'made' } }); } });
    await x.asked(); await x.say('Yeh cheez kya hai?'); await upTo(() => x.voice.said.at(-1) === 'ANSWER', 'answer'); await tick(6000);
    expect(stages).toEqual(['guess']); expect(x.t.state.guess?.open).toBe(true); expect(x.t.state.mode).toBe('wait'); expect(x.voice.said).not.toContain('i1 line 2');
    await x.say('Neeche giregi'); await upTo(() => x.voice.said.includes('COMPARED'), 'compared'); expect(x.voice.clashes).toBe(0);
  });
  it('takes a guess that sounds like a question', async () => {
    const x = begin({ reply: async (_i, _h, _a, each) => { each({ part: 'end', reply: { do: 'guess' } }); } });
    await x.asked(); await x.say('Seedhi jaayegi kya?'); await tick(100); expect(x.seen[0].text).toBe('Seedhi jaayegi kya?');
  });
  it('a guess while the question is still being asked counts', async () => {
    const x = begin(); await upTo(() => x.voice.said.at(-1) === 'what happens', 'asking'); expect(x.voice.playing).toBe(true);
    await x.say('Seedhi jaayegi'); await tick(100); expect(x.seen.length).toBe(1); expect(x.voice.said.at(-1)).toBe('see'); expect(x.voice.clashes).toBe(0);
  });
  it('waits while paused, and carries on', async () => {
    const x = begin(); await x.asked(); await x.say('Ruko'); expect(x.t.state.paused).toBe(true); await tick(60_000); expect(x.t.state.guess?.open).toBe(true);
    x.t.togglePause(); await x.say('Seedhi jaayegi'); await upTo(() => x.voice.said.includes('COMPARED'), 'compared');
  });
  it('leaves cleanly for another idea, and does not ask twice about one that was guessed', async () => {
    const x = begin(); await x.asked(); x.t.drew('M1 1L5 5'); x.t.goTo(1); await tick(100);
    expect(x.t.state.guess).toBe(null); expect(x.voice.said.at(-1)).toBe('i2 line 1'); expect(x.seen).toEqual([]);
    x.t.goTo(0); await x.asked(); await x.say('Seedhi jaayegi'); await upTo(() => x.t.state.view.kind === 'quiz', 'quiz');
    x.t.goTo(0); await tick(100); const n = x.voice.said.length; await upTo(() => x.t.state.view.kind === 'quiz', 'quiz again'); expect(x.voice.said.slice(n - 1)).toEqual(['i1 line 1', 'i1 line 2', 'i1 line 3', 'i1 quiz']);
    expect(x.voice.clashes).toBe(0);
  });
  it('carries on without a comparison when it fails or is slow', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const guess of [async () => { throw new Error('down'); }, () => new Promise<null>(() => {})] as ApiLike['guess'][]) { const x = begin({ guess }); await x.asked(); await x.say('Seedhi jaayegi'); await upTo(() => x.voice.said.at(-1) === 'i1 line 3', 'the rest'); x.t.close(); }
  });
  it('guesses at most twice and never in two ideas in a row', () => {
    const steps = lessonOf(6, () => ({ guess: true })).steps, on = (i: number) => { (steps[i].slide as MadeSlide).guess = { before: 2, ask: line('x') }; };
    expect(mayGuess(steps, 0)).toBe(true); on(0); expect(mayGuess(steps, 1)).toBe(false); expect(mayGuess(steps, 2)).toBe(true); on(2); expect(mayGuess(steps, 4)).toBe(false);
    expect(mayGuess([{ ...steps[5], basic: true } as Step], 0)).toBe(false);
  });
});
