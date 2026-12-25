/** A voice and a server that cost nothing, for testing the flow of a lesson. */
import fs from 'node:fs';
import { expect, vi } from 'vitest';
import { Tutor, type ApiLike, type Timing, type VoiceLike } from '../src/lib/tutor.ts';
import { PHRASES } from '../shared/phrases.ts';
import type { Lesson, Line, Step } from '../shared/types.ts';

export const line = (t: string): Line => ({ say: t, caption: t, focus: [] });
export const phrases = Object.fromEntries(Object.entries({ ...PHRASES, hello: ['HELLO', 'HELLO'] }).map(([k, v]) => [k, { say: k, caption: v[1], focus: [] }])) as unknown as Record<keyof typeof PHRASES | 'hello', Line>;
export const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms);
export const upTo = async (ok: () => boolean, what: string) => { for (let i = 0; i < 2000 && !ok(); i++) await tick(100); expect(ok(), `never reached: ${what}`).toBe(true); };

export class FakeVoice implements VoiceLike {
  said: string[] = []; playing = false; progress = 0;
  /** How often a line began while another was still being spoken. */
  clashes = 0;
  /** When each line began and ended, to find silences. */
  times: { text: string; from: number; to: number }[] = [];
  private end: ((h: 'ended' | 'stopped') => void) | null = null;
  play(text: string, _s: number, on: () => void) {
    if (this.playing) this.clashes++;
    this.stop();
    return new Promise<'ended' | 'stopped'>((r) => {
      const at = { text, from: Date.now(), to: 0 };
      this.playing = true; this.said.push(text); this.times.push(at); on();
      const done = (h: 'ended' | 'stopped') => { if (this.end !== done) return; clearTimeout(t); this.end = null; this.playing = false; at.to = Date.now(); r(h); };
      this.end = done;
      const t = setTimeout(() => done('ended'), 2000);
    });
  }
  stop() { this.end?.('stopped'); } duck() {} speed() {} prepare() {} close() { this.stop(); }
}

/** A lesson of `n` made ideas, all written unless `change` says otherwise. */
export function lessonOf(n: number, change: (s: Step, i: number) => Partial<Step> = () => ({})): Lesson {
  const base = JSON.parse(fs.readFileSync(new URL('../evals/fixtures/light.json', import.meta.url), 'utf8')) as Lesson;
  return { ...base, kind: 'topic', sources: [], intro: [], steps: base.steps.slice(0, n).map((s, i): Step => {
    const t = `i${i + 1}`, step: Step = { ...s, id: t, idea: t, where: '', state: 'full', quiz: { ask: `${t} quiz`, say: `${t} quiz`, options: ['one', 'two', 'three'], answer: 0, right: line(`${t} why right`), wrong: line(`${t} why wrong`) },
      slide: { id: `s-${t}`, kind: 'made', title: t, visual: { type: 'diagram', brief: 'x', labels: [] }, lines: [1, 2, 3].map((k) => ({ ...line(`${t} line ${k}`), focus: [String(k)] })) },
      again: { id: `a-${t}`, kind: 'made', title: t, visual: { type: 'points', items: ['x'] }, lines: [line(`${t} again`)] }, explain: { ask: line(`${t} explain`), mustSay: ['x'] } };
    return { ...step, ...change(step, i) };
  }) };
}

export function start(lesson: Lesson, over: Partial<ApiLike> = {}, from = 0, timing: Partial<Timing> = {}) {
  vi.useFakeTimers();
  const voice = new FakeVoice();
  const api: ApiLike = {
    reply: async (_i, heard, _a, each) => { await new Promise((r) => setTimeout(r, 400)); const l = line('ANSWER ' + heard); each({ part: 'line', line: l }); each({ part: 'end', reply: { do: 'answer', heard, lines: [l], slides: [], from: 'made' } }); },
    judge: async () => ({ verdict: 'yes', line: line('JUDGED') }), draw: async () => {}, ...over,
  };
  const t = new Tutor(voice, api, phrases, timing);
  t.setMic('on');
  const run = t.run(from);
  t.progress({ type: 'read', lesson: { ...lesson, steps: [] } }); t.progress({ type: 'ready', lesson });
  const say = async (text: string) => { t.onStart(); await tick(300); t.onPartial(text); await tick(300); t.onFinal(text); await tick(0); };
  const waits = (kind: string, what = kind) => upTo(() => t.state.view.kind === kind && t.state.mode === 'wait', what);
  return { t, voice, run, say, waits };
}
