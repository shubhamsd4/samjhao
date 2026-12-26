/** The teacher never points at a picture that isn't there yet, and never answers talk meant for someone else. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { Tutor, type ApiLike, type VoiceLike } from '../src/lib/tutor.ts';
import type { Lesson, Line, ReplyPart } from '../shared/types.ts';

const line = (t: string): Line => ({ say: t, caption: t, focus: [] });
class FakeVoice implements VoiceLike {
  said: string[] = []; playing = false; progress = 0;
  private end: ((h: 'ended' | 'stopped') => void) | null = null;
  play(text: string, _s: number, on: () => void) { this.stop(); return new Promise<'ended' | 'stopped'>((r) => { this.playing = true; this.said.push(text); on(); const done = (h: 'ended' | 'stopped') => { if (this.end !== done) return; clearTimeout(t); this.end = null; this.playing = false; r(h); }; this.end = done; const t = setTimeout(() => done('ended'), 2000); }); }
  stop() { this.end?.('stopped'); } duck() {} speed() {} prepare() {} close() { this.stop(); }
}
const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const upTo = async (ok: () => boolean, what: string) => { for (let i = 0; i < 1500 && !ok(); i++) await tick(100); expect(ok(), `never reached: ${what}`).toBe(true); };
const svg = (n: number) => `<svg>${Array.from({ length: n }, (_, i) => `<g data-part="${i + 1}"></g>`).join('')}</svg>`;
/** `parts` = when each part of the first slide's drawing arrives. */
function start(parts: [number, string][], over: Partial<ApiLike> = {}, guess = 0) {
  vi.useFakeTimers();
  const voice = new FakeVoice(), lesson = JSON.parse(fs.readFileSync(new URL('../evals/fixtures/light.json', import.meta.url), 'utf8')) as Lesson;
  const L = ['L1', 'L2', 'L3'].map((t, i) => ({ ...line(t), focus: [String(i + 1)] }));
  lesson.intro = []; lesson.steps = lesson.steps.slice(0, 2);
  lesson.steps[0].slide = { id: 'p1', kind: 'made', title: 'T', visual: { type: 'diagram', brief: 'b', labels: [] }, lines: L, ...(guess ? { guess: { before: guess, ask: line('GUESS?') } } : {}) } as any;
  const api: ApiLike = {
    cues: async (_id, keys) => Object.fromEntries(keys.map((k) => [k, line(k)])),
    reply: async (_i, heard, _a, each) => { each({ part: 'end', reply: { do: 'aside' } }); },
    judge: async () => ({ verdict: 'yes', line: line('JUDGED') }), guess: async () => line('GUESSED'),
    draw: async (_l, id, each) => { if (id !== 'p1') return; let was = 0; for (const [at, s] of parts) { await new Promise((r) => setTimeout(r, at - was)); was = at; each(s || null); } }, ...over,
  };
  const t = new Tutor(voice, api); t.setMic('on'); void t.run(0);
  t.progress({ type: 'read', lesson: { ...lesson, steps: [] } }); t.progress({ type: 'ready', lesson });
  return { t, voice, lesson, say: async (text: string) => { t.onStart(); await tick(300); t.onPartial(text); await tick(300); t.onFinal(text); await tick(0); } };
}
afterEach(() => { vi.useRealTimers(); });

describe('a picture that is still being drawn', () => {
  it('teaches meanwhile, once, and speaks each line when its part is there', async () => {
    const x = start([[6000, svg(1)], [9000, svg(2)], [9500, svg(3)]]);
    await tick(5900); expect(x.voice.said).toEqual(['drawing', 'drawing2']);
    await tick(200); expect(x.voice.said).toEqual(['drawing', 'drawing2', 'L1']);
    await upTo(() => x.voice.said.includes('L3'), 'the last line'); expect(x.voice.said.filter((s) => s === 'drawing')).toHaveLength(1);
  });
  it('says nothing about it when it comes quickly', async () => {
    const x = start([[300, svg(3)]]); await upTo(() => x.voice.said.includes('L3'), 'L3'); expect(x.voice.said.slice(0, 3)).toEqual(['L1', 'L2', 'L3']);
  });
  it('is never silent for more than a few seconds, however late the picture is', async () => {
    const x = start([[90_000, svg(3)]]); let quiet = 0, most = 0; while (!x.voice.said.includes('L3')) { await tick(100); quiet = x.voice.playing ? 0 : quiet + 100; most = Math.max(most, quiet); }
    expect(most).toBeLessThan(2600); expect(x.voice.said).toEqual(['drawing', 'drawing2', 'L1', 'L2', 'L3']);
  });
  it('has the words ready before the slide is shown', async () => {
    const asked: string[][] = []; start([[20_000, svg(3)]], { cues: async (_i, keys) => { asked.push(keys); return Object.fromEntries(keys.map((k) => [k, line(k)])); } }); await tick(50);
    expect(asked.filter((k) => k.includes('drawing'))).toEqual([['drawing', 'drawing2']]);
  });
  it('goes on without it when it fails or takes for ever', async () => {
    for (const parts of [[[1500, '']], [[90_000, svg(3)]]] as [number, string][][]) { const x = start(parts); const t = Date.now(); await upTo(() => x.voice.said.includes('L3'), 'L3'); expect(Date.now() - t).toBeLessThan(22_000); }
  });
  it('asks for a guess only when there is a picture to guess from', async () => {
    const x = start([[4000, svg(2)], [6000, svg(3)]], {}, 2); await upTo(() => x.voice.said.includes('GUESS?'), 'the guess'); expect(x.t.state.pictures.p1).toContain('data-part="2"');
    const y = start([[90_000, svg(3)]], {}, 2); await upTo(() => y.voice.said.includes('L3'), 'L3'); expect(y.voice.said).not.toContain('GUESS?');
  });
  it('can be interrupted and skipped while it waits', async () => {
    const x = start([[60_000, svg(3)]]); await tick(3500); await x.say('next'); await upTo(() => x.t.state.view.kind === 'quiz', 'the skip'); await tick(6000); expect(x.voice.said).not.toContain('L1');
  });
  it('waits for every slide of an answer, too', async () => {
    const made = (id: string) => ({ id, kind: 'made', title: id, visual: { type: 'diagram', brief: 'b', labels: [] }, lines: [line(id + 'a'), line(id + 'b')] }) as any;
    const x = start([[0, svg(3)]], { draw: async (_l, id, each) => { if (id === 'p1') return each(svg(3)); if (id === 'm1') return each(svg(2)); if (id === 'm2') { await new Promise((r) => setTimeout(r, 14_000)); each(svg(2)); } }, reply: async (_i, _h, _a, each: (p: ReplyPart) => void) => { each({ part: 'slide', slide: made('m1') }); each({ part: 'slide', slide: made('m2') }); each({ part: 'end', reply: { do: 'answer', heard: '', lines: [], slides: [], from: 'made' } }); } });
    await tick(500); await x.say('Rainbow kaise banta hai?'); await upTo(() => x.voice.said.includes('drawing'), 'drawing'); expect(x.voice.said).not.toContain('m2a');
    await upTo(() => x.voice.said.includes('m2b'), 'm2b'); expect(x.t.state.pictures.m2).toBeTruthy();
  });
});

describe('talk meant for someone else', () => {
  const quiet = (x: ReturnType<typeof start>, n: number) => x.voice.said.slice(n);
  it('is not answered, and the lesson carries on with the same line', async () => {
    const x = start([[0, svg(3)]]); await upTo(() => x.voice.said.includes('L2'), 'L2'); const n = x.voice.said.length;
    await x.say('Rahul darwaza khol de'); await tick(1000); expect(quiet(x, n)).toEqual(['L2']);
  });
  it('leaves a paused lesson paused', async () => {
    const x = start([[0, svg(3)]]); await tick(500); x.t.togglePause(true); await tick(100); const n = x.voice.said.length; await x.say('Rahul darwaza khol de'); await tick(5000); expect(x.t.state.paused).toBe(true); expect(quiet(x, n)).toEqual([]);
  });
  it('is not marked as an explanation, and does not repeat the quiz', async () => {
    let judged = 0; const x = start([[0, svg(3)]], { judge: async () => (judged++ ? { verdict: 'yes', line: line('JUDGED') } : { verdict: 'aside', line: line('') }) });
    await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz'); let n = x.voice.said.length;
    await x.say('Rahul darwaza khol de'); await tick(3000); expect(quiet(x, n)).toEqual([]); expect(x.t.state.view.kind).toBe('quiz');
    const q = x.lesson.steps[0].quiz; await x.say(q.options[q.answer]); await upTo(() => x.t.state.view.kind === 'explain' && x.t.state.mode === 'wait', 'explain'); n = x.voice.said.length;
    await x.say('Main kal office aata hoon bhai'); await tick(3000); expect(quiet(x, n)).toEqual([]); expect(x.t.state.view.kind).toBe('explain');
    await x.say('Light slow hoti hai isliye mudti hai'); await upTo(() => x.voice.said.includes('JUDGED'), 'judged');
  });
});

describe('a wish while a question is open', () => {
  const WISH = 'Ab please ek inclined plane banaiye aur uske forces lagaiye', made = { id: 'm1', kind: 'made', title: 'M', visual: { type: 'diagram', brief: 'b', labels: [] }, lines: [line('m1a'), line('m1b')] } as any;
  const upToExplain = async (x: ReturnType<typeof start>) => { await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz'); const q = x.lesson.steps[0].quiz; await x.say(q.options[q.answer]); await upTo(() => x.t.state.view.kind === 'explain', 'explain'); };
  const setup = () => {
    const heard: string[] = [], judged: string[] = [];
    const x = start([[0, svg(3)]], {
      asks: async (_i, _l, h) => { await new Promise((r) => setTimeout(r, 100)); return /banaiye/.test(h); },
      judge: async (_i, _s, h) => { judged.push(h); return { verdict: 'yes', line: line('JUDGED') }; },
      draw: async (_l, id, each) => { if (id === 'm1') await new Promise((r) => setTimeout(r, 9000)); each(svg(3)); },
      reply: async (_i, h, _a, each: (p: ReplyPart) => void) => { heard.push(h); each({ part: 'slide', slide: made }); each({ part: 'end', reply: { do: 'answer', heard: '', lines: [], slides: [made], from: 'made' } }); },
    });
    return { x, heard, judged };
  };
  it('is dealt with at once, not marked, even while the question is being read', async () => {
    const { x, heard, judged } = setup(); await upToExplain(x); const ask = x.lesson.steps[0].explain.ask.say, before = x.voice.said.filter((s) => s === ask).length;
    await x.say(WISH); await tick(500); expect(heard).toEqual([WISH]); expect(x.voice.said.filter((s) => s === ask)).toHaveLength(before);
    await upTo(() => x.voice.said.includes('m1b'), 'the answer'); expect(judged).toEqual([]);
  });
  it('is not lost when it comes during an answer', async () => {
    const { x, heard, judged } = setup(); await upToExplain(x); await x.say(WISH); await upTo(() => x.voice.said.includes('m1a'), 'the first answer');
    await x.say('Theek hai, ab doosra banaiye'); await tick(500); expect(heard.at(-1)).toContain('doosra'); expect(judged).toEqual([]);
  });
  it('waits for the picture with two different lines, then explains it', async () => {
    const { x } = setup(); await upToExplain(x); await x.say(WISH); await upTo(() => x.voice.said.includes('m1a'), 'm1a');
    expect(x.voice.said.filter((s) => s.startsWith('drawing'))).toEqual(['drawing', 'drawing2']); expect(x.t.state.pictures.m1).toBeTruthy();
  });
  it('leaves a real explanation an explanation', async () => { const { x, heard, judged } = setup(); await upToExplain(x); await x.say('Light slow hoti hai isliye mudti hai'); await upTo(() => x.voice.said.includes('JUDGED'), 'judged'); expect(judged).toHaveLength(1); expect(heard).toEqual([]); });
});
