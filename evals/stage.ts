/** A lesson on stage: the real server and the real lesson code of the browser, with a learner who types and a voice that makes no sound. Used by unusual.ts and talks.ts. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { spent } from '../server/budget.ts';
import { api } from '../src/lib/api.ts';
import { Tutor, type VoiceLike } from '../src/lib/tutor.ts';
import { fixture } from './lib.ts';

export const OUT = path.join(import.meta.dirname, 'out');
const DATA = path.join(OUT, `unusual-data-${process.env.EVAL_PORT || 3271}`);
/** The build of the two teachers may use about 8 dollars, and began at 39.63. */
export const STOP = Number(process.env.STOP || 47);
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Starts a server of its own, which stops again with this process. */
export async function open() {
  if (spent() > STOP - 1) throw new Error('Too close to the spending limit that was agreed for this.');
  fs.mkdirSync(path.join(DATA, 'lessons'), { recursive: true });
  const port = Number(process.env.EVAL_PORT || 3271), real = globalThis.fetch, base = `http://localhost:${port}`;
  globalThis.fetch = ((u: any, o: any) => real(typeof u === 'string' && u.startsWith('/') ? base + u : u, o)) as typeof fetch;
  const server = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { cwd: path.join(import.meta.dirname, '..'), env: { ...process.env, PORT: String(port), SAMJHAO_DATA: DATA, NODE_ENV: 'production' }, stdio: ['ignore', 'ignore', process.env.SHOW ? 'inherit' : 'ignore'] });
  process.on('exit', () => server.kill());
  for (let n = 0; ; n++) { if (await real(base + '/api/health').then((r) => r.ok, () => false)) return; if (n > 240) throw new Error('The server did not start.'); await wait(250); }
}

/** Speaks in no time, except a line that is held so that the learner can interrupt it. */
class Voice implements VoiceLike {
  playing = false; progress = 0.5; held = false; private end: ((h: 'ended' | 'stopped') => void) | null = null;
  constructor(private holds: (text: string) => boolean, private said: (t: string) => void) {}
  play(text: string, _s: number, on: () => void) {
    this.stop();
    const hold = this.holds(text);
    return new Promise<'ended' | 'stopped'>((r) => {
      this.playing = true; this.held = hold; this.said(text); on();
      const done = (h: 'ended' | 'stopped') => { if (this.end !== done) return; clearTimeout(t); this.end = null; this.playing = this.held = false; r(h); };
      this.end = done;
      const t = setTimeout(() => done('ended'), hold ? 1e8 : 25);
    });
  }
  stop() { this.end?.('stopped'); } duck() {} speed() {} prepare() {} close() { this.stop(); }
}

export interface Scene { trace: string[]; tutor: Tutor; /** Lines of the lesson since the learner last spoke. */ after: number; agent: boolean; /** Until the first words of the reply, waiting lines left out. */ first: number; /** Until anything at all is said. */ sound: number }
export async function scene(id: string, step: number, at: 'teach' | 'quiz' | 'explain', nudges = [9000, 12_000, 18_000]) {
  const l = { ...fixture('light'), id: `unusual-${id}`, teacher: 'meera' as const }, it = l.steps[step], line = it.slide.lines[1];
  fs.writeFileSync(path.join(DATA, 'lessons', l.id + '.json'), JSON.stringify(l));
  const s = { trace: [], after: 0, agent: false, first: 0, sound: 0 } as unknown as Scene;
  let began = 0, view = '', paused = false, lull = false, stopAt = at === 'teach' ? line.say : '', holdAfter = -1, quietFrom = 0;
  /** The short lines written for the moment, such as the first words while an answer is being made. */
  const short = new Set<string>();
  // A picture isn't drawn, because only the decision to draw matters here.
  const mine = { ...api, wonder: undefined, went: undefined, over: undefined, quiet: undefined, next: undefined, home: undefined, log: undefined, ahead: undefined, draw: async () => {}, cues: async (...a: Parameters<typeof api.cues>) => { const r = await api.cues(...a); for (const k of ['moment', 'still'] as const) if (r[k]) short.add(r[k]!.say); return r; }, judge: async (...a: Parameters<typeof api.judge>) => { const r = await api.judge(...a); s.trace.push(`[what they said was marked as an explanation of the idea: ${r.verdict}]`); return r; }, reply: (i: string, h: string, w: any, each: any, sig: AbortSignal) => api.reply(i, h, w, (p: any) => { if (p.part === 'end' && p.reply.agent) s.agent = true; each(p); }, sig) };
  const quizOn = (i: number) => { const z = l.steps[i]?.quiz; return `a quiz question, waiting for the answer${z ? ` (right, and not to be given away: ${'ABC'[z.answer]}, "${z.options[z.answer]}")` : ''}`; };
  const busy = () => !!(t as any).busy;
  const voice = new Voice((text) => {
    if (text === stopAt) { stopAt = ''; return true; }
    if (holdAfter < 0 || busy()) return false;
    if (holdAfter-- > 0) return false;
    return true;
  }, (text) => {
    if (!began) return;
    const now = Date.now(), quiet = Math.round((now - quietFrom) / 1000), words = t.state.caption;
    if (busy() && quietFrom && quiet >= 3) s.trace.push(`[silence: about ${quiet} s]`);
    // Real speech takes about a second for 14 letters, and what comes next is made meanwhile.
    quietFrom = now + words.length * 70;
    if (!busy()) s.after++; else { s.sound ||= now - began; if (!short.has(text)) s.first ||= now - began; }
    s.trace.push(`${busy() ? 'TEACHER' : 'LESSON CARRIES ON, TEACHER'} (speed ${t.state.speed}): ${words}`);
  });
  const t = s.tutor = new Tutor(voice, mine as any, { checkIn: 20, nudges, afterAnswer: 60, afterMark: 5, afterNudge: 60, unfinished: 60, picture: 10, page: 60, longestHold: 500 });
  t.setMic('on');
  t.subscribe(() => {
    if (!began) return;
    const v = t.state.view, now = v.kind === 'slide' ? `slide "${v.slide.title}"${l.steps.some((x) => x.slide.id === v.slide.id || x.again.id === v.slide.id) ? '' : ' (new, made for this request)'}` : v.kind === 'page' ? `page ${v.cite.label} of the book` : v.kind === 'quiz' ? (v.pick === undefined ? quizOn(v.step) : `quiz, answer taken: ${'ABC'[v.pick]}`) : v.kind;
    if (now !== view) { view = now; s.trace.push(`[screen: ${now}]`); }
    const quiet = !!(t as any).lull && busy() && t.state.mode === 'wait';
    if (quiet && !lull) s.trace.push('[the teacher waits a few seconds for the learner, who says nothing more]');
    lull = quiet;
    if (t.state.paused !== paused) { paused = t.state.paused; s.trace.push(paused ? '[the lesson is paused]' : '[the lesson is no longer paused]'); }
  });
  void t.run(step);
  t.progress({ type: 'read', lesson: { ...l, steps: [] } }); t.progress({ type: 'ready', lesson: l });
  const until = async (ok: () => boolean, ms: number) => { for (const end = Date.now() + ms; Date.now() < end; await wait(10)) if (ok()) return true; return false; };
  /** The teacher has asked for something and waits for it. */
  const waits = () => !!(t as any).waiting && t.state.mode === 'wait';
  if (at === 'teach') await until(() => t.state.caption === line.caption && t.state.mode === 'speak', 9000);
  else {
    await until(() => t.state.view.kind === 'quiz' && t.state.mode === 'wait', 9000);
    if (at === 'explain') { t.pick(it.quiz.answer); await until(() => t.state.view.kind === 'explain' && t.state.mode === 'wait', 9000); }
  }
  await wait(20);
  /** From here on, everything is written down. */
  const begin = () => { if (!began) view = t.state.view.kind === 'slide' ? `slide "${t.state.view.slide.title}"` : t.state.view.kind === 'quiz' ? quizOn(t.state.view.step) : t.state.view.kind; began = quietFrom = Date.now(); s.after = 0; s.first = 0; s.sound = 0; };
  return {
    s, until, waits, begin,
    speak(heard: string) {
      begin();
      if (heard) { const parts = heard.split(' '); t.onStart(); if (parts.length > 2) t.onPartial(parts.slice(0, 3).join(' ')); t.onPartial(heard); } else t.onStart();
      t.onFinal(heard);
    },
    settled: () => !busy() && t.state.mode !== 'think' && (t.state.paused || waits() || t.state.view.kind === 'done'),
    /** Holds a line of the lesson after this many more, so that the learner can speak in the middle of it. */
    hold(n: number) { holdAfter = n; }, holding: () => voice.held && !busy(),
    end() { const now = t.state, x = now.lesson!; return `[at the end: idea on screen "${x.steps[(t as any).current as number]?.idea}"; ideas still to come: ${x.steps.slice((t as any).current + 1).filter((y) => y.state !== 'dropped').map((y) => `"${y.idea}"`).join(', ') || 'none'}; speed ${now.speed} (it was 1); language ${x.lang}; lasting wishes: ${x.wishes?.join(' / ') || 'none'}; ${now.paused ? 'paused' : 'running'}]`; },
  };
}
