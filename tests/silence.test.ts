/** Wherever the teacher waits, silence has a next step, and nothing the teacher says is written in the code. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { ApiLike } from '../src/lib/tutor.ts';
import type { MadeSlide } from '../shared/types.ts';
import { lessonOf, line, start, tick, upTo } from './fake.ts';

afterEach(() => { vi.useRealTimers(); });
type X = ReturnType<typeof start>;
/** Seconds from the end of the question to each thing said after it. */
const after = (x: X, question: string) => { const at = x.voice.times.findIndex((t) => t.text === question), end = x.voice.times[at].to; return x.voice.times.slice(at + 1).map((t) => [t.text, Math.round((t.from - end) / 1000)] as const); };
const svg = '<svg><g data-part="1"/><g data-part="2"/><g data-part="3"/></svg>';

describe('a learner who says nothing', () => {
  it('gets a nudge, a hint, and then the answer, at a quiz, and is not marked wrong', async () => {
    const x = start(lessonOf(3)); await x.waits('quiz'); await tick(60_000);
    const said = after(x, 'i1 quiz'); expect(said.slice(0, 4).map((s) => s[0])).toEqual(['quiz1', 'quiz2', 'quiz3', 'i1 why right']);
    expect(said[0][1]).toBeGreaterThanOrEqual(8); expect(said[0][1]).toBeLessThanOrEqual(10); expect(said[1][1]).toBeGreaterThanOrEqual(20); expect(said[1][1]).toBeLessThanOrEqual(25); expect(said[2][1]).toBeGreaterThanOrEqual(40); expect(said[2][1]).toBeLessThanOrEqual(47);
    expect(x.t.state.outcomes[0]).toBe('skipped'); await upTo(() => x.voice.said.includes('i2 line 1'), 'the next idea');
  });
  it('gets the same when asked to explain', async () => {
    const x = start(lessonOf(3)); await x.waits('quiz'); x.t.pick(0); await x.waits('explain'); await tick(60_000);
    expect(after(x, 'i1 explain').slice(0, 3).map((s) => s[0])).toEqual(['explain1', 'explain2', 'explain3']); expect(x.t.state.outcomes[0]).toBe('skipped');
  });
  it('gets the same at the quick check', async () => {
    const x = start(lessonOf(1), { judge: async () => ({ verdict: 'no', line: line('NO') }), stuck: async () => ({ think: line('THINK'), ask: line('ASK') }), check: async () => {} });
    await x.waits('quiz'); x.t.pick(1); await x.waits('explain'); await x.say('Galat baat'); await x.waits('check'); await tick(60_000);
    expect(after(x, 'THINK ASK').slice(0, 3).map((s) => s[0])).toEqual(['check1', 'check2', 'check3']); await upTo(() => x.t.state.view.kind === 'done', 'the end');
  });
  it('gets one nudge when asked to guess, and is then shown what happens', async () => {
    const x = start(lessonOf(1, (s) => ({ slide: { ...(s.slide as MadeSlide), guess: { before: 2, ask: line('GUESS') } } })), { guess: async () => null, draw: async (_l, _s, each) => each(svg) });
    await upTo(() => x.voice.said.includes('i1 line 2'), 'the outcome'); expect(after(x, 'GUESS').slice(0, 2).map((s) => s[0])).toEqual(['guess1', 'i1 line 2']);
  });
  it('is waited for after two questions in a row, and one word goes on', async () => {
    const x = start(lessonOf(4)); await upTo(() => x.t.state.paused, 'the wait'); await tick(4000); expect(x.voice.said.at(-1)).toBe('away'); expect(x.t.state.care?.text).toBe('away');
    const n = x.voice.said.length; await tick(300_000); expect(x.voice.said.length).toBe(n); await x.say('Chalo'); await upTo(() => x.voice.said.includes('i3 line 1'), 'going on');
  });
  it('still gets on when no words can be written', async () => {
    const x = start(lessonOf(1), { cues: async () => ({}) }); await x.waits('quiz'); await tick(60_000); expect(after(x, 'i1 quiz')[0][0]).toBe('i1 why right'); await upTo(() => x.t.state.view.kind === 'done', 'the end');
  });
});

describe('a learner who is busy with the question', () => {
  it('is not interrupted while typing', async () => {
    const x = start(lessonOf(1)); await x.waits('quiz'); for (let i = 0; i < 12; i++) { x.t.typing(); await tick(5000); } expect(x.voice.said.at(-1)).toBe('i1 quiz');
    await tick(9500); expect(x.voice.said.at(-1)).toBe('quiz1');
  });
  it('starts the clock again with any sound, but a noisy room does not hold it for ever', async () => {
    const x = start(lessonOf(1)); await x.waits('quiz'); for (let i = 0; i < 10; i++) { x.t.onStart(); await tick(5000); } expect(x.voice.said.at(-1)).toBe('i1 quiz');
    for (let i = 0; i < 14; i++) { x.t.onStart(); await tick(5000); } expect(x.voice.said).toContain('quiz1');
  });
  it('can tap or say the answer during a nudge', async () => {
    for (const how of ['tap', 'say']) { const x = start(lessonOf(1)); await x.waits('quiz'); await upTo(() => x.voice.said.at(-1) === 'quiz1' && x.voice.playing, 'the nudge'); if (how === 'tap') x.t.pick(0); else await x.say('Option A'); await tick(100); expect(x.t.state.view).toMatchObject({ kind: 'quiz', pick: 0 }); expect(x.voice.clashes).toBe(0); x.t.close(); }
  });
  it('gets new hints after a question of their own', async () => {
    let asked = 0; const x = start(lessonOf(1), { cues: async (_i, keys) => { if (keys[0] === 'quiz1') asked++; return Object.fromEntries(keys.map((k) => [k, line(k)])); } });
    await x.waits('quiz'); await tick(10_000); await x.say('Ek example do na iska?'); await tick(14_000); expect(asked).toBe(2); expect(x.voice.said.filter((s) => s === 'quiz1')).toHaveLength(2);
  });
  it('is left alone while the lesson is paused', async () => {
    const x = start(lessonOf(1)); await x.waits('quiz'); x.t.togglePause(true); await tick(100_000); expect(x.voice.said.at(-1)).toBe('i1 quiz');
  });
});

describe('a teacher who is still working', () => {
  it('says something that fits first, and later that it takes a little longer', async () => {
    const x = start(lessonOf(1), { reply: async (_i, heard, _a, each) => { await new Promise((r) => setTimeout(r, 14_000)); each({ part: 'line', line: line('ANSWER') }); each({ part: 'end', reply: { do: 'answer', heard, lines: [], slides: [], from: 'made' } }); } });
    await upTo(() => x.voice.said.includes('i1 line 1'), 'line 1'); await x.say('Aaj ka score kya hai?'); await tick(20_000); expect(x.voice.said.slice(x.voice.said.indexOf('moment'), x.voice.said.indexOf('moment') + 3)).toEqual(['moment', 'still', 'ANSWER']); expect(x.voice.clashes).toBe(0);
  });
  it('adds nothing to a quick answer', async () => { const x = start(lessonOf(1)); await upTo(() => x.voice.said.includes('i1 line 1'), 'line 1'); await x.say('Yeh kya hai?'); await tick(3000); expect(x.voice.said).not.toContain('moment'); });
  it('says that the next idea is still coming when it takes long', async () => {
    const x = start(lessonOf(2, (_s, i) => (i ? { state: 'planned' } : { quick: true })), { next: async (_i, _a, _l, each) => { await new Promise((r) => setTimeout(r, 25_000)); each({ type: 'step', index: 1, step: lessonOf(2).steps[1] }); } });
    await x.waits('quiz'); x.t.pick(0); await upTo(() => x.voice.said.includes('i2 line 1'), 'idea 2'); expect(x.voice.said).toEqual(expect.arrayContaining(['next', 'still']));
  });
  it('can be told to go on during such a wait', async () => {
    const lesson = lessonOf(2); lesson.steps[0] = { ...lesson.steps[0], more: true }; const x = start(lesson); await tick(15_000); await x.say('Aage badho'); await tick(15_000); expect(x.t.state.error).toBe('');
  });
});

describe('fixed lines', () => {
  it('nothing is spoken that did not come from the lesson or the server', async () => {
    const x = start(lessonOf(2), { cues: async () => ({}), judge: async () => ({ verdict: 'no', line: line('SERVER') }), reply: async (_i, heard, _a, each: Parameters<ApiLike['reply']>[3]) => { if (/fail/.test(heard)) throw new Error('down'); each({ part: 'line', line: line('SERVER') }); each({ part: 'end', reply: { do: 'answer', heard, lines: [], slides: [], from: 'made' } }); } });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await upTo(() => x.voice.said.includes('i1 line 1'), 'line 1'); for (const s of ['Yeh kya hai?', 'fail ho jao zara?', 'Dheere bolo', 'Ruko', 'Chalo', 'Samajh gaya']) { await x.say(s); await tick(6000); }
    await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz'); await x.say('Haan'); await tick(5000); await x.say('B'); await x.waits('explain'); await x.say('Haan'); await tick(4000); await x.say('Mujhe lagta hai ulta hota hai'); await tick(90_000); await upTo(() => x.t.state.paused || x.t.state.view.kind === 'done', 'the end');
    expect(x.voice.said.filter((s) => s !== 'SERVER' && !/^i[12] /.test(s))).toEqual([]);
  });
  it('no line for the voice is written in the code', () => {
    // languages.ts only describes the languages to the writer, and examples.ts only shows it two finished scenes.
    const files = ['server', 'shared', 'src'].flatMap((d) => (fs.readdirSync(path.join(import.meta.dirname, '..', d), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && f !== 'languages.ts' && !f.endsWith(path.join('play', 'examples.ts'))).map((f) => path.join(import.meta.dirname, '..', d, f)));
    const literal = [/\bsay:\s*(['"])(?!\1)/, /\bsay:\s*`[^`$]*\p{L}{3}/u, /\b(say|sayNowLine|speak|spokenLine|careFor|prompt|speech|startSpeech)\(\s*['"`]\p{L}/u, /voice\??\.play\(\s*['"`]/, /\bPHRASES\b/];
    const found = files.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').flatMap((row, i) => (literal.some((x) => x.test(row)) ? [`${path.relative(path.join(import.meta.dirname, '..'), f)}:${i + 1} ${row.trim().slice(0, 140)}`] : [])));
    expect(found).toEqual([]);
  });
});
