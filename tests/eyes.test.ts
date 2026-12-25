import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { Tutor, type ApiLike, type VoiceLike } from '../src/lib/tutor.ts';
import { Eyes, PACE, change, type Shot } from '../src/lib/eyes.ts';
import { PHRASES } from '../shared/phrases.ts';
import type { Lesson, Line, Look, LookAsk } from '../shared/types.ts';

const line = (t: string): Line => ({ say: t, caption: t, focus: [] });
const phrases = Object.fromEntries(Object.keys(PHRASES).map((k) => [k, line(k)])) as Record<keyof typeof PHRASES, Line>;
const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const look = (d: Look['do'], t = ''): Look => ({ sees: '', do: d, ...(t ? { line: line(t) } : {}) });
class FakeVoice implements VoiceLike {
  said: string[] = []; playing = false; progress = 0;
  private end: ((h: 'ended' | 'stopped') => void) | null = null;
  play(text: string, _s: number, on: () => void) {
    this.stop();
    return new Promise<'ended' | 'stopped'>((r) => { this.playing = true; this.said.push(text); on(); const done = (h: 'ended' | 'stopped') => { if (this.end !== done) return; clearTimeout(t); this.end = null; this.playing = false; r(h); }; this.end = done; const t = setTimeout(() => done('ended'), 2000); });
  }
  stop() { this.end?.('stopped'); } duck() {} speed() {} prepare() {} close() { this.stop(); }
}
/** A lesson that is teaching its first idea, with the camera on. */
async function start(over: Partial<ApiLike> = {}) {
  vi.useFakeTimers();
  const voice = new FakeVoice(), lesson: Lesson = JSON.parse(fs.readFileSync(new URL('../evals/fixtures/light.json', import.meta.url), 'utf8'));
  lesson.steps = lesson.steps.slice(0, 2); lesson.intro = [];
  const asked: { heard: string; line: string; history: string[]; frame?: string }[] = [];
  const t = new Tutor(voice, {
    reply: async (_i, heard, at, each, _s, frame) => { asked.push({ heard, line: at.line, history: at.history.map((h) => h.said), frame }); await new Promise((r) => setTimeout(r, 300)); const l = line('ANSWER'); each({ part: 'line', line: l }); each({ part: 'end', reply: { do: 'answer', heard, lines: [l], slides: [], from: 'made' } }); },
    judge: async () => ({ verdict: 'yes', line: line('JUDGED') }), draw: async () => {}, ...over,
  }, phrases);
  t.setMic('on'); t.setCamera(true); void t.run(0, false);
  t.progress({ type: 'read', lesson }); t.progress({ type: 'ready', lesson });
  await tick(100);
  const lines = lesson.steps[0].slide.lines.map((l) => l.say);
  const upTo = async (ok: () => boolean, what: string) => { for (let i = 0; i < 1500 && !ok(); i++) await tick(100); expect(ok(), `never reached: ${what}`).toBe(true); };
  const say = async (x: string) => { t.onStart(); await tick(200); t.onPartial(x); await tick(200); t.onFinal(x); await tick(0); };
  return { t, voice, lesson, lines, asked, upTo, say, quiz: () => upTo(() => t.state.view.kind === 'quiz' && t.state.mode === 'wait', 'quiz') };
}
afterEach(() => { vi.useRealTimers(); });

describe('speaking up', () => {
  it('waits for the sentence to end, then the lesson goes on with the next line', async () => {
    const x = await start();
    expect(x.voice.said).toEqual([x.lines[0]]);
    x.t.notice(look('say', 'NOTICED')); await tick(1000);
    expect(x.voice.said).toEqual([x.lines[0]]);
    await tick(1000); expect(x.voice.said.at(-1)).toBe('NOTICED');
    await tick(2100); expect(x.voice.said).toEqual([x.lines[0], 'NOTICED', x.lines[1]]);
    expect(x.t.state.caption).toBe(x.lesson.steps[0].slide.lines[1].caption);
  });
  it('leaves room after a question, and hears the answer as a reply to it', async () => {
    const x = await start(); x.t.frame = () => 'PICTURE';
    x.t.notice(look('ask', 'KAUNSA PART')); await tick(2000); await tick(2500);
    expect(x.t.state.mode).toBe('wait');
    await x.say('Woh angle wala part');
    await x.upTo(() => x.voice.said.at(-1) === x.lines[1], 'next line');
    expect(x.asked).toEqual([{ heard: 'Woh angle wala part', line: 'KAUNSA PART', history: ['KAUNSA PART'], frame: 'PICTURE' }]);
  });
  it('carries on when nobody answers', async () => {
    const x = await start(); x.t.notice(look('ask', 'HMM?')); await x.upTo(() => x.voice.said.includes('HMM?'), 'question');
    await tick(12_000); expect(x.voice.said).toContain(x.lines[1]);
  });
  it('never talks over the learner', async () => {
    const x = await start();
    x.t.onStart(); expect(x.t.moment()).toBeNull(); x.t.notice(look('say', 'NOT NOW')); await tick(200);
    x.t.onPartial('Ek sawaal hai'); x.t.notice(look('say', 'NOT NOW')); await tick(300);
    expect(x.t.state.mode).toBe('listen'); x.t.onFinal('Ek sawaal hai, light kya hai?'); x.t.notice(look('say', 'NOT NOW'));
    await x.upTo(() => x.voice.said.includes('ANSWER'), 'answer'); x.t.notice(look('say', 'NOT NOW'));
    await x.quiz(); expect(x.voice.said).not.toContain('NOT NOW');
  });
  it('drops what it wanted to say when the learner speaks first', async () => {
    const x = await start(); x.t.notice(look('say', 'TOO LATE')); await tick(500);
    await x.say('Light kya hai?'); await x.quiz(); expect(x.voice.said).not.toContain('TOO LATE');
  });
  it('stays quiet when a sound comes in just as the sentence ends', async () => {
    const x = await start(); x.t.notice(look('say', 'OVER YOU')); await tick(1500); x.t.onStart(); await tick(3000);
    expect(x.voice.said).not.toContain('OVER YOU'); expect(x.voice.said).toContain(x.lines[1]);
  });
  it('does not say nearly the same thing twice', async () => {
    const x = await start(); x.t.notice(look('say', 'Yeh angle dekho zara')); await tick(4100);
    x.t.notice(look('say', 'Zara yeh angle dekho')); await tick(6000);
    expect(x.voice.said.filter((s) => /angle dekho|dekho zara/.test(s))).toHaveLength(1);
  });
  it('speaks at once while the learner is thinking about the quiz, and the quiz still works', async () => {
    const x = await start(); await x.quiz(); x.t.notice(look('say', 'SOCH LO')); await tick(10);
    expect(x.voice.said.at(-1)).toBe('SOCH LO'); await tick(2100); expect(x.t.state.view.kind).toBe('quiz');
    x.t.pick(x.lesson.steps[0].quiz.answer); await tick(100); expect(x.voice.said.at(-1)).toBe('right');
  });
  it('says nothing while paused', async () => {
    const x = await start(); x.t.togglePause(); expect(x.t.moment()).toBeNull(); x.t.notice(look('say', 'NO')); await tick(5000); expect(x.voice.said).not.toContain('NO');
  });
});

describe('waiting for the learner', () => {
  const held = async () => { const x = await start(); x.t.notice(look('wait', 'RUKTI HOON')); await x.upTo(() => x.t.state.holding, 'waiting'); return x; };
  it('waits, then carries on when they are back', async () => {
    const x = await held(), n = x.voice.said.length; await tick(30_000); expect(x.voice.said.length).toBe(n);
    expect(x.t.moment()?.holding).toBe(true);
    x.t.notice(look('say', 'CHATTER')); await tick(3000); expect(x.voice.said.length).toBe(n);
    x.t.notice(look('go', 'CHALO')); await tick(100); expect(x.voice.said.at(-1)).toBe('CHALO');
    await tick(2100); expect(x.voice.said.at(-1)).toBe(x.lines[1]); expect(x.t.state.holding).toBe(false);
  });
  it('carries on when they say so', async () => {
    const x = await held(); await x.say('Aage badho'); await tick(3000); expect(x.t.state.holding).toBe(false); expect(x.voice.said.length).toBeGreaterThan(2);
  });
  it('carries on without the camera when it is turned off', async () => {
    const x = await held(); x.t.setCamera(false); await tick(100);
    expect(x.t.state.holding).toBe(false); expect(x.voice.said.at(-1)).toBe(x.lines[1]);
    x.t.notice(look('say', 'BLIND')); await x.quiz(); expect(x.voice.said).not.toContain('BLIND');
  });
  it('becomes a plain pause after a long time, and play carries on', async () => {
    const x = await held(); await tick(121_000); expect(x.t.state.paused).toBe(true); expect(x.t.state.holding).toBe(false); expect(x.t.moment()).toBeNull();
    x.t.togglePause(); await tick(100); expect(x.voice.said.at(-1)).toBe(x.lines[1]);
  });
});

describe('the camera', () => {
  const NOW: Omit<LookAsk, 'frames'> = { step: 0, stage: 'teach', line: '', quietFor: 5, sinceSpoke: 9999, sinceAsked: 9999, holding: false, recent: [] };
  function camera(answer: () => Promise<Look> = async () => look('nothing')) {
    vi.useFakeTimers();
    let grey = 100, n = 0, closed = 0, m: typeof NOW | null = { ...NOW };
    const noticed: Look[] = [], asks: LookAsk[] = [];
    const tutor = { state: { lesson: { id: 'abc' } } as never, moment: () => m, notice: (l: Look) => { noticed.push(l); }, setCamera: vi.fn(), frame: (): string | undefined => undefined };
    const eyes = new Eyes(tutor, (_id, a) => { asks.push(a); return answer(); }, async () => ({ stream: null, lens: { shot: (): Shot => ({ jpeg: `p${++n}`, grey: [grey, grey] }), close: () => { closed++; } } }));
    return { eyes, tutor, asks, noticed, move: (g: number) => { grey = g; }, now: (x: Partial<typeof NOW> | null) => { m = x && { ...NOW, ...x }; }, closed: () => closed };
  }
  it('measures change', () => { expect(change([1, 2], [1, 2])).toBe(0); expect(change([0, 10], [10, 0])).toBe(10); });
  it('looks when something changed, rarely when nothing did, and sends two pictures', async () => {
    const x = camera(); await x.eyes.on(); await tick(PACE.every * 3); expect(x.asks).toHaveLength(1); expect(x.asks[0].frames).toEqual(['p1', 'p3']);
    await tick(20_000); expect(x.asks).toHaveLength(1); await tick(12_000); expect(x.asks).toHaveLength(2);
    x.move(180); await tick(7500); expect(x.asks).toHaveLength(3);
  });
  it('has one look at a time, and drops an answer that came too late', async () => {
    const x = camera(() => new Promise((r) => setTimeout(() => r(look('say', 'LATE')), 20_000))); await x.eyes.on();
    for (let i = 0; i < 12; i++) { x.move(i * 20); await tick(1500); }
    expect(x.asks).toHaveLength(1); await tick(8000); expect(x.noticed).toHaveLength(0);
  });
  it.each([['the learner spoke', { quietFor: 0 }], ['the lesson went on', { stage: 'quiz' }], ['this is no time to speak', null]])('drops an answer when %s', async (_n, then) => {
    const x = camera(() => new Promise((r) => setTimeout(() => r(look('say', 'OLD')), 1000))); await x.eyes.on(); await tick(PACE.every * 3); x.now(then); await tick(1100);
    expect(x.asks).toHaveLength(1); expect(x.noticed).toHaveLength(0);
  });
  it('sends nothing while the lesson is not ready for it', async () => { const x = camera(); x.now(null); await x.eyes.on(); await tick(60_000); expect(x.asks).toHaveLength(0); });
  it('turning it off stops the camera, the looks and any answer on its way', async () => {
    const x = camera(() => new Promise((r) => setTimeout(() => r(look('say', 'OFF')), 1000))); await x.eyes.on(); await tick(PACE.every * 3);
    x.eyes.toggle(); await tick(60_000);
    expect(x.closed()).toBe(1); expect(x.eyes.state).toBe('off'); expect(x.asks).toHaveLength(1); expect(x.noticed).toHaveLength(0); expect(x.tutor.setCamera).toHaveBeenLastCalledWith(false);
  });
  it('stops a camera that opens after it was turned off again', async () => { const x = camera(); const p = x.eyes.on(); x.eyes.off(); await p; expect(x.closed()).toBe(1); expect(x.eyes.state).toBe('off'); expect(x.tutor.setCamera).not.toHaveBeenCalledWith(true); });
  it.each([['NotAllowedError', 'blocked'], ['NotFoundError', 'missing']])('%s leaves it %s', async (name, state) => {
    const tutor = { setCamera: vi.fn() } as never, e = new Eyes(tutor, async () => look('nothing'), async () => { throw Object.assign(new Error('x'), { name }); }); await e.on(); expect(e.state).toBe(state);
  });
});
