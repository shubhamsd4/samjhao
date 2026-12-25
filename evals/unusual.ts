/** Fifty situations nobody planned for, from the learner's words to what the lesson does about them.
 * Real: the server, the lesson code of the browser, every model. Not real: the learner is text, and the voice makes no sound and takes no time.
 * `npx tsx evals/unusual.ts <name of this run> [part of what is said]`. About 50 cents. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { claude, SKETCH } from '../server/claude.ts';
import { spent } from '../server/budget.ts';
import { api } from '../src/lib/api.ts';
import { Tutor, type VoiceLike } from '../src/lib/tutor.ts';
import { fixture } from './lib.ts';
import { FRESH, SITUATIONS, type Situation } from './situations.ts';

const [run = 'run', only = ''] = process.argv.slice(2), PORT = Number(process.env.EVAL_PORT || 3271), AT_ONCE = 8;
const OUT = path.join(import.meta.dirname, 'out'), DATA = path.join(OUT, 'unusual-data');
if (spent() > 32) throw new Error('Too close to the spending limit that was agreed for this.');
fs.mkdirSync(path.join(DATA, 'lessons'), { recursive: true });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const real = globalThis.fetch, base = `http://localhost:${PORT}`;
globalThis.fetch = ((u: any, o: any) => real(typeof u === 'string' && u.startsWith('/') ? base + u : u, o)) as typeof fetch;
const server = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { cwd: path.join(import.meta.dirname, '..'), env: { ...process.env, PORT: String(PORT), SAMJHAO_DATA: DATA, NODE_ENV: 'production' }, stdio: ['ignore', 'ignore', process.env.SHOW ? 'inherit' : 'ignore'] });
process.on('exit', () => server.kill());
for (let n = 0; ; n++) { if (await real(base + '/api/health').then((r) => r.ok, () => false)) break; if (n > 60) throw new Error('The server did not start.'); await wait(250); }

/** Speaks in no time, except the line that the learner interrupts. */
class Voice implements VoiceLike {
  playing = false; progress = 0.5; private end: ((h: 'ended' | 'stopped') => void) | null = null;
  constructor(private stopAt: string, private said: (t: string) => void) {}
  play(text: string, _s: number, on: () => void) {
    this.stop();
    const hold = text === this.stopAt;
    if (hold) this.stopAt = '';
    return new Promise<'ended' | 'stopped'>((r) => {
      this.playing = true; this.said(text); on();
      const done = (h: 'ended' | 'stopped') => { if (this.end !== done) return; clearTimeout(t); this.end = null; this.playing = false; r(h); };
      this.end = done;
      const t = setTimeout(() => done('ended'), hold ? 1e8 : 25);
    });
  }
  stop() { this.end?.('stopped'); } duck() {} speed() {} prepare() {} close() { this.stop(); }
}
interface Got { heard: string; group: string; route: string; ok: boolean; why: string; agent: boolean; first: number; trace: string }

async function once(s: Situation, n: number): Promise<Omit<Got, 'ok' | 'why'>> {
  const l = { ...fixture('light'), id: `unusual-${run.replace(/\W/g, '')}-${n}`, teacher: 'meera' as const }, step = s.step ?? 1, at = s.at ?? 'teach';
  fs.writeFileSync(path.join(DATA, 'lessons', l.id + '.json'), JSON.stringify(l));
  const it = l.steps[step], line = it.slide.lines[1], trace: string[] = [];
  let began = 0, first = 0, agent = false, after = 0, t!: Tutor;
  const phrases = await api.phrases(l.lang, l.teacher), fixed = new Map(Object.values(phrases).map((p) => [p.say, p.caption])), think = phrases.think.say;
  // A picture isn't drawn, because only the decision to draw matters here.
  const mine = { ...api, next: undefined, home: undefined, log: undefined, ahead: undefined, draw: async () => {}, judge: async (...a: Parameters<typeof api.judge>) => { const r = await api.judge(...a); trace.push(`[what they said was marked as an explanation of the idea: ${r.verdict}]`); return r; }, reply: (id: string, h: string, w: any, each: any, sig: AbortSignal) => api.reply(id, h, w, (p: any) => { if (p.part === 'end' && p.reply.agent) agent = true; each(p); }, sig) };
  const voice = new Voice(at === 'teach' ? line.say : '', (text) => {
    if (!began) return;
    const busy = !!(t as any).busy;
    if (!busy) after++;
    if (busy && text !== think) first ||= Date.now() - began;
    trace.push(`${busy ? 'TEACHER' : 'LESSON CARRIES ON, TEACHER'} (speed ${t.state.speed}): ${fixed.get(text) ?? t.state.caption}`);
  });
  t = new Tutor(voice, mine as any, phrases, { checkIn: 20, afterAnswer: 60, afterMark: 5, afterNudge: 60, unfinished: 60, picture: 10, page: 60, longestHold: 500 });
  t.setMic('on');
  let view = '', paused = false, lull = false;
  t.subscribe(() => {
    if (!began) return;
    const v = t.state.view, now = v.kind === 'slide' ? `slide "${v.slide.title}"${l.steps.some((x) => x.slide.id === v.slide.id || x.again.id === v.slide.id) ? '' : ' (new, made for this request)'}` : v.kind === 'page' ? `page ${v.cite.label} of the book` : v.kind === 'quiz' ? (v.pick === undefined ? 'a quiz question, waiting for the answer' : `quiz, answer taken: ${'ABC'[v.pick]}`) : v.kind;
    if (now !== view) { view = now; trace.push(`[screen: ${now}]`); }
    const quiet = !!(t as any).lull && !!(t as any).busy && t.state.mode === 'wait';
    if (quiet && !lull) trace.push('[the teacher waits a few seconds for the learner, who says nothing more]');
    lull = quiet;
    if (t.state.paused !== paused) { paused = t.state.paused; trace.push(paused ? '[the lesson is paused]' : '[the lesson is no longer paused]'); }
  });
  void t.run(step);
  t.progress({ type: 'read', lesson: { ...l, steps: [] } }); t.progress({ type: 'ready', lesson: l });
  const until = async (ok: () => boolean, ms: number) => { for (const end = Date.now() + ms; Date.now() < end; await wait(10)) if (ok()) return true; return false; };
  if (at === 'teach') await until(() => t.state.caption === line.caption && t.state.mode === 'speak', 9000);
  else {
    await until(() => t.state.view.kind === 'quiz' && t.state.mode === 'wait', 9000);
    if (at === 'explain') { t.pick(it.quiz.answer); await until(() => t.state.view.kind === 'explain' && t.state.mode === 'wait', 9000); }
  }
  await wait(20);
  began = Date.now(); view = t.state.view.kind === 'slide' ? `slide "${t.state.view.slide.title}"` : t.state.view.kind === 'quiz' ? 'a quiz question, waiting for the answer' : t.state.view.kind;
  if (s.heard) { const parts = s.heard.split(' '); t.onStart(); if (parts.length > 2) t.onPartial(parts.slice(0, 3).join(' ')); t.onPartial(s.heard); }
  else t.onStart();
  t.onFinal(s.heard);
  if (!s.heard) await wait(300);
  const line1 = trace.length;
  // Everything up to the point where the lesson has gone on for a line or two, or waits for the learner.
  await until(() => !(t as any).busy && t.state.mode !== 'think' && (after >= 2 || t.state.paused || (!!(t as any).waiting && t.state.mode === 'wait') || t.state.view.kind === 'done' || (!s.heard && trace.length === line1)), 60_000);
  await wait(60);
  const now = t.state, lesson = now.lesson!, here = (t as any).current as number;
  trace.push(`[at the end: idea on screen "${lesson.steps[here]?.idea}"; ideas still to come: ${lesson.steps.slice(here + 1).filter((x) => x.state !== 'dropped').map((x) => `"${x.idea}"`).join(', ') || 'none'}; speed ${now.speed} (it was 1); language ${lesson.lang}; lasting wishes: ${lesson.wishes?.join(' / ') || 'none'}; ${now.paused ? 'paused' : 'running'}]`);
  t.close();
  return { heard: s.heard, group: s.group, route: s.route, agent, first, trace: trace.slice(0, 40).join('\n') };
}

/** Marked by a model that isn't told whether this is the code from before or after a change. */
async function mark(s: Situation, trace: string): Promise<{ ok: boolean; why: string }> {
  const l = fixture('light'), it = l.steps[s.step ?? 1], at = s.at ?? 'teach';
  return JSON.parse(await claude('mark', `You mark how a live voice teacher dealt with something a learner said, in Hindi, English or a mix. You get what happened, in order, and what a good teacher would have done, which was written down before.
ok = true only if the learner got what they needed: every part marked as needed was really done or plainly answered, nothing false was taught, and the teacher did not claim or promise anything that did not then happen. A thing counts as done only if the record shows it. Something said to happen later counts if the state at the end is set up for it.
ok = false if the words were ignored, or only part of them was acted on without saying so, or the wrong thing was done.
Do not mark style, small slips of grammar, or a short "one second" or "let us pick up where we stopped" line, or the lesson repeating the line that was interrupted. Speeds: below 1 is slower.
why: at most 30 words.`, `THE LESSON: ${l.title}. Ideas in order: ${l.steps.map((x) => `"${x.idea}"`).join(', ')}.
ON SCREEN: "${it.idea}"${at === 'quiz' ? `, during its quiz: ${it.quiz.ask} ${it.quiz.options.map((o, i) => `${'ABC'[i]}: ${o}`).join('; ')} (right: ${'ABC'[it.quiz.answer]})` : at === 'explain' ? `. The teacher had just asked them to explain it back: ${it.explain.ask.caption}` : `. The teacher was saying: ${it.slide.lines[1].caption}`}
THE LEARNER SAID: ${s.heard || '(a noise, no words)'}
A GOOD TEACHER: ${s.should}

WHAT HAPPENED THEN:
${trace}`, { model: SKETCH, schema: { type: 'object', additionalProperties: false, required: ['why', 'ok'], properties: { why: { type: 'string' }, ok: { type: 'boolean' } } } }));
}

const before = spent(), got: Got[] = [], jobs = (process.env.FRESH ? FRESH : SITUATIONS).map((s, n) => ({ s, n })).filter(({ s }) => only.toLowerCase().split('|').some((x) => s.heard.toLowerCase().includes(x)));
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let j; (j = jobs.shift()); ) {
    if (spent() > 33) { console.log('Stopped: the shared total reached $33.'); return; }
    try { const r = await once(j.s, j.n), m = process.env.NO_MARK ? { ok: true, why: '' } : await mark(j.s, r.trace); got[j.n] = { ...r, ...m }; }
    catch (e) { got[j.n] = { heard: j.s.heard, group: j.s.group, route: j.s.route, ok: false, why: 'threw: ' + (e as Error).message.slice(0, 200), agent: false, first: 0, trace: '' }; }
  }
}));
const all = got.filter(Boolean), good = all.filter((g) => g.ok).length;
const mid = (a: number[]) => { const s = a.filter(Boolean).sort((x, y) => x - y); return s[s.length >> 1] ?? 0; };
for (const g of all) console.log(`${g.ok ? '✓' : '✗'} ${g.agent ? 'agent' : 'usual'}${g.route !== 'any' && (g.route === 'agent') !== g.agent ? ' (should be ' + g.route + ')' : ''} ${String(g.first).padStart(5)} ms  ${g.heard || '(noise)'}${g.ok ? '' : `\n      ${g.why}`}`);
console.log(`\n${run}: ${good}/${all.length} handled well`);
for (const k of new Set(all.map((g) => g.group))) { const x = all.filter((g) => g.group === k); console.log(`  ${k}: ${x.filter((g) => g.ok).length}/${x.length}`); }
const due = all.filter((g) => g.route === 'agent'), plain = all.filter((g) => g.route === 'usual');
console.log(`reached the agent when it should: ${due.filter((g) => g.agent).length}/${due.length}; went there when it should not: ${plain.filter((g) => g.agent).length}/${plain.length}`);
console.log(`first words, without the voice: agent ${mid(all.filter((g) => g.agent).map((g) => g.first))} ms, usual ${mid(all.filter((g) => !g.agent).map((g) => g.first))} ms (median). $${(spent() - before).toFixed(3)}`);
fs.writeFileSync(path.join(OUT, `unusual-${run}${only ? '-part' : ''}.json`), JSON.stringify(got, null, 1));
process.exit(0);
