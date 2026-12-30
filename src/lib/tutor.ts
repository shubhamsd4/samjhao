import { isFilm } from '../../shared/play/scene.ts';
import { fits } from '../../shared/types.ts';
import { modeOf, type Mode as LessonMode } from '../../shared/modes.ts';
import { isGoOn, added, isNod, isUnderstood, isUnsure, isUnfinished, command, isFiller, spokenOption, withoutStop } from '../../shared/commands.ts';
import type { Cue, CueAsk } from '../../shared/cues.ts';
import { ready } from '../../shared/ready.ts';
import type { HelpFor } from '../../shared/help.ts';
import type { Activity, CheckPart, Cite, Command, Glance, Learner, Look, LookAsk, Past, Seems, With, Lesson, Line, MadeSlide, Photo, Progress, Why, Reply, ReplyPart, Site, Slide, Step } from '../../shared/types.ts';
import type { AskAt, Outcome, Tried } from '../../shared/student.ts';
import type { Where } from './api.ts';
import type { Guessed } from './sketch.ts';

export type View =
  | { kind: 'prep' }
  /** The idea they chose is still being written. */
  | { kind: 'soon'; step: number }
  | { kind: 'slide'; step: number; slide: Slide }
  | { kind: 'clip'; step: number }
  | { kind: 'page'; cite: Cite }
  | { kind: 'quiz'; step: number; pick?: number }
  | { kind: 'explain'; step: number }
  | { kind: 'home'; step: number; activity: Activity }
  /** One quick question that finds out why the learner is stuck. */
  | { kind: 'check'; step: number; ask: Line; answered?: boolean }
  | { kind: 'done' };

export type Mode = 'speak' | 'listen' | 'think' | 'wait';
export type { Outcome };

export interface State {
  lesson: Lesson | null;
  building: boolean;
  view: View;
  mode: Mode;
  caption: string;
  heard: string;
  focus: string[];
  /** The furthest item reached on a made slide, so pictures build up and never go backwards. */
  reached: number;
  cite?: Cite;
  /** Web pages the current answer came from. */
  sites?: Site[];
  /** The current answer is the tutor's own knowledge, not the source. */
  own: boolean;
  paused: boolean;
  muted: boolean;
  speed: number;
  captions: boolean;
  mic: 'asking' | 'on' | 'blocked' | 'offline';
  /** With no internet the lesson waits, and goes on where it was. */
  net: 'ok' | 'slow' | 'down';
  /** The teacher's voice doesn't come, though the internet is there. Lines are shown long enough to read. */
  noVoice: boolean;
  outcomes: Record<number, Outcome>;
  error: string;
  /** Something went wrong just now, shown on the screen for a moment. It is never spoken. */
  notice: string;
  /** How the explanation that is being answered was, for the teacher's face. */
  verdict?: 'yes' | 'partly' | 'no';
  pictures: Record<string, string>;
  photos: Record<string, Photo>;
  camera: boolean;
  /** The teacher noticed that the learner is busy, and is waiting for them. */
  holding: boolean;
  /** What the tutor says while the lesson is paused. */
  care: { text: string; aloud: boolean } | null;
  /** Who they can call, from the moment it is known until the lesson goes on. */
  help: HelpFor[] | null;
  /** The learner's guess on one slide. It stays next to the outcome until the slide is left. */
  guess: { slide: string; ask: Line; open: boolean; text: string; marks: string[] } | null;
}

export interface VoiceLike { playing: boolean; progress: number; play(text: string, speed: number, onStart: () => void): Promise<'ended' | 'stopped'>; stop(): void; duck(on: boolean): void; speed(x: number): void; prepare(texts: string[]): void; /** When a line can be heard at once. */ ready?(text: string): Promise<void>; close(): void }
export interface ApiLike {
  reply(id: string, heard: string, at: Where, each: (p: ReplyPart | { part: 'error' }) => void, signal: AbortSignal, frame?: string): Promise<void>;
  ahead?(id: string, heard: string, at: Where): void;
  /** Writes what the teacher says at these moments. Whatever is missing isn't said. */
  cues?(id: string, keys: Cue[], ask: CueAsk): Promise<Said>;
  next?(id: string, after: number, learner: Learner, each: (p: Progress) => void, chosen?: boolean): Promise<void>;
  home?(id: string): Promise<Activity | null>;
  /** A question about the learner themselves, or null when this is no time for one. */
  wonder?(id: string, at: AskAt, w: { step: number; line: string; recent: string[]; heard?: string }): Promise<Line | null>;
  /** Hands over what they said about themselves before the lesson. When that calls for another lesson, it arrives like the first. */
  fit?(id: string, said: { asked: string; heard: string }[], each: (p: Progress) => void, signal: AbortSignal): Promise<void>;
  /** `tried` is what seemed to help or not, so the teacher learns how this learner learns. */
  went?(id: string, step: string, outcome: Outcome, answer?: Learner['answers'][0], tried?: Tried[]): void;
  over?(id: string, done?: boolean): void;
  mode?(id: string, step: number, mode: LessonMode): Promise<{ mode: LessonMode; wishes: string[]; lang: Lesson['lang']; steps: Step[] }>;
  quiet?(id: string, at: Where): void;
  guess?(id: string, step: number, g: Guessed): Promise<Line | null>;
  stuck?(id: string, step: number, learner: Learner): Promise<{ think: Line; ask: Line } | null>;
  check?(id: string, step: number, heard: string, each: (p: CheckPart | { part: 'error' }) => void): Promise<void>;
  /** Keeps a local record of what was heard and what the tutor did about it. */
  log?(id: string, heard: string, did: string): void;
  asks?(id: string, line: string, heard: string): Promise<boolean>;
  judge(id: string, step: number, heard: string, frame?: string): Promise<{ verdict: 'yes' | 'partly' | 'no' | 'aside'; line: Line; other?: boolean }>;
  draw(id: string, slide: string, each: (svg: string | null, photo?: Photo) => void): Promise<void>;
}
type Said = Partial<Record<Cue, Line>>;
export interface Timing { checkIn: number; checkAgain: number; cue: number; still: number; nudges: number[]; falseAlarm: number; finalWait: number; afterAnswer: number; afterMark: number; afterNudge: number; /** The same, once they are seen to be back with the lesson. */ afterBack: number; /** The longest that a sentence goes on while the words that break into it are being voiced. */ cutBy: number; longestHold: number; pen: number; freshLook: number; trying: number; unfinished: number; picture: number; page: number; blank: number; chat: number; bare: number; ask: number; reply: number }
const TIMING: Timing = { checkIn: 700, checkAgain: 150_000, cue: 2500, still: 8000, nudges: [9000, 12_000, 18_000], falseAlarm: 1600, finalWait: 5000, afterAnswer: 2600, afterMark: 500, afterNudge: 9000, afterBack: 6000, cutBy: 1500, longestHold: 120_000, pen: 20_000, freshLook: 15_000, trying: 240_000, unfinished: 2200, picture: 12_000, page: 12_000, blank: 400, chat: 600, bare: 3000, ask: 1500, reply: 5500 };

/** Leaves the current part of the lesson. */
class Jump extends Error { constructor(readonly to: 'next' | 'close' | 'go') { super(to); } }
/** The learner said something new, so what was being answered no longer matters. */
class Stale extends Error {}

/** What is said, one after the other, when a question is met with silence. After the last wait the teacher takes the question over. */
/** The words that are kept ready, and what they are for. */
const KEPT = ['call', 'gone', 'sleepy', 'thumb'] as const;
type Kept = (typeof KEPT)[number];
const KEEPS: Partial<Record<Why, Kept>> = { phone: 'call', gone: 'gone', tired: 'sleepy', thumb: 'thumb' };
const NUDGES: Record<Wait['kind'], Cue[]> = { quiz: ['quiz1', 'quiz2', 'quiz3'], explain: ['explain1', 'explain2', 'explain3'], check: ['check1', 'check2', 'check3'], guess: ['guess1'], end: [] };
type Wait = { kind: 'guess' | 'quiz' | 'explain' | 'check' | 'end'; resolve: (heard: string | number | null) => void };
const later = <T>() => { let resolve!: (v: T) => void; const promise = new Promise<T>((r) => { resolve = r; }); return { promise, resolve }; };
const SPEEDS = [1, 1.25, 1.5, 0.8];
/** A long line in parts of a few sentences, at most about 100 letters each. Kept whole when the spoken and shown sentences don't match up. */
export function pieces(line: Line): Line[] {
  if (line.caption.length <= 110) return [line];
  const cut = (s: string) => s.match(/[^.?!।]*(?:[.?!।](?!\s|$)[^.?!।]*)*[.?!।]+["”’)]*(?:\s+|$)|[^.?!।]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [s];
  const say = cut(line.say), shown = cut(line.caption);
  if (say.length < 2 || say.length !== shown.length) return [line];
  const out: Line[] = [];
  shown.forEach((c, i) => {
    const last = out.at(-1);
    if (last && last.caption.length + c.length < 100) { last.caption += ` ${c}`; last.say += ` ${say[i]}`; } else out.push({ ...line, say: say[i], caption: c });
  });
  return out;
}


/** Everything an idea has to say, always in the same order. */
const spokenLines = (s: Step): (Line | undefined)[] => {
  const q = s.quiz as Step['quiz'] | undefined, made = s.slide?.kind === 'made' ? s.slide : null;
  return [made?.guess?.ask, q && { say: q.say, caption: q.ask, focus: [] }, q?.right, q?.wrong, (s.explain as Step['explain'] | undefined)?.ask, ...(s.slide?.lines ?? []), ...(s.again?.lines ?? [])];
};

export class Tutor {
  state: State = {
    lesson: null, building: true, view: { kind: 'prep' }, mode: 'wait', caption: '', heard: '', focus: [], reached: 0, own: false,
    paused: false, muted: false, speed: 1, captions: true, mic: 'asking', net: 'ok', noVoice: false, outcomes: {}, error: '', notice: '', pictures: {}, photos: {}, camera: false, holding: false, care: null, help: null, guess: null,
  };
  private listeners = new Set<() => void>();
  private time: Timing;
  private waiting: Wait | null = null;
  /** An answer given while the question was still being read out. */
  private early: { kind: Wait['kind']; value: string | number } | null = null;
  private skipLine = false;
  /** A short pause after an answer, or while the page is shown. */
  private lull = false;
  private saying = '';
  private busy: { promise: Promise<void>; resolve: () => void } | null = null;
  private changed = later<void>();
  private turn = 0;
  private jump: Jump | null = null;
  private rewind = false;
  private alarm?: ReturnType<typeof setTimeout>;
  private finalTimer?: ReturnType<typeof setTimeout>;
  private lastPartial = '';
  /** Words the tutor hasn't answered yet. If the learner goes on talking, both parts are answered together. */
  private unanswered = '';
  /** Words that were acted on before the final text came, so a late final isn't handled twice. */
  private forced = 0;
  /** Most of the interrupted line was already said, so it isn't said again. */
  private enough = false;
  /** The lesson was left for a question, theirs or the teacher's. Until a moment after it is taken up again, "aage badhiye" means: carry on from there. */
  private aside = false;
  private asideTill = 0;
  /** What they are saying now asks for that. */
  private onward = false;
  private history: { heard: string; said: string }[] = [];
  private abort: AbortController | null = null;
  private closed = false;
  private clipDone: (() => void) | null = null;
  private resumeView: { view: View; focus: string[]; caption: string; reached: number } | null = null;
  private drawing = new Map<string, Promise<void>>();

  constructor(private voice: VoiceLike, private api: ApiLike, timing: Partial<Timing> = {}) { this.time = { ...TIMING, ...timing }; }

  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  snapshot = () => this.state;
  private set(p: Partial<State>) {
    // However a pause ends, what was being said about it ends too.
    if (p.paused === false && this.state.help) p = { ...p, help: null };
    if (p.paused === false && this.state.care) { p = { ...p, care: null }; if (this.state.care.aloud) this.voice.stop(); }
    if (p.paused !== undefined) this.lent = false;
    this.state = { ...this.state, ...p };
    this.listeners.forEach((f) => f());
    const c = this.changed; this.changed = later(); c.resolve();
  }
  /** Waits until something about the lesson is true. */
  private async until(ok: () => boolean) { while (!ok()) { if (this.closed) throw new Jump('close'); if (this.jump?.to === 'go') throw this.jump; await this.changed.promise; } if (this.closed) throw new Jump('close'); }

  // ---------- The lesson arriving ----------

  progress(p: Progress) {
    if (p.type === 'in' || p.type === 'ask') return; // The page deals with these.
    if (p.type === 'error') return this.set({ error: p.message, building: false });
    if (p.type === 'read') return this.set({ lesson: p.lesson });
    if (p.type === 'ready') return this.set({ lesson: p.lesson, building: false });
    const l = this.state.lesson;
    if (!l) return;
    if (p.type === 'plan') return this.reorder(p.steps);
    if (p.type === 'refit') { this.opened = false; this.fitting = false; this.meanwhile.delete('opening'); this.told.delete('opening'); this.failed.clear(); return this.set({ lesson: { ...l, steps: [], intro: [] }, building: true, error: '' }); }
    if (p.type === 'intro') { this.opened = true; this.voice.prepare(p.lines.map((x) => x.say)); return this.set({ lesson: { ...l, intro: p.lines } }); }
    if (p.type === 'title') return this.set({ lesson: { ...l, title: p.title, keyterms: p.keyterms } });
    // The ideas may have been put in another order since this was sent.
    const steps = [...l.steps], known = p.type === 'step' ? steps.findIndex((s) => s?.id === p.step.id) : -1, at = known >= 0 ? known : p.index;
    if (steps[at]?.state === 'dropped') return;
    steps[at] = p.step;
    // A slide that is already showing grows as its lines arrive.
    const grown = (v: View): View => (v.kind === 'slide' && p.type === 'step' && v.slide.id === p.step.slide.id ? { ...v, slide: p.step.slide } : v);
    if (this.resumeView) this.resumeView.view = grown(this.resumeView.view);
    this.set({ lesson: { ...l, steps }, view: grown(this.state.view) });
    if (p.type === 'step' && (at === this.firstOpen() || at === this.current)) this.voice.prepare(p.step.slide.lines.map((x) => x.say));
  }
  /** The ideas changed places, so everything kept by position moves with them. */
  private reorder(steps: Step[], more: Partial<Lesson> = {}) {
    const l = this.state.lesson!, to = (i: number) => steps.findIndex((s) => s?.id === l.steps[i]?.id);
    const outcomes = Object.fromEntries(Object.entries(this.state.outcomes).flatMap(([i, o]) => (to(+i) >= 0 ? [[to(+i), o]] : [])));
    if (to(this.current) >= 0) this.current = to(this.current);
    this.set({ lesson: { ...l, ...more, steps }, outcomes });
  }
  private current = -1;
  /** The idea the learner chose from the list. */
  private goal = '';
  private pending = 0;
  private learner: Learner = { answers: [], said: [] };
  private note(p: Partial<Learner['answers'][0]>) {
    const idea = this.stepAt(this.current)?.idea ?? '', last = this.learner.answers.at(-1);
    if (last?.idea === idea) Object.assign(last, p); else this.learner.answers.push({ idea, ...p });
  }
  /** Asks for the next idea to be written, now that something is known about how the learner is doing. */
  private askNext(after: number, chosen = false) {
    const l = this.state.lesson;
    if (!l || !this.api.next || this.pending || !this.needsWriting(after)) return;
    this.pending++;
    this.api.next(l.id, after, structuredClone(this.learner), (p) => { if (p.type !== 'error') this.progress(p); else throw new Error(p.message); }, chosen)
      .catch((e: Error) => { if (this.closed) return; console.error(e); const s = this.stepAt(after + 1); if (s?.state === 'planned' || s?.state === 'writing' || (s && !fits(s, this.state.lesson!))) { this.failed.add(after + 1); } })
      .finally(() => { this.pending--; this.set({}); });
  }
  /** The next idea to teach hasn't been written, or was written before the learner asked for another way. */
  private needsWriting(after: number) { const s = this.state.lesson!.steps.find((x, i) => i > after && x && x.state !== 'dropped' && x.state !== 'known'); return !!s && (s.state === 'planned' || (!!this.api.next && s.state !== 'writing' && !fits(s, this.state.lesson!))); }
  private failed = new Set<number>();
  private settled(i: number) { const s = this.stepAt(i); if (this.api.next && s && i > this.current && !this.failed.has(i) && !fits(s, this.state.lesson!)) return false; return this.failed.has(i) || !['writing', 'planned'].includes(this.stepAt(i)?.state ?? 'planned'); }
  private firstOpen() { return this.state.lesson!.steps.findIndex((s) => s?.state !== 'dropped'); }

  // ---------- Teaching ----------

  private opened = false;
  /** Runs the whole lesson. `from` is where to pick up after a reload. */
  async run(from = 0, onStep: (i: number) => void = () => {}, hello = false, words: Promise<Line | null> | null = null) {
    let i = from, chosen = from, opened = false;
    void this.findHome();
    for (;;) try {
      if (!opened) {
      opened = true;
      if (from === 0) this.set({ mode: 'wait', caption: '' });
      // Written while they were typing, so the lesson starts with a voice.
      // On a weak connection whatever comes first is said first: nothing that is on its way is thrown away for being late.
      const scene = () => ({ id: 'opening', kind: 'made', title: this.state.lesson!.title || this.state.lesson!.topic || '' }) as MadeSlide;
      if (from === 0 && words) void this.until(() => !!this.state.lesson).then(() => { this.wonderSoon('start'); void this.writeWait(scene(), -1); }).catch(() => {});
      const first = words && await Promise.race([words, this.until(() => this.opened && !!this.state.lesson?.intro.length).then(() => null, () => null), this.rest(9000).then(() => null)]);
      if (words) hello = false;
      if (first && !this.closed) { this.keepLately(first); await this.part(() => this.say(first)); }
      await this.until(() => !!this.state.lesson || !this.state.building);
      if (!this.state.lesson) return;
      // Said while the first slide is being written, so it never adds to the wait.
      if (from === 0) {
        // Someone who has met this teacher doesn't need the name again.
        // "Aage badho" here means: start teaching.
        await this.part(async () => {
          // Asked for before the greeting, so that it is there when the greeting ends.
          this.wonderSoon('start');
          if (hello) await this.cue('hello');
          await this.meet();
          await this.sayAll(() => this.state.lesson!.intro, () => !this.opened && this.state.building, async () => { void this.writeWait(scene(), -1); });
          // The first idea may still be being written. The teacher goes on talking about the subject.
          await this.fillIn(scene(), () => this.firstReady() || !this.state.building);
        });
      }
      if (!this.firstReady()) this.set({ mode: 'think', caption: '' });
      while (await this.part(() => this.awaited(() => this.firstReady() || !this.state.building)));
      if (this.state.error && !this.firstReady()) return;
      }
      for (; ; i++) {
        await this.until(() => !!this.stepAt(i) || !this.state.building);
        if (!this.stepAt(i)) break;
        // After going back to an earlier idea, what is already behind the learner isn't taught again.
        if (i !== chosen && this.state.outcomes[i]) continue;
        // The learner chose this one, so exactly this one is written, and they see at once that it is coming.
        if (i === chosen && this.goal && this.stepAt(i)?.id === this.goal && !this.settled(i)) {
          const here = () => { const at = this.state.lesson!.steps.findIndex((s) => s?.id === this.goal); if (at >= 0) i = chosen = at; return i; };
          this.show({ kind: 'soon', step: i });
          this.askNext(i - 1, true);
          await this.part(() => this.cue('soon', { next: i }, () => this.settled(here())));
          // Another idea may have been on its way already. Ideas can move while it is written.
          while (!this.settled(here())) {
            this.show({ kind: 'soon', step: i });
            this.set({ mode: 'think', caption: '' });
            await this.awaited(() => !this.pending || this.settled(here()));
            if (!this.settled(i)) { this.askNext(i - 1, true); if (!this.pending) break; }
          }
        }
        if (!this.settled(i)) {
          this.askNext(i - 1);
          // Said while the idea is still being written, so there is no silence.
          if (this.current >= 0 && i !== chosen) await this.part(() => this.cue('next', { next: i }, () => this.settled(i)));
          if (!this.settled(i)) this.set({ mode: 'think', caption: '' });
          await this.awaited(() => !this.pending || this.settled(i));
          this.askNext(i - 1);
          if (!this.settled(i)) this.set({ mode: 'think', caption: '' });
          await this.awaited(() => this.settled(i) || (!this.state.building && !this.pending));
        }
        // The rest may have been planned anew meanwhile, with nothing left to teach.
        if (!this.stepAt(i)) break;
        if (this.stepAt(i)!.state === 'known') { this.mark(i, 'known'); if (this.stepAt(i - 1)?.state !== 'known') await this.part(() => this.cue('known', { next: i })); continue; }
        if (!['slide', 'full'].includes(this.stepAt(i)!.state)) { if (this.failed.has(i)) this.trouble(); continue; }
        if (this.stepAt(i)!.basic) await this.part(() => this.cue('basic', { next: i }));
        onStep(i);
        this.current = i;
        await this.teach(i);
        await this.offerHome(i);
        const how = this.state.outcomes[i];
        // Never between an idea that was only told and the next one, and never after a miss.
        if (this.stepAt(i)?.check !== false && (how === 'first' || how === 'second') && this.stepAt(i + 1)) await this.part(() => this.wonder(how === 'first' ? 'right' : 'confused'));
      }
      // Not one idea could be written: that is a failure and not the end of a lesson.
      if (this.state.lesson!.steps.length && this.state.lesson!.steps.every((s) => s?.state === 'dropped')) return this.set({ error: 'The lesson could not be made. Please try again.', mode: 'wait', caption: '' });
      await this.finish();
      return;
    } catch (e) {
      if (e instanceof Jump && e.to === 'go') { this.jump = null; const at = this.state.lesson!.steps.findIndex((s) => s?.id === this.goal); if (at >= 0) i = at; chosen = i; continue; }
      if (e instanceof Jump && e.to === 'close') return;
      // A wish to move on never ends the lesson, unless there is nothing left. An idea already begun isn't told again.
      if (e instanceof Jump) { this.jump = null; if (!this.state.building && !this.stepAt(i)) return; if (this.current === i) i++; continue; }
      console.error(e);
      this.set({ error: 'The lesson stopped. Reload the page to carry on from here.' });
      return;
    }
  }
  private firstReady() { return !!this.state.lesson?.steps.some((s) => s && (s.state === 'slide' || s.state === 'full')); }
  private stepAt(i: number): Step | undefined { return this.state.lesson?.steps[i]; }

  private async teach(i: number) {
    const step = () => this.stepAt(i)!;
    this.set({ guess: null });
    this.asking = null;
    this.ahead(step().slide, i);
    this.lookAhead(i);
    // Nothing will be asked about this one, so the next idea is written while it is told.
    const asks = () => step().check !== false;
    if (!asks()) this.until(() => step().state === 'full' && !this.state.building && !this.pending).then(() => { if (this.current === i) this.askNext(i); }).catch(() => {});
    // The question's picture is drawn while the idea is still being explained.
    this.until(() => step().state === 'full' || step().state === 'dropped').then(() => { if (step().quiz.picture) this.drawSoon(step().quiz.picture!); }).catch(() => {});
    await this.part(async () => {
      const s = step().slide;
      if (clipOf(step())) await this.clip(i);
      this.show({ kind: 'slide', step: i, slide: s });
      this.voice.prepare(s.lines.map((x) => x.say));
      await this.sayAll(() => step().slide.lines, () => !!step().more, async (k) => { await this.pictured(step().slide, k); return this.guess(i, k); });
    });
    const written = () => step().state === 'full' || step().state === 'dropped' || (!this.state.building && !this.pending);
    await this.part(() => this.fillIn(step().slide, written, i));
    await this.awaited(written);
    if (step().state !== 'full') return;
    if (!asks()) { await this.part(() => this.rest(this.time.afterMark)); return this.mark(i, 'first'); }
    let known = false, seenAgain = false;
    const again = async (words = this.write(['again'])) => {
      seenAgain = true;
      this.ahead(step().again, i);
      await this.sayFrom(words, 'again');
      const s = step().again;
      this.show({ kind: 'slide', step: i, slide: s });
      await this.sayAll(() => s.lines, undefined, (k) => this.pictured(s, k));
    };
    let silent = false;
    const skipped = await this.part(async () => {
      let words: Promise<Said> | undefined;
      const got = await this.quiz(i, () => { words = this.write(['again']); });
      if (got === null) { silent = true; return; }
      known = got;
      if (this.stepAt(i + 1)) this.wonderSoon(got ? 'right' : 'confused');
      if (!known) await again(words);
    });
    // They said nothing at all, so it was told. That is no mistake of theirs.
    if (silent && !skipped) { this.askNext(i); this.mark(i, 'skipped'); return this.empty(); }
    if (skipped) { this.note({ skipped: true }); this.askNext(i); return this.mark(i, 'skipped'); }
    // Someone who is doing well isn't made to prove it twice. Someone who was right but looked unsure is asked why, so that it stays.
    if (known && step().quick && !this.doubtful) return this.mark(i, 'first');
    let passed = false;
    const left = await this.part(async () => { const got = await this.explain(i, () => seenAgain, again); passed = !!got; silent = got === null; });
    if (silent && !left) { this.mark(i, 'skipped'); return this.empty(); }
    this.mark(i, left ? 'skipped' : !passed ? 'missed' : known && !seenAgain ? 'first' : 'second');
  }
  /** Pictures that will not get any fuller, because they are finished or could not be made. */
  private finished = new Set<string>();
  private waitedFor = new Map<string, number>();
  /** Whether part `n` of a slide's picture is on the screen. */
  private shows(s: Slide | MadeSlide, n: number): boolean {
    if (s.kind !== 'made' || (s.visual.type !== 'diagram' && s.visual.type !== 'photo')) return true;
    if (this.state.photos[s.id] || (s.visual.type === 'photo' && s.visual.photo)) return true;
    const svg = this.state.pictures[s.id] ?? (s.visual.type === 'diagram' ? s.visual.svg : undefined);
    if (!svg) return false;
    // A scene is there as soon as its world and first things are; later sentences need to know how it moves.
    if (isFilm(svg)) return this.finished.has(s.id) || !this.drawing.has(s.id) || (n <= 1 ? svg.includes('"k":"thing"') : svg.includes(`"k":"try","label":"${n}"`));
    return this.finished.has(s.id) || !this.drawing.has(s.id) || [...svg.matchAll(/data-part="(\d+)"/g)].some((m) => Number(m[1]) >= n);
  }
  /** Whether waiting could still bring it. */
  private coming(s: Slide | MadeSlide, n: number, most = this.time.picture) { return this.drawing.has(s.id) && !this.finished.has(s.id) && !this.shows(s, n) && (this.waitedFor.get(s.id) ?? 0) < most; }
  /** While the picture is drawn the teacher already teaches, without it. A sentence that points at the picture comes when that part is there, and after a short silence it is said anyway. */
  private async pictured(s: Slide | MadeSlide, k: number) {
    const quiet = () => this.waitedFor.get(s.id) ?? 0, here = () => !this.coming(s, k + 1, this.time.bare);
    // Only silence counts. What is said meanwhile is teaching, not waiting.
    const wait = async (ms: number) => { const t = Date.now(); await this.soon(here, Math.max(0, Math.min(ms, this.time.bare - quiet()))); this.waitedFor.set(s.id, quiet() + Date.now() - t); };
    if (here()) return;
    const words = this.told.has(s.id) ? null : this.writeWait(s);
    await wait(this.time.blank);
    if (here()) return;
    if (words) {
      this.told.add(s.id);
      await this.sayFrom(words, 'drawing', here);
      if (here()) return;
      await wait(this.time.chat);
      if (here()) return;
      await this.sayFrom(words, 'drawing2', here);
      if (here()) return;
    }
    await wait(this.time.bare);
  }
  /** Goes on teaching with a new example while something is being written. Each is said once. */
  private async fillIn(s: Slide | MadeSlide, ready: () => boolean, step?: number) {
    if (ready() || this.told.has(s.id)) return;
    this.told.add(s.id);
    const words = this.writeWait(s, step);
    await this.sayFrom(words, 'drawing', ready);
    if (!ready()) await this.sayFrom(words, 'drawing2', ready);
  }
  private told = new Set<string>();
  private meanwhile = new Map<string, Promise<Said>>();
  /** What is taught while a picture is being drawn, until the picture can be pointed at. Written and voiced as soon as the drawing starts, so that there is no silence first. */
  private writeWait(s: Slide | MadeSlide, step?: number) {
    let w = this.meanwhile.get(s.id);
    if (!w) {
      w = this.write(['drawing', 'drawing2'], { ...(s.kind === 'made' ? { line: s.title } : {}), ...(step === undefined ? {} : { step }) });
      this.meanwhile.set(s.id, w);
      void w.then((x) => this.voice.prepare([x.drawing?.say, x.drawing2?.say].filter((y): y is string => !!y)));
    }
    return w;
  }
  /** Starts a slide's drawing, together with what is said meanwhile. */
  private ahead(s: Slide | MadeSlide, step: number) { this.drawSoon(s); if (this.coming(s, 1) || this.stepAt(step)?.state === 'slide') void this.writeWait(s, step); }
  /** Ideas that were already guessed at, so nobody is asked twice. */
  private guessed = new Set<string>();
  private drewAt = 0;
  /** Stops before the outcome and lets the learner guess. What it returns is said once the outcome has been shown. */
  private async guess(i: number, k: number): Promise<(() => Promise<void>) | void> {
    const s = this.stepAt(i)!.slide, g = s.kind === 'made' ? s.guess : undefined;
    // Someone who was just asked something by the teacher isn't asked again.
    if (!g || g.before !== k + 1 || !this.api.guess || this.guessed.has(s.id) || Date.now() - this.askedAt < 20_000) return;
    // Nobody can guess from a picture that isn't there, so then it is simply told.
    if (!this.shows(s, k)) { this.guessed.add(s.id); return; }
    this.set({ guess: { slide: s.id, ask: g.ask, open: true, text: '', marks: [] } });
    await this.say(g.ask);
    const text = String(await this.hear('guess') ?? ''), marks = this.state.guess?.marks ?? [];
    this.guessed.add(s.id);
    this.askedAt = Date.now();
    const any = !!text || marks.length > 0;
    this.set({ guess: any ? { slide: s.id, ask: g.ask, open: false, text, marks } : null });
    const svg = this.state.pictures[s.id] || (s.kind === 'made' && s.visual.type === 'diagram' && s.visual.svg) || '';
    let said: Line | null = null;
    const ready = any ? this.api.guess(this.state.lesson!.id, i, { text, marks, svg: isFilm(svg) ? '' : svg, before: g.before }).then((l) => { said = l; }, (e) => console.error(e)) : null;
    if (ready) return async () => { await Promise.race([ready, this.rest(2500)]); if (said) await this.say(said); };
  }
  /** The learner drew a line on the picture. */
  drew(d: string) { const g = this.state.guess; if (!g?.open) return; this.drewAt = Date.now(); this.set({ guess: { ...g, marks: [...g.marks, d].slice(-40) }, ...(this.state.paused ? { paused: false } : {}) }); }
  undraw() { const g = this.state.guess; if (g?.open) this.set({ guess: { ...g, marks: [] } }); }
  /** Done drawing, or would rather just see. */
  guessDone() { if (this.state.guess?.open && (!this.busy || this.prompting)) { this.hush(); if (this.state.paused) this.set({ paused: false }); this.give('guess', ''); } }

  private mark(i: number, o: Outcome) {
    // A long lesson in which their attention never went.
    if (!this.faded && this.state.camera && this.seen.length && Date.now() - this.began > 12 * 60_000) { this.faded = true; this.helped.push({ way: 'fade', ok: false }); }
    const s = this.stepAt(i); if (s) this.api.went?.(this.state.lesson!.id, s.id, o, this.learner.answers.find((a) => a.idea === s.idea), this.helped); this.helped = []; this.set({ outcomes: { ...this.state.outcomes, [i]: o } });
  }

  /** Runs one part of a step. True when the learner asked to move on. */
  private async part(run: () => Promise<void>): Promise<boolean> {
    try { await run(); return false; } catch (e) { if (e instanceof Jump && e.to === 'next') return true; throw e; }
  }

  private lookAhead(i: number) {
    const next = this.stepAt(i + 1);
    if (next && (next.state === 'slide' || next.state === 'full')) { this.ahead(next.slide, i + 1); this.voice.prepare(next.slide.lines.map((x) => x.say)); }
  }

  /** Whether they were right, or null when they never answered and it was told instead. */
  private async quiz(i: number, missed: () => void): Promise<boolean | null> {
    const q = this.stepAt(i)!.quiz;
    this.voice.prepare([q.say, q.right.say, q.wrong.say]);
    const react = this.write(['opt0', 'opt1', 'opt2']);
    this.show({ kind: 'quiz', step: i });
    await this.say({ say: q.say, caption: q.ask, focus: [] });
    this.watched = { at: Date.now(), glances: 0, unsure: 0, wrote: 0, prompts: 0 };
    const pick = await this.hear('quiz') as number | null, w = this.watched, took = (Date.now() - w.at) / 1000;
    this.watched = null;
    if (pick === null) {
      const told = this.takeOver;
      this.show({ kind: 'quiz', step: i, pick: q.answer });
      if (told) await this.say(told);
      await this.say(q.right);
      await this.rest(this.time.afterAnswer);
      return null;
    }
    this.show({ kind: 'quiz', step: i, pick });
    const right = pick === q.answer;
    this.doubtful = right && w.glances >= 2 && w.unsure / w.glances >= 0.5;
    if (right && w.glances >= 2) this.helped.push({ way: 'unsure', ok: this.doubtful });
    if (w.wrote >= 2) this.helped.push({ way: 'paper' });
    if (took >= 8 && !w.prompts) this.helped.push({ way: 'time', ok: right, n: Math.round(took) });
    // Drawn only when it is needed, while the tutor says what went wrong.
    if (!right) { this.drawSoon(this.stepAt(i)!.again); missed(); }
    this.note({ quiz: right ? 'right' : 'wrong', picked: this.stepAt(i)!.quiz.options[pick] });
    this.askNext(i);
    await this.sayFrom(react, `opt${pick}` as Cue);
    await this.say(right ? q.right : q.wrong);
    await this.rest(this.time.afterMark);
    return right;
  }

  private async explain(i: number, seenAgain: () => boolean, again: (words?: Promise<Said>) => Promise<void>): Promise<boolean | null> {
    const e = this.stepAt(i)!.explain;
    let so = '', retry = false;
    for (let n = 0; n < 3; n++) {
      if (this.state.view.kind !== 'explain') { this.show({ kind: 'explain', step: i }); if (retry) await this.cue('retry'); await this.say(e.ask); }
      const before = so;
      const got = await this.hear('explain');
      if (got === null) { const told = this.takeOver; if (told) await this.say(told); else if (!seenAgain()) await again(); await this.rest(this.time.afterAnswer); return null; }
      so = `${so} ${got}`.trim();
      this.set({ mode: 'think', caption: '' });
      let r;
      try { r = await this.api.judge(this.state.lesson!.id, i, so, this.frame()); 
        // They went on explaining while the first part was being marked, so it is marked again as a whole.
        while (this.busy || this.early?.kind === 'explain') { await this.clear(); if (this.early?.kind !== 'explain') break; so = `${so} ${this.early.value}`; this.early = null; this.skipLine = false; this.set({ mode: 'think', caption: '' }); r = await this.api.judge(this.state.lesson!.id, i, so, this.frame()); }
        // Talk to someone else is no answer, so the teacher just keeps waiting.
        if (r.verdict === 'aside') { this.log(so, 'not meant for the teacher'); so = before; n--; continue; }
        // They asked for something instead of explaining, so that is dealt with first and the question stays open.
        if (r.other) { this.instead(so); so = ''; n--; await this.clear(); await this.say(e.ask); continue; }
        this.note({ explained: so, verdict: r.verdict }); this.set({ verdict: r.verdict }); } catch (e) { if (e instanceof Jump) throw e; this.trouble(); so = ''; continue; }
      if (r.verdict === 'yes') { await this.say(r.line); return true; }
      // A second miss: look for the reason once, then let them try again.
      if (r.verdict === 'no' && seenAgain()) { if (!(await this.stuck(i, r.line))) return false; retry = true; so = ''; n = 0; continue; }
      if (n === 2) { await this.say(r.line); return false; }
      if (r.verdict === 'partly') { const words = n === 1 ? null : this.write(['more']); await this.say(r.line); if (!words) return true; await this.sayFrom(words, 'more'); continue; }
      const words = this.write(['again']);
      await this.say(r.line);
      so = '';
      await again(words);
    }
    return false;
  }

  private checked = new Set<string>();
  /** Finds out why an idea won't land: one question about something simpler, then only what was missing. True when they can try the idea again. */
  private async stuck(i: number, line: Line): Promise<boolean> {
    const id = this.state.lesson!.id, s = this.stepAt(i)!;
    if (!this.api.stuck || !this.api.check || this.checked.has(s.id)) { await this.say(line); return false; }
    this.checked.add(s.id);
    let doubt: { think: Line; ask: Line } | null | undefined;
    this.api.stuck(id, i, structuredClone(this.learner)).then((d) => { doubt = d; }, (e) => { console.error(e); doubt = null; }).then(() => this.set({}));
    await this.say(line);
    await this.soon(() => doubt !== undefined, 8000);
    if (!doubt) return false;
    const { think, ask } = doubt;
    this.show({ kind: 'check', step: i, ask });
    // Said in one go, so an answer that comes early is never followed by the question.
    await this.say({ say: `${think.say} ${ask.say}`.trim(), caption: think.caption || ask.caption, focus: [] });
    const got = await this.hear('check');
    if (got === null) { if (this.takeOver) await this.say(this.takeOver); return false; }
    const heard = String(got);
    this.show({ kind: 'check', step: i, ask, answered: true });
    let first: Line | null = null, slide: MadeSlide | null = null, over = false;
    this.api.check(id, i, heard, (p) => {
      if (p.part === 'line') { first = p.line; this.voice.prepare([p.line.say]); }
      else if (p.part === 'steps') { this.reorder(p.steps.map((x, k) => (k <= this.current ? this.stepAt(k) ?? x : x))); this.askNext(this.current); }
      else if (p.part === 'end') { if (p.missing) this.note({ missing: p.missing }); }
      else if (p.part === 'slide') {
        const now = p.slide, grown = (v: View): View => (v.kind === 'slide' && v.slide.id === now.id ? { ...v, slide: now } : v);
        slide = now;
        if (!p.more) this.ahead(now, i);
        this.voice.prepare(now.lines.map((x) => x.say));
        if (this.resumeView) this.resumeView.view = grown(this.resumeView.view);
        this.set({ view: grown(this.state.view) });
      }
      this.set({});
    }).catch((e) => console.error(e)).finally(() => { over = true; this.set({}); });
    const made = () => slide as MadeSlide | null;
    await this.soon(() => !!first || !!slide || over, 15_000);
    if (first) await this.say(first);
    await this.soon(() => !!slide || over, 15_000);
    if (!made()) return false;
    this.show({ kind: 'slide', step: i, slide: made()! });
    this.set({ own: true });
    await this.sayAll(() => made()!.lines, () => !over, (k) => this.pictured(made()!, k));
    this.askedAt = Date.now();
    return true;
  }
  /** Waits for something that is being written, but not for ever. */
  private async soon(ok: () => boolean, ms: number) {
    let late = false;
    const t = setTimeout(() => { late = true; this.set({}); }, ms);
    try { if (!ok()) this.set({ mode: 'think', caption: '' }); await this.until(() => ok() || late || !!this.jump); } finally { clearTimeout(t); }
    await this.clear();
  }

  private async finish() {
    this.show({ kind: 'done' });
    await this.part(async () => { await this.cue('done'); await this.wonder('end'); });
    this.api.over?.(this.state.lesson!.id, true);
    for (;;) await this.part(async () => { await this.hear('end'); });
  }

  /** The question about themselves that the learner is looking at. */
  private wondering = false;
  /** What they said about themselves before the lesson, question by question. */
  private aboutThem: { asked: string; heard: string }[] = [];
  private asked = '';
  /** It is being worked out whether that calls for another lesson. */
  private fitting = false;
  /** It was handed over. Once is enough: the server may have begun already. */
  private handed = false;
  private fitStop: AbortController | null = null;
  /** The parts of a lesson that was made anew, for whoever else follows them. */
  onAnew: (p: Progress) => void = () => {};
  /** One or two short questions, so that the lesson fits who is listening. It is being made all the while, and is only made anew when the answers call for it. */
  private async meet() {
    this.handed = false;
    try {
      await this.wonder('start');
      if (this.aboutThem.length) { await this.wonder('start', true); this.fit(); }
      if (this.fitting) { this.set({ mode: 'think', caption: '' }); await this.awaited(() => !this.fitting); }
    } catch (e) {
      // "Start now" starts the right lesson: whether there will be another one is known in a moment.
      if (e instanceof Jump && !this.closed && this.fitting) await this.awaited(() => !this.fitting);
      throw e;
    }
  }
  /** Begun while the teacher is still reacting to the answer, so that a new lesson is well on its way when that is over. */
  private fit() {
    const l = this.state.lesson;
    if (!l || !this.api.fit || this.handed) return;
    this.handed = this.fitting = true;
    const stop = this.fitStop = new AbortController();
    this.api.fit(l.id, structuredClone(this.aboutThem), (p) => { if (this.closed || stop.signal.aborted) return; this.progress(p); this.onAnew(p); }, stop.signal)
      .catch((e) => { if (!this.closed && !stop.signal.aborted) { console.error(e); if (!this.fitting && this.state.building) this.set({ error: 'The lesson could not be made. Please try again.', building: false }); } })
      .finally(() => { this.fitting = false; this.set({}); });
  }
  /** They answered one of these questions. The next step begins at once. */
  private toldUs(heard: string) {
    const last = this.aboutThem.at(-1);
    // The rest of a sentence that was cut in two.
    if (last?.asked === this.asked) { last.heard = heard.startsWith(last.heard) ? heard : `${last.heard} ${heard}`; return; }
    this.aboutThem.push({ asked: this.asked, heard });
    const l = this.state.lesson!;
    if (this.aboutThem.length > 1 || !this.api.wonder) return this.fit();
    const mine = this.asking = { at: 'start' as AskAt, line: this.api.wonder(l.id, 'start', { step: -1, line: this.asked, recent: this.lately, heard }).then((x) => { if (x) this.voice.prepare([x.say]); else this.fit(); return x; }, (e) => { console.error(e); this.fit(); return null; }) };
    void mine;
  }
  private asking: { at: AskAt; line: Promise<Line | null> } | null = null;
  /** Has the question written before its moment comes, so that nobody waits for it. */
  private wonderSoon(at: AskAt) {
    const l = this.state.lesson;
    if (!l || !this.api.wonder || Date.now() - this.askedAt < 20_000 || this.asking?.at === at) return;
    this.asking = { at, line: this.api.wonder(l.id, at, { step: this.current, line: this.state.caption, recent: this.lately }).then((x) => { if (x) this.voice.prepare([x.say]); return x; }, (e) => { console.error(e); return null; }) };
  }
  /** Asks the learner something about themselves, if the server finds that this is the moment. Whatever they say is answered like anything else, and silence is fine too. */
  private async wonder(at: AskAt, second = false) {
    const l = this.state.lesson;
    if (!l || !this.api.wonder || (!second && Date.now() - this.askedAt < 20_000)) return;
    let line: Line | null | undefined;
    if (!second) this.wonderSoon(at);
    const asked = this.asking;
    if (!asked) return;
    void asked.line.then((x) => { line = x; this.set({}); });
    await this.soon(() => line !== undefined, this.time.ask);
    this.asking = null;
    if (!line) return;
    const ask: Line = line, mine = ++this.turn;
    this.busy = holder();
    // The task that was just done leaves the screen, so that there is only one question at a time.
    const v = this.state.view, st = v.kind === 'explain' || v.kind === 'quiz' ? this.stepAt(v.step) : null;
    if (st) this.set({ view: { kind: 'slide', step: this.current, slide: st.slide }, focus: [], reached: st.slide.lines.length });
    this.resumeView = { view: this.state.view, focus: this.state.focus, caption: ask.caption, reached: this.state.reached };
    this.keepLately(ask);
    this.history.push({ heard: '(said nothing)', said: ask.caption });
    this.wondering = true; this.asked = ask.caption;
    this.log('(asks about them)', ask.caption);
    (async () => {
      this.voice.prepare([ask.say]);
      await this.sayNowLine(ask, mine);
      this.askedAt = this.spokeAt = Date.now();
      await this.pauseFor(this.time.reply, mine);
      this.release();
    })().catch((e) => { if (!(e instanceof Stale)) { console.error(e); if (mine === this.turn) this.release(); } });
    try { await this.clear(); } finally { this.wondering = false; }
  }

  private show(view: View) {
    this.early = null;
    this.set({ view, focus: [], reached: 0, cite: undefined, sites: undefined, own: false, verdict: undefined });
  }

  // ---------- Speaking ----------

  /** Says every line in turn, waiting for ones that are still being written. */
  private async sayAll(lines: () => Line[], more: () => boolean = () => false, before?: (k: number) => Promise<(() => Promise<void>) | void>) {
    for (let k = 0; ;) {
      await this.awaited(() => k < lines().length || !more(), true);
      if (k >= lines().length) return;
      if (k) await this.letWrite();
      const after = await before?.(k);
      await this.say(lines()[k]);
      await after?.();
      if (this.rewind) { this.rewind = false; continue; }
      k++;
    }
  }

  /** Between two sentences the teacher lets them finish writing, and finishes reading what they show. */
  private async letWrite() {
    const began = Date.now(), wait = () => this.state.camera && !this.jump && !this.closed && !this.state.paused && !this.busy && !this.nudge && ((this.isWriting() && Date.now() - began < this.time.pen) || (this.isReading && Date.now() - began < 5000));
    if (!wait()) return;
    this.lull = true;
    this.set({ mode: 'wait' });
    while (wait()) await Promise.race([this.rest(250), this.changed.promise]);
    this.lull = false;
  }

  /** Says a line, a few sentences at a time when it is long, so its caption always fits on the screen. */
  private async say(line: Line): Promise<void> {
    const all = pieces(line);
    if (all.length > 1) this.voice.prepare(all.map((x) => x.say));
    for (const x of all) {
      const on = await this.sayPiece(x, line);
      if (typeof on === 'object') return this.say(on);
      if (!on) return;
    }
  }
  /** If the learner interrupts, it waits for that to be dealt with, then says the same piece again. False when the rest should be left out, or the line to say instead when it is in another language by now. */
  private async sayPiece(line: Line, whole: Line): Promise<boolean | Line> {
    this.skipLine = false;
    for (let tries = 0; ;) {
      await this.clear();
      if (this.skipLine) { this.skipLine = false; return false; }
      const now = this.newer(whole);
      if (now !== whole) return now;
      this.saying = line.say;
      this.set({ caption: line.caption, mode: 'speak' });
      const how = await this.voice.play(line.say, this.state.speed, () => this.heardLine(line)).catch(() => 'silent' as const);
      if (how === 'silent' && tries++ < 5 && await this.reconnect(line)) continue;
      if (how !== 'stopped') { await this.clear(); this.enough = false; return true; }
      await this.clear();
      if (this.enough) { this.enough = false; return false; }
    }
  }
  /** What was put into another language, by how it was said before. */
  private renewed = new Map<string, Line>();
  private newer(line: Line): Line { for (let n = 0; n < 12; n++) { const x = this.renewed.get(line.say); if (!x || x.say === line.say) break; line = x; } return line; }
  private look(line: Line) {
    const n = Math.max(0, ...line.focus.filter((f) => /^\d+$/.test(f)).map(Number));
    this.set({ focus: line.focus, reached: Math.max(this.state.reached, n) });
  }
  /** Goes on only when nothing is paused and no interruption is being handled. */
  private async clear() {
    for (;;) {
      if (this.closed) throw new Jump('close');
      if (this.busy) await this.busy.promise;
      if (this.nudge && !this.busy && !this.state.paused && !this.jump) this.speakUp();
      if (this.jump) { const j = this.jump; if (j.to !== 'go') this.jump = null; throw j; }
      if (this.busy) continue;
      if (!this.state.paused && this.state.net !== 'down') return;
      await this.changed.promise;
    }
  }
  private rest = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  /** Waits for the learner to speak or tap. Questions asked meanwhile are answered without ending the wait. */
  private async hear(kind: Wait['kind']): Promise<string | number | null> {
    this.takeOver = null;
    await this.clear();
    if (this.early?.kind === kind) { const v = this.early.value; this.early = null; return v; }
    const w = later<string | number | null>();
    const mine: Wait = { kind, resolve: w.resolve };
    this.waiting = mine;
    this.set({ mode: 'wait' });
    const enough = NUDGES[kind].length ? this.nudgeOn(kind, () => w.resolve(null)) : () => {};
    try {
      const skip = (async () => { for (;;) { if (this.jump || this.closed) return 'jump' as const; if (this.waiting !== mine) return 'done' as const; await this.changed.promise; } })();
      const got = await Promise.race([w.promise, skip.then((x) => (x === 'jump' ? 'JUMP' : new Promise<never>(() => {})))]);
      if (got === 'JUMP') await this.clear();
      return got;
    } finally { enough(); if (this.waiting === mine) this.waiting = null; }
  }

  /** What is said when nobody answered to the end: the answer itself. */
  private takeOver: Line | null = null;
  private prompting = false;
  private typedAt = -1e9;
  /** They are typing, so they are not silent. */
  typing() { this.typedAt = Date.now(); }
  /** Watches a wait. Silence brings a nudge, then a hint, and in the end the teacher takes the question over. Any sign of the learner starts the clock again. */
  private nudgeOn(kind: Wait['kind'], giveUp: () => void): () => void {
    const keys = NUDGES[kind], v = this.state.view, ask = v.kind === 'check' ? v.ask.caption : this.state.caption, began = Date.now();
    let level = 0, since = Date.now(), words: Said = {}, heard = this.heardAt, timer: ReturnType<typeof setTimeout>;
    const fresh = () => { level = 0; heard = this.heardAt; words = {}; void this.write(keys, { line: ask }).then((x) => { words = x; }); };
    fresh();
    const look = () => {
      timer = setTimeout(look, 250);
      const now = Date.now(), seen = this.state.camera ? this.seen.at(-1) : undefined, lately = seen && now - seen.at < 20_000 ? seen : undefined;
      // A noisy room can't hold the lesson up for ever.
      const noise = now - Math.max(began, this.heardAt) < 90_000 ? this.soundAt : 0;
      if (this.busy || this.state.mode === 'listen' || this.state.mic === 'asking' || this.state.paused) { since = now; return; }
      // Nobody is there to hear a hint. After a while the lesson goes on, and then waits for them.
      if (lately?.with === 'no' && now - Math.max(began, this.heardAt) < 120_000) { since = now; return; }
      // They talked in the meantime, so the hints begin again and fit what was said.
      if (this.heardAt > heard) fresh();
      // Without internet they can't be heard, so their silence means nothing.
      if (this.state.net === 'down') { since = now; return; }
      // Nobody who is working it out on paper is hurried.
      if (this.isWriting() && now - Math.max(began, this.heardAt) < 180_000) { since = now; return; }
      since = Math.max(since, this.heardAt, this.typedAt, this.drewAt, this.spokeAt, noise);
      // Someone who looks lost gets help sooner.
      if (now - since < this.time.nudges[level] * (lately?.seems === 'puzzled' ? 0.6 : 1)) return;
      const line = words[keys[level]] ?? null, last = level === keys.length - (kind === 'guess' ? 0 : 1);
      level++;
      // With nothing to say this time, the next step comes sooner.
      since = line ? now : now - (this.time.nudges[level] ?? 0) / 2;
      if (last) { this.takeOver = line; clearTimeout(timer); giveUp(); } else if (line) this.prompt(line);
    };
    timer = setTimeout(look, 250);
    return () => clearTimeout(timer);
  }
  /** Speaks up during a wait. Whatever the learner does meanwhile is still their answer. */
  private prompt(line: Line) {
    const mine = ++this.turn;
    this.busy ??= holder();
    this.resumeView ??= { view: this.state.view, focus: this.state.focus, caption: this.state.caption, reached: this.state.reached };
    this.resumeView.caption = line.caption;
    this.spokeAt = Date.now();
    this.prompting = true;
    if (this.watched) this.watched.prompts++;
    this.keepLately(line);
    this.log('(silence)', line.caption);
    this.history.push({ heard: '(said nothing)', said: line.caption });
    this.sayNowLine(line, mine).then(() => { this.spokeAt = Date.now(); this.release(); }).catch((e) => { if (!(e instanceof Stale)) { console.error(e); if (mine === this.turn) this.release(); } }).finally(() => { if (mine === this.turn) this.prompting = false; });
  }
  /** A tap counts at once, even while a nudge is being spoken. */
  private hush() { if (!this.prompting) return; this.prompting = false; this.turn++; this.voice.stop(); this.release(); }
  private unanswereds = 0;
  /** Two questions in a row met with silence: nobody may be there, so the lesson waits instead of running on. */
  private async empty() {
    if (++this.unanswereds < 2) return;
    this.unanswereds = 0;
    this.api.quiet?.(this.state.lesson!.id, this.where(this.state.view));
    const line = (await this.write(['away'])).away;
    if (this.state.paused || this.busy || this.closed || this.jump) return;
    this.stopped = Date.now();
    this.set({ paused: true, mode: 'wait', caption: '' });
    if (line) await this.careFor(line);
  }

  // ---------- Words for the moment ----------

  private lately: string[] = [];
  /** Has the teacher's words for these moments written. It never fails: what couldn't be written is missing, and then nothing is said. */
  private write(keys: Cue[], more: Partial<CueAsk> = {}): Promise<Said> {
    const words = this.written(keys, more);
    this.wrote.set(words, { lang: this.state.lesson?.lang, more });
    return words;
  }
  private wrote = new WeakMap<Promise<Said>, { lang?: string; more: Partial<CueAsk> }>();
  /** Words that were written before the lesson changed its language are written again. */
  private fresh(words: Promise<Said>, key: Cue): Promise<Said> { const w = this.wrote.get(words); return w && w.lang !== this.state.lesson?.lang ? this.write([key], w.more) : words; }
  private async written(keys: Cue[], more: Partial<CueAsk>): Promise<Said> {
    const l = this.state.lesson;
    if (!l || !this.api.cues) return {};
    const v = this.resumeView?.view ?? this.state.view;
    return this.api.cues(l.id, keys, { step: 'step' in v ? v.step : this.current, line: this.resumeView?.caption ?? this.state.caption, recent: this.lately.slice(-8), ...(this.waiting ? { why: 'thinking' as const } : {}), ...more }).catch((e) => { console.error(e); return {}; });
  }
  /** Says one of them once it is written, unless it takes too long or isn't needed any more. */
  private async sayFrom(words: Promise<Said>, key: Cue, needless: () => boolean = () => false) {
    let got: Line | null | undefined;
    void this.fresh(words, key).then((x) => { got = x[key] ?? null; this.set({}); });
    await this.soon(() => got !== undefined || needless(), this.time.cue);
    if (got && !needless()) { this.keepLately(got as Line); await this.say(got); }
  }
  private cue(key: Cue, more: Partial<CueAsk> = {}, needless?: () => boolean) { return this.sayFrom(this.write([key], more), key, needless); }
  /** The same inside an answer. */
  private async sayNowFrom(words: Promise<Said>, key: Cue, mine: number) {
    const line = await Promise.race([this.fresh(words, key).then((x) => x[key]), this.rest(this.time.cue).then(() => undefined)]);
    if (mine !== this.turn || this.closed) throw new Stale();
    if (line) { this.keepLately(line); await this.sayNowLine(line, mine); }
  }
  private keepLately(l: Line) { this.lately = [...this.lately, l.caption].slice(-10); }
  /** Waits for something that is being made. When it takes long, the learner is told that it is still coming. */
  private async awaited(ok: () => boolean, inPart = false) {
    for (let n = 0; n < 2 && !ok(); n++) {
      let late = false;
      const t = setTimeout(() => { late = true; this.set({}); }, this.time.still * (n + 1));
      try { await this.until(() => ok() || late); } finally { clearTimeout(t); }
      if (ok()) return;
      // Inside a part of an idea, "next" has to end that part, not only this wait.
      const say = () => this.cue('still', {}, ok);
      if (inPart) await say(); else await this.part(say);
      if (!ok()) this.set({ mode: 'think', caption: '' });
    }
    await this.until(ok);
  }
  /** Without the server there are no words, so this is only shown. */
  private trouble() {
    const notice = 'That didn’t work. Please try again.';
    this.set({ notice });
    setTimeout(() => { if (this.state.notice === notice) this.set({ notice: '' }); }, 6000);
  }

  // ---------- Listening ----------

  /** Speech has started, or a noise that sounds like it: go quiet at once, then find out. */
  onStart = () => {
    if (this.state.muted || this.closed) return;
    this.soundAt = Date.now();
    if (this.voice.playing) this.voice.duck(true);
    clearTimeout(this.alarm);
    this.alarm = setTimeout(() => { if (this.state.mode !== 'listen') this.voice.duck(false); }, this.time.falseAlarm);
  };
  onPartial = (text: string) => {
    if (this.state.muted || this.closed || this.isEcho(text)) return;
    if (this.nodding(text)) return;
    clearTimeout(this.alarm);
    this.lastPartial = text;
    this.forced = 0;
    // One word can still turn out to be "haan" or a cough, so the tutor only lowers its voice until there is more.
    if (!this.teaching || /\s/.test(text) || command(text) === 'stop') this.listenNow(text); else this.voice.duck(true);
    clearTimeout(this.finalTimer);
    this.partialAt = Date.now();
    this.getAhead();
    this.finalTimer = setTimeout(() => { this.onFinal(this.lastPartial); this.forced = Date.now(); }, this.time.finalWait);
  };
  private partialAt = 0; private quietAt = 0; private loudest = 0; private begun: string[] = [];
  /** How loud the microphone is, ten times a second. */
  onLevel = (peak: number) => {
    this.loudest = Math.max(peak, this.loudest * 0.985);
    if (peak > Math.max(0.012, this.loudest * 0.12)) this.quietAt = 0;
    else { this.quietAt ||= Date.now(); this.getAhead(); }
  };
  /** Once the learner goes quiet, the answer is begun while it is still open whether they have finished. If they go on, it is thrown away. */
  private getAhead() {
    const said = this.lastPartial, now = Date.now(), v = this.resumeView?.view ?? this.state.view, l = this.state.lesson;
    if (!said || !this.quietAt || !this.api.ahead || !l?.steps.length || this.state.mode !== 'listen' || this.state.paused || (this.state.camera && this.showing()) || this.trying || this.unanswered || this.waiting) return;
    // The words arrive a moment after they are spoken. If the last ones are still on their way, it is begun again with them.
    if (this.partialAt <= this.quietAt && now - this.quietAt < 100) return;
    if (this.begun.includes(said) || this.begun.length >= 4 || !/\s/.test(said) || command(said) || isNod(said) || isFiller(said) || isUnfinished(said) || this.where(v).stage !== 'teach') return;
    this.begun.push(said);
    this.api.ahead(l.id, withoutStop(said), this.where(v));
  }
  /** Where the learner is in the lesson, and what they may be replying to. */
  private where(v: View): Where {
    return { step: this.stepNow, stage: v.kind === 'done' ? 'done' : v.kind === 'quiz' && v.pick === undefined ? 'quiz' : v.kind === 'explain' ? 'explain' : this.guessing(v) ? 'guess' : v.kind === 'check' && !v.answered ? 'check' : 'teach', line: v.kind === 'check' ? v.ask.caption : this.resumeView?.caption ?? this.state.caption, history: this.history.slice(-4), ...this.pickedNow(), ...this.sight() };
  }
  /** What they chose in the quiz about this idea, so that "why?" is understood. */
  private pickedNow() { const s = this.stepAt(this.stepNow), a = this.learner.answers.find((x) => x.idea === s?.idea && x.picked !== undefined), n = a ? s!.quiz?.options.indexOf(a.picked!) ?? -1 : -1; return n >= 0 ? { picked: n } : {}; }
  onFinal = (text: string) => {
    this.begun = [];
    clearTimeout(this.finalTimer);
    clearTimeout(this.alarm);
    if (this.closed) return;
    if (this.forced && Date.now() - this.forced < 6000) { this.forced = 0; return; }
    // Some finals come back empty although words were heard.
    if (!text) text = this.lastPartial;
    this.lastPartial = '';
    if (this.state.muted) return this.release();
    if (text && this.nodding(text)) { this.voice.duck(false); this.log(text, 'kept talking'); return; }
    if (!text || this.isEcho(text)) { this.voice.duck(false); if (text) this.log(text, 'taken for its own voice'); if (this.state.mode === 'listen') this.release(); return; }
    this.listenNow(text);
    this.heard(text);
  };
  /** Typing works everywhere speaking does. */
  type(text: string) { if (text.trim()) { this.listenNow(text.trim()); this.heard(text.trim()); } }

  private listenNow(text: string) {
    if (this.state.mode !== 'listen') {
      this.onAside = this.aside || Date.now() < this.asideTill;
      this.enough = false;
      this.answering = false;
      this.turn++;
      this.abort?.abort();
      if (!this.busy) this.busy = holder();
      if (!this.resumeView) this.resumeView = { view: this.state.view, focus: this.state.focus, caption: this.state.caption, reached: this.state.reached };
      this.lastProgress = this.voice.progress;
      this.voice.stop();
      this.voice.duck(false);
      this.clipPause(true);
    }
    this.set({ mode: 'listen', heard: text, notice: '' });
  }
  private lastProgress = 0;
  /** They began to speak while the lesson was left for a question, or just after. */
  private onAside = false;

  /** The learner is only showing that they follow, while the tutor is teaching. */
  private get teaching() { return this.voice.playing && !this.busy && !this.waiting && this.state.mode === 'speak'; }
  private nodding(text: string) { return this.teaching && (isNod(text) || isUnderstood(text)); }
  private log(heard: string, did: string) { const l = this.state.lesson; if (l) this.api.log?.(l.id, heard, did); }

  /** The microphone can pick up the tutor's own voice from the speakers. Words from the line being spoken don't count. */
  private isEcho(text: string): boolean {
    if (!this.voice.playing && this.state.view.kind !== 'clip') return false;
    const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
    const v = this.state.view, clip = v.kind === 'clip' ? this.clipText(v.step) : '';
    const said = new Set(words(`${this.state.caption} ${this.saying} ${clip}`)), heard = words(text);
    if (heard.length < 3 && !clip) return false;
    const share = heard.filter((w) => said.has(w)).length / heard.length;
    if (clip) return heard.length > 0 && share >= 0.65;
    // Someone answering uses the same words in their own order. An echo repeats them in the tutor's order.
    const line = [words(this.saying), words(this.state.caption)], pairs = heard.slice(1).map((w, i) => `${heard[i]} ${w}`);
    const same = Math.max(...line.map((l) => { const has = new Set(l.slice(1).map((w, i) => `${l[i]} ${w}`)); return pairs.filter((p) => has.has(p)).length / pairs.length; }));
    return share >= 0.8 && same >= 0.7;
  }
  private clipText(i: number) { const s = clipOf(this.stepAt(i)!), src = this.state.lesson!.sources[0]; return s ? src.moments.filter((m) => m.end > s.start - 2 && m.start < s.end + 2).map((m) => m.text).join(' ') : ''; }

  /** Ends the interruption: the lesson goes back to where it was. */
  private release(back = true) {
    this.prompting = false;
    if (this.aside) { this.aside = false; this.asideTill = Date.now() + this.time.finalWait; }
    if (back && this.trying) { this.leaveToIt(); return; }
    const r = this.resumeView;
    this.resumeView = null;
    if (back && r) this.set({ view: r.view, focus: r.focus, caption: r.caption, reached: r.reached });
    this.set({ mode: this.waiting ? 'wait' : 'speak', cite: undefined, sites: undefined, own: false, heard: '' });
    const b = this.busy;
    this.busy = null;
    b?.resolve();
    if (!this.state.paused) this.clipPause(false);
    this.set({});
    // Nobody else picks this up while the lesson waits for an answer, or plays a clip.
    if (this.nudge && !this.busy && !this.jump && !this.closed && !this.state.paused && (this.waiting || this.state.view.kind === 'clip')) this.speakUp();
  }

  private async heard(raw: string) {
    this.heardAt = Date.now();
    this.unanswereds = 0;
    const mine = ++this.turn, fresh = raw, before = this.unanswered;
    this.unanswered = '';
    // A pause for thought in the middle of a sentence doesn't make it two sentences.
    if (before && !command(raw)) raw = `${before} ${raw}`;
    const text = withoutStop(raw);
    const v = this.resumeView?.view ?? this.state.view;
    const want = this.trying ? null : this.waiting?.kind ?? (this.guessing(v) ? 'guess' : v.kind === 'quiz' && v.pick === undefined ? 'quiz' : v.kind === 'explain' ? 'explain' : v.kind === 'check' && !v.answered ? 'check' : null);
    try {
      const was = this.state.paused;
      if (was) this.set({ paused: false });
      let c = command(raw) ?? command(text);
      if (c || want) this.log(raw, c ?? `answer to ${want}`);
      // While paused, "aage badho" means carry on, not skip.
      if (was && c === 'next' && !/next|skip|agl[ai]|अगल/i.test(raw)) c = 'go';
      if (want === 'quiz') { const o = this.stepAt(this.stepNow)!.quiz.options, pick = spokenOption(fresh, o) ?? spokenOption(text, o); if (pick !== null && !added(text, o)) { this.give('quiz', pick); return; } }
      // After an answer or a question of the teacher's, "aage badhiye" goes back to the lesson. Said once more, it moves on.
      this.onward = this.onAside && !this.trying && want !== 'guess' && isGoOn(raw);
      if (this.onward && c === 'next') { this.log(raw, 'carry on'); await this.carryOn(want, mine); return; }
      if (want === 'guess') {
        // Not wanting to guess is fine, and "haan" can be the guess itself.
        if (isUnsure(raw)) { this.undraw(); this.give('guess', ''); return; }
        if (this.state.guess!.marks.length && isDone(raw)) { this.give('guess', ''); return; }
        // "It will slow down" and "go back" are guesses here, not requests.
        if (c && ['go', 'back', 'slower', 'faster', 'next'].includes(c)) { this.give('guess', text); return; }
      }
      // Not knowing is an answer here, and so is "haan".
      if (want === 'check' && (c === 'go' || (c !== 'next' && isUnsure(raw)))) { this.give('check', raw); return; }
      if (isFiller(text)) { this.log(raw, 'filler'); this.release(); if (was) this.set({ paused: true, mode: 'wait' }); return; }
      // "Haan" from someone who is busy trying something is an answer, not a wish to move on.
      if (c && !((this.trying || this.wondering) && c === 'go')) { await this.obey(c, mine); return; }
      // After "what happened?", their words are first of all an answer to that.
      if (was) { await this.answer(text, mine, true); return; }
      if ((want === 'explain' || want === 'guess' || want === 'check') && !asksSomething(text) && !needsTime(text)) {
        // A wish comes before the open question. Words spoken over an answer may be about that answer, so the teacher decides.
        const wish = this.state.own || await this.wishes(want, v, text, mine);
        if (!wish) { this.give(want, text); return; }
      }
      await this.answer(text, mine);
    } catch (e) {
      if (e instanceof Stale || mine !== this.turn) return;
      if (e instanceof Jump) { this.release(false); return; }
      console.error(e);
      this.trouble();
      this.release();
    }
  }
  /** Whether they want something, rather than answer the open question. If they go on speaking meanwhile, these words are kept for that. */
  private async wishes(want: Wait['kind'], v: View, text: string, mine: number): Promise<boolean> {
    if (!this.api.asks) return false;
    const line = want === 'guess' ? this.state.guess?.ask.caption : v.kind === 'explain' ? this.stepAt(v.step)?.explain.ask.caption : v.kind === 'check' ? v.ask.caption : '';
    this.unanswered = text;
    this.set({ mode: 'think' });
    const yes = await this.api.asks(this.state.lesson!.id, line ?? '', text).catch((e) => { console.error(e); return false; });
    if (mine !== this.turn || this.closed) throw new Stale();
    this.unanswered = '';
    return yes;
  }
  /** What was taken for an answer turned out to be something else. */
  private instead(text: string) {
    this.listenNow(text);
    const mine = this.turn;
    this.answer(text, mine).catch((e) => { if (e instanceof Stale || mine !== this.turn) return; if (!(e instanceof Jump)) console.error(e); this.release(false); });
  }
  /** Hands an expected answer to whatever is waiting for it, or keeps it until the question has been asked. */
  private give(kind: Wait['kind'], value: string | number) {
    const w = this.waiting;
    if (w?.kind === kind) { this.waiting = null; this.release(); w.resolve(value); return; }
    // A second part said before the first was looked at belongs to it.
    this.early = { kind, value: kind === 'explain' && this.early?.kind === kind ? `${this.early.value} ${value}` : value };
    this.skipLine = true;
    this.voice.stop();
    this.release();
  }
  /** The learner is being asked to guess on this slide. */
  private guessing(v: View) { return v.kind === 'slide' && !!this.state.guess?.open && this.state.guess.slide === v.slide.id; }
  /** Where in the video or the PDF the lesson is, for someone who goes on by themselves: a second, or a page as the screen counts them. */
  get spotNow(): number | undefined {
    const l = this.state.lesson, s = l?.steps[this.current < 0 ? -1 : this.stepNow];
    if (!l || !s) return l?.from;
    const clip = clipOf(s), c = s.slide.cite;
    if (l.kind === 'video') return Math.floor(clip?.start ?? c?.start ?? l.from ?? 0);
    if (!c?.page) return l.from;
    let n = c.page; for (const x of l.sources) { if (x.id === c.sourceId) break; n += x.totalPages ?? x.pages.length; }
    return n;
  }
  private get stepNow(): number { const v = this.resumeView?.view ?? this.state.view; return 'step' in v ? v.step : Math.max(0, (this.state.lesson?.steps.length ?? 1) - 1); }

  private async carryOn(want: Wait['kind'] | null, mine: number) {
    this.aside = false; this.asideTill = 0;
    // An open question is put to them again, because that is where the lesson was.
    if (want === 'quiz' || want === 'explain') { await this.obey('go', mine); return; }
    this.release();
    this.asideTill = 0;
  }
  private async obey(c: Command, mine: number) {
    if (this.trying) {
      if (c === 'stop' || c === 'go') { this.release(); return; }
      if (c === 'next' || c === 'back') { this.endTry(); return; }
      if (c === 'repeat') { await this.tryOut(this.trying, mine); this.release(); return; }
    }
    if (c === 'stop') { this.release(); this.set({ paused: true, mode: 'wait' }); this.clipPause(true); void this.checkIn(); return; }
    if (c === 'menu') { this.release(); this.onMenu(); return; }
    // The next idea is asked for before the learner is answered, because now it is needed at once.
    if (c === 'next' && this.waiting?.kind === 'quiz') { this.note({ skipped: true }); this.askNext(this.current); }
    // Doing it at once is the answer.
    if (c === 'next') { this.jump = new Jump('next'); this.clipDone?.(); this.release(false); return; }
    if (c === 'repeat') { this.rewind = this.lastProgress < 0.3; this.release(); if (this.waiting?.kind === 'guess') this.again(this.state.guess!.ask.say); else if (this.waiting?.kind === 'quiz') this.again(this.stepAt(this.stepNow)!.quiz.say); else if (this.waiting?.kind === 'check' && this.state.view.kind === 'check') this.again(this.state.view.ask.say); else if (this.waiting?.kind === 'explain') this.again(this.stepAt(this.stepNow)!.explain.ask.say); return; }
    if (c === 'slower' || c === 'faster') { this.changeSpeed(c); this.release(); return; }
    if (c === 'page') {
      const v = this.resumeView?.view ?? this.state.view, here = this.state.cite ?? ('step' in v ? this.citeOf(v.step) : undefined);
      if (here?.page) { this.set({ view: { kind: 'page', cite: here }, caption: '', mode: 'wait' }); await this.pauseFor(30_000, mine); }
      else if (here?.start !== undefined && 'step' in v) await this.clip(v.step, mine);
      this.release();
      return;
    }
    if (c === 'clip') { const i = this.stepNow; if (this.stepAt(i) && clipOf(this.stepAt(i)!)) await this.clip(i, mine); this.release(); return; }
    // "Haan" while the tutor waits for an answer: they are asked for it again.
    if (c === 'go' && this.waiting?.kind === 'explain') await this.sayNowFrom(this.write(['more']), 'more', mine);
    else if (c === 'go' && this.waiting?.kind === 'quiz') await this.sayNowLine({ say: this.stepAt(this.stepNow)!.quiz.say, caption: this.stepAt(this.stepNow)!.quiz.ask, focus: [] }, mine);
    this.release();
  }
  private citeOf(i: number) { return this.stepAt(i)?.slide.cite; }
  private again(say: string) { this.voice.play(say, this.state.speed, () => {}).catch(() => {}); }

  /** Says a line inside an answer. New speech ends the answer; a pause only holds it. */
  private async sayNowLine(line: Line, mine: number) {
    const all = pieces(line);
    if (all.length > 1) this.voice.prepare(all.map((x) => x.say));
    for (const x of all) await this.sayNowPiece(x, mine);
  }
  private async sayNowPiece(line: Line, mine: number) {
    for (let tries = 0; ;) {
      while (this.state.paused && mine === this.turn && !this.closed) await this.changed.promise;
      if (mine !== this.turn || this.closed) throw new Stale();
      this.saying = line.say;
      this.set({ mode: 'speak', caption: line.caption });
      const how = await this.voice.play(line.say, this.state.speed, () => this.heardLine(line)).catch(() => 'silent' as const);
      if (how === 'silent' && tries++ < 5 && await this.reconnect(line)) continue;
      if (mine !== this.turn || this.closed) throw new Stale();
      // Only a pause says the line again. If something else cut it off, that is what should be heard.
      if (how !== 'stopped' || !this.state.paused) return;
    }
  }
  /** Leaves room for the learner. Anything they say starts a new turn, which ends this one. */
  private async pauseFor(ms: number, mine: number) {
    this.lull = true;
    this.set({ mode: 'wait' });
    let up = false;
    const t = setTimeout(() => { up = true; this.set({}); }, ms);
    try { while (!up) { if (mine !== this.turn || this.closed) throw new Stale(); await this.changed.promise; } } finally { clearTimeout(t); this.lull = false; }
    if (mine !== this.turn) throw new Stale();
  }

  /** An answer is being spoken. The teacher still sees the learner, and speaks up once it is over. */
  private answering = false;
  private async answer(heard: string, mine: number, paused = false) {
    const lesson = this.state.lesson;
    if (!lesson || (!lesson.steps.length && !this.wondering)) { this.learner.said.push(heard); this.aboutThem.push({ asked: '', heard }); await this.sayNowFrom(this.write(['noted'], { heard }), 'noted', mine); this.release(); return; }
    this.log(heard, 'answering');
    // Before the lesson, what they say about themselves gets one short reaction, and then the lesson or the next question.
    const meeting = this.wondering && this.current < 0;
    if (meeting) this.toldUs(heard);
    const onward = this.onward;
    this.onward = false;
    this.aside = true;
    this.unanswered = heard;
    if (isUnfinished(heard)) { this.set({ mode: 'think', caption: '' }); await this.rest(this.time.unfinished); if (mine !== this.turn) throw new Stale(); }
    const v = this.resumeView!.view, slideNow = v.kind === 'slide' ? v.slide : null;
    this.set({ mode: 'think', caption: '', cite: undefined, sites: undefined });
    const abort = this.abort = new AbortController();
    const parts: ReplyPart[] = [];
    let over = false, failed = false, end: Reply | null = null;
    const at: Where = { ...this.where(v), ...(this.trying ? { stage: 'home', doing: doing(this.trying) } : {}), ...(paused ? { paused } : {}), ...(meeting ? { meeting: this.asked } : {}) };
    this.api.reply(lesson.id, heard, at, (p) => { if (p.part === 'error') failed = true; else if (p.part === 'end') { end = p.reply; if (mine === this.turn) { const help = (end.do === 'answer' && end.help) || null; if (help || this.state.help) this.set({ help }); } } else if (p.part === 'help') { if (mine === this.turn) this.set({ help: p.help }); } else if (p.part === 'steer') { if (mine === this.turn) this.steered(p); } else if (p.part === 'web') { if (mine === this.turn) this.set({ sites: p.sites }); } else parts.push(p); if (p.part === 'line') this.voice.prepare([p.line.say]); if (p.part === 'slide') { this.drawSoon(p.slide); this.voice.prepare(p.slide.lines.map((x) => x.say)); } this.set({}); }, abort.signal, this.frame())
      .catch(() => { failed = true; }).finally(() => { over = true; this.set({}); });

    // Silence longer than this feels broken, so a first few words are said that fit what they said, and later that it takes a little longer.
    const words = this.write(['moment', 'still', 'back'], { heard, line: at.line });
    let filler: Promise<void> | null = null, ready: Said = {}, due = 0, used = 0, idle = true;
    const speak = () => {
      const l = used ? ready.still : ready.moment;
      if (paused || due <= used || !idle || filler || over || mine !== this.turn || this.state.mode !== 'think' || !l || (!used && said.length)) return;
      used = due;
      this.keepLately(l);
      filler = this.sayNowLine(l, mine).then(() => { if (idle) this.set({ mode: 'think' }); }).catch(() => {}).then(() => { if (idle) filler = null; });
    };
    void words.then((x) => { ready = x; speak(); });
    const slow = [meeting ? 3500 : 1500, this.time.still].map((ms) => setTimeout(() => { due++; speak(); }, ms));
    const said: string[] = [];
    let slides = 0, shown = false;
    this.answering = true;
    try {
      for (let k = 0; ; k++) {
        idle = true;
        while (k >= parts.length && !over) { if (mine !== this.turn) throw new Stale(); await this.changed.promise; }
        idle = false;
        if (mine !== this.turn) throw new Stale();
        if (k >= parts.length) break;
        // Its "one second" is finished first, so the two never talk over each other.
        if (filler) { await filler; filler = null; if (mine !== this.turn) throw new Stale(); }
        const p = parts[k];
        if (p.part === 'cite') this.showCite(p.cite, slideNow);
        else if (p.part === 'making') { this.unanswered = ''; if (!used && !said.length) { used = 1; await this.sayNowFrom(words, 'moment', mine); } if (k + 1 >= parts.length) this.set({ mode: 'think' }); }
        else if (p.part === 'line') { this.unanswered = ''; if (!said.length && !this.state.cite) this.set({ own: true }); await this.sayNowLine(p.line, mine); said.push(p.line.caption); }
        else if (p.part === 'do') {
          if (p.act === 'slower' || p.act === 'faster') this.changeSpeed(p.act);
          else if (p.act === 'clip') { if (this.stepAt(at.step) && clipOf(this.stepAt(at.step)!)) await this.clip(at.step, mine); }
          else { const here = this.citeOf(at.step); if (here?.page) { shown = true; this.set({ view: { kind: 'page', cite: here }, focus: here.blocks }); } }
        }
        else if (p.part === 'home') { this.unanswered = ''; await this.tryOut(p.activity, mine); said.push(p.activity.lines[0].caption); }
        else if (p.part === 'slide') {
          slides++;
          this.set({ view: { kind: 'slide', step: at.step, slide: p.slide }, focus: [], reached: 0, own: true });
          for (const [n, l] of p.slide.lines.entries()) { await this.drawn(p.slide, n + 1, mine); await this.sayNowLine(l, mine); said.push(l.caption); }
        }
      }
    } finally { idle = false; slow.forEach(clearTimeout); if (mine === this.turn) this.answering = false; }
    const r = end as Reply | null;
    this.unanswered = '';
    this.log(heard, said.length ? `answered: ${said.join(' ')}` : failed || !r ? 'failed' : r.do === 'command' ? r.command : r.do);
    if (!said.length && !(r?.do === 'answer' && (r.then || r.stay))) {
      if (filler) { await filler; if (mine !== this.turn) throw new Stale(); }
      if (failed || !r) this.trouble();
      else if (r.do === 'aside') { this.release(); if (paused) this.set({ paused: true, mode: 'wait' }); return; }
      else if (onward && r.do === 'command' && r.command === 'next') return this.carryOn(this.waiting?.kind ?? null, mine);
      else if (r.do === 'command') return this.obey(r.command, mine);
      else if (r.do === 'pick') { this.give('quiz', r.option); return; }
      else if (r.do === 'guess') { this.give(this.guessing(v) ? 'guess' : v.kind === 'explain' ? 'explain' : 'check', heard); return; }
      else if (!used) await this.sayNowFrom(words, 'moment', mine);
      if (!this.waiting && !this.trying) await this.pauseFor(this.time.afterAnswer * 1.5, mine);
      this.release();
      return;
    }
    this.history.push({ heard, said: said.join(' ') });
    if (r?.do === 'answer' && r.stay) { const text = said.join(' '); this.release(); this.stopped = Date.now(); this.set({ paused: true, mode: 'wait', care: { text, aloud: false } }); this.lent = this.state.camera; this.clipPause(true); return; }
    if (!(r?.do === 'answer' && r.guard)) this.learner.said.push(heard);
    // "Then let us begin" is no wish to skip the opening.
    if (meeting && r?.do === 'answer' && !r.asks && (!r.then || r.then === 'next')) { this.release(); return; }
    if (this.trying) { if (r?.do === 'answer' && r.then === 'next') this.endTry(); else this.release(); return; }
    if (onward && r?.do === 'answer' && r.then === 'next') { await this.carryOn(this.waiting?.kind ?? null, mine); return; }
    if (r?.do === 'answer' && r.then === 'next') { this.jump = new Jump('next'); this.clipDone?.(); this.release(false); return; }
    if (r?.do === 'answer' && r.then && this.moveTo(r.then, r.to)) return;
    await this.pauseFor(shown ? this.time.page : r?.do === 'answer' && r.asks ? this.time.afterNudge : this.time.afterAnswer * (slides ? 1.6 : 1), mine);
    this.enough = !this.waiting && this.lastProgress >= 0.6;
    if (!this.waiting && this.state.view.kind !== 'done' && !(r?.do === 'answer' && r.chat)) await this.sayNowFrom(words, 'back', mine);
    this.release();
  }

  /** Goes where the learner asked, once the answer has been said. */
  private moveTo(then: string, to = ''): boolean {
    if (then === 'pick') { this.give('quiz', 'ABC'.indexOf(to)); return true; }
    if (then === 'goto') { const i = this.state.lesson!.steps.findIndex((s) => s?.id === to); if (i < 0) return false; this.goTo(i); return this.jump?.to === 'go'; }
    const v = this.resumeView?.view;
    // Leaving the slide is what brings up its quiz.
    if (then === 'quiz' && v?.kind === 'slide' && v.slide.id === this.stepAt(this.current)?.slide.id) { this.jump = new Jump('next'); this.clipDone?.(); this.release(false); return true; }
    void this.obey('repeat', this.turn);
    return true;
  }

  /** The learner asked to be taught another way: the rest of the lesson follows it. */
  private steered(p: Extract<ReplyPart, { part: 'steer' }>) {
    const l = this.state.lesson!;
    // The idea being taught stays as it is on screen, unless its words were put into another language.
    const here = (s: Step, i: number) => { const own = l.steps[i]; return i > this.current || !own || (own.id === s.id && s.told && s.told !== own.told) ? s : { ...own, ...(own.id === s.id ? { idea: s.idea } : {}) }; };
    const steps = p.steps.map(here);
    // A sentence that was interrupted, or is kept for later, goes on in the new language.
    for (const s of steps) { const own = l.steps.find((x) => x?.id === s.id); if (own && s.told && s.told !== own.told) { const now = spokenLines(s); spokenLines(own).forEach((x, k) => { if (x?.say && now[k]?.say) { this.renewed.delete(now[k]!.say); this.renewed.set(x.say, now[k]!); } }); } }
    if (p.lang !== l.lang && this.resumeView) this.resumeView.caption = '';
    // Its new words come a moment after the new language.
    const g = this.state.guess;
    if (g && this.newer(g.ask) !== g.ask) this.set({ guess: { ...g, ask: this.newer(g.ask) } });
    // What they answered is kept by the name of the idea, and that may be another one now.
    for (const a of this.learner.answers) { const was = l.steps.find((s) => s?.idea === a.idea), now = steps.find((s) => s.id === was?.id); if (now) a.idea = now.idea; }
    this.reorder(steps, { wishes: p.wishes, lang: p.lang, ...(p.title ? { title: p.title } : {}), ...(p.lang !== l.lang && !l.first ? { first: l.lang } : {}) });
    const now = (v: View): View => { const s = v.kind === 'slide' && steps.find((x) => x.slide?.id === v.slide.id); return s ? { ...v, slide: s.slide } as View : v; };
    if (this.resumeView) this.resumeView.view = now(this.resumeView.view);
    this.set({ view: now(this.state.view) });
    if (this.outcomeOf(this.current)) this.askNext(this.current);
  }
  /** They picked another way of learning. What is on screen goes on, and the rest follows the new one. */
  async setMode(mode: LessonMode) {
    const l = this.state.lesson, was = modeOf(l?.mode);
    if (!l || mode === was || this.state.building || !this.api.mode) return;
    const put = (m: LessonMode) => this.set({ lesson: { ...this.state.lesson!, mode: m } }), mine = ++this.modes;
    put(mode);
    try {
      const r = await this.api.mode(l.id, this.stepNow, mode);
      if (this.closed || mine !== this.modes) return;
      this.steered({ part: 'steer', ...r });
    } catch (e) { if (this.closed || mine !== this.modes) return; console.error(e); put(was); this.trouble(); }
  }
  private modes = 0;
  /** The learner has answered this idea's quiz, so the next one may be written. */
  private outcomeOf(i: number) { return !!this.learner.answers.find((a) => a.idea === this.stepAt(i)?.idea && (a.quiz || a.skipped)); }

  /** The place an answer came from is lit up on the slide, or its page is shown when it's somewhere else. */
  private showCite(cite: Cite, slide: Slide | null) {
    const here = slide?.cite && slide.cite.sourceId === cite.sourceId && slide.cite.page === cite.page && cite.blocks.every((b) => slide.cite!.blocks.includes(b));
    this.set({ cite, own: false, ...(here || !cite.page ? { focus: slide?.kind === 'page' ? cite.blocks : [] } : { view: { kind: 'page', cite } as View, focus: cite.blocks }) });
  }

  // ---------- Seeing the learner ----------

  /** Gives the newest camera picture, when the camera is on. */
  frame: () => string | undefined = () => undefined;
  setCamera(on: boolean) { if (on && this.state.lesson) this.voice.prepare([ready('hand', this.state.lesson.lang).say]); if (!on) Object.assign(this, { seen: [], tries: [], missed: [], followed: '', glance: null, page: null, called: 0, lastLook: '', kept: {}, isReading: false, watched: this.watched && { ...this.watched, glances: 0, unsure: 0, wrote: 0 } }); this.set({ camera: on, ...(on ? {} : { holding: false }) }); if (!on) { this.nudge = null; this.frame = () => undefined; this.endHold?.(); } }
  private nudge: { look: Look; step: number; stage: string; at: number } | null = null;
  private endHold: ((l?: Line) => void) | null = null;
  private spokeAt = -1e9;
  private askedAt = -1e9;
  private heardAt = Date.now();
  /** When a sound last came in. Until it is clear what it was, it may be the learner starting to speak. */
  private soundAt = -1e9;
  private spokenUp: string[] = [];
  /** What the camera has shown lately. It lives only here, and is gone when the camera or the lesson is closed. */
  private seen: { at: number; with: With; seems: Seems; step: number }[] = [];
  /** When the teacher tried to win their attention back. */
  private tries: number[] = [];
  private followed = '';
  private missed: string[] = [];
  /** Ideas that were told another way because of how the learner looked. */
  private retold = new Set<string>();
  private past(stage: string): Past {
    const now = Date.now(), ago = (t: number) => Math.min(9999, (now - t) / 1000);
    this.seen = this.seen.filter((x) => now - x.at < 300_000).slice(-8); this.tries = this.tries.filter((t) => now - t < 420_000);
    return { seen: this.seen.map((x) => ({ ago: ago(x.at), with: x.with, seems: x.seems, here: x.step === this.stepNow })), tries: this.tries.length, sinceTry: ago(this.tries.at(-1) ?? -1e9), followed: this.followed, missed: this.missed.slice(-4), mayChange: stage === 'teach' && !this.retold.has(this.stepAt(this.stepNow)?.id ?? '') };
  }
  /** Remembers how they came across, for the next look, for answers and for the ideas still to be written. */
  private noteLook(l: Look) {
    if (!l.with) return;
    const seems = l.seems ?? 'fine';
    this.follow(l.with, this.seen.at(-1)?.with);
    this.seen.push({ at: Date.now(), with: l.with, seems, step: this.stepNow });
    const how = l.with === 'drifting' ? 'drifting' : seems, idea = this.stepAt(this.stepNow)?.idea;
    if (!idea || !['drifting', 'puzzled', 'bored', 'tired'].includes(how)) return;
    const all = (this.learner.seemed ??= []), same = all.find((x) => x.idea === idea && x.how === how);
    if (same) same.times++; else all.push({ idea, how, times: 1 });
  }
  private follow(now: With, was?: With) {
    const line = this.state.holding || this.state.paused ? '' : this.state.caption;
    if (now === 'yes') { this.missed = []; if (line) this.followed = line; }
    // One look away means nothing, so what was said is only missed from the second one on.
    else if (now !== 'unsure' && was && was !== 'yes' && was !== 'unsure' && line && !this.missed.includes(line)) this.missed.push(line);
  }

  /** The newest glance of the quick watcher. */
  private glance: { g: Glance; at: number } | null = null;
  private lastLook = '';
  /** Words for what the camera may see next, written and voiced beforehand, so that nobody waits for them. Each is said once, and then a new one is written. */
  private kept: { [k in Kept]?: { line?: Line; step: number; lang?: string } } = {};
  private keep() {
    const v = this.state.view, step = this.stepNow, lang = this.state.lesson?.lang;
    // Two of them are about the idea. The other two last, unless the language changes or they could not be written.
    const need = KEPT.filter((k) => { const x = this.kept[k]; return !x || x.lang !== lang || (x.step !== step && (k === 'call' || k === 'thumb' || !x.line)); });
    if (!need.length || step < 0 || v.kind === 'done') return;
    const was = need.map((k): { line?: Line; step: number; lang?: string } => (this.kept[k] = { step, lang }));
    void this.write(need).then((x) => {
      need.forEach((k, i) => { if (this.kept[k] === was[i] && x[k]) was[i].line = x[k]; });
      // These two are said at once. The others wait for the end of a sentence, and are voiced in that time.
      if (this.state.camera) this.voice.prepare((['call', 'gone'] as const).filter((k) => need.includes(k)).flatMap((k) => x[k]?.say ?? []));
    });
  }
  /** What can be said at once about something plain to see. Null when it needs a closer look: a quiz is waiting, or calling them once has not helped and something else has to be tried. */
  atOnce(why: Why): Look | null {
    const key = KEEPS[why], x = key && this.kept[key], m = this.moment();
    if (!key || !x?.line || x.lang !== this.state.lesson?.lang || !m || m.doing || m.sinceSpoke < 6 || ((key === 'call' || key === 'thumb') && (x.step !== m.step || !['teach', 'clip', 'page'].includes(m.stage)))) return null;
    if ((key === 'call' && m.past!.tries) || (key === 'sleepy' && this.seen.some((s) => s.seems === 'tired' && Date.now() - s.at > 30_000))) return null;
    return { sees: '', do: key === 'gone' ? 'wait' : key === 'thumb' ? 'say' : 'ask', with: key === 'call' ? 'drifting' : key === 'gone' ? 'no' : 'yes', seems: key === 'sleepy' ? 'tired' : 'fine', line: x.line };
  }
  /** It has been said, so another is written. */
  spent(why: Why) { const k = KEEPS[why]; if (k && this.kept[k]?.line) { this.keepLately(this.kept[k]!.line!); delete this.kept[k]; } }
  private isReading = false;
  /** What was last read on their page, so that "is this right?" is understood. */
  private page: { text: string; at: number } | null = null;
  /** What was seen while they worked on the quiz. */
  private watched: { at: number; glances: number; unsure: number; wrote: number; prompts: number } | null = null;
  private doubtful = false;
  private helped: Tried[] = [];
  /** When they were called back and have not been seen to return yet. */
  private called = 0;
  private faded = false;
  private readonly began = Date.now();
  /** They asked for quiet while the camera is on, so the teacher may still look at what they show. */
  private lent = false;
  private glanced(ms: number) { return this.state.camera && this.glance && Date.now() - this.glance.at < ms ? this.glance.g : null; }
  private isWriting() { return this.glanced(7000)?.doing === 'writing'; }
  private showing() { return (this.glanced(8000)?.shows ?? 'nothing') !== 'nothing'; }
  /** What the camera adds to what they say. */
  private sight(): Partial<Where> {
    if (!this.state.camera) return {};
    const l = this.seen.at(-1), p = this.page;
    return { camera: true, ...(this.showing() ? { shows: this.glance!.g.shows } : {}), ...(p && Date.now() - p.at < 300_000 ? { page: p.text } : {}), ...(l && l.seems !== 'fine' && Date.now() - l.at < 60_000 ? { seems: l.seems } : {}) };
  }
  /** Where the lesson is, for a glance. Null when nobody should be looked at: before the lesson, or once the learner has paused it themselves. */
  place(): { step: number; stage: string } | null {
    const v = this.state.view;
    return this.closed || !this.state.lesson?.steps.length || (this.state.paused && !this.lent) ? null : { step: this.stepNow, stage: this.guessing(v) ? 'guess' : v.kind === 'slide' ? 'teach' : v.kind };
  }
  /** The learner is speaking, or may be. */
  talking() { return this.state.mode === 'listen' || Date.now() - this.soundAt < this.time.falseAlarm; }
  /** The teacher is reading what they show, so the next sentence waits a moment. */
  reading(on: boolean) { if (this.isReading !== on) { this.isReading = on; this.set({}); } }
  /** One glance. It changes when the teacher speaks and what is known about them, never what is said. */
  glimpse(g: Glance) {
    if (!this.state.camera) return;
    this.keep();
    const now = Date.now(), w: With = g.doing === 'phone' ? 'drifting' : g.doing === 'away' || g.doing === 'person' ? 'no' : g.doing === 'elsewhere' || g.doing === 'dark' ? 'unsure' : 'yes';
    const key = `${w} ${g.seems}`, twice = this.lastLook === key, last = this.seen.at(-1);
    this.glance = { g, at: now };
    // One glance alone may be misread, so it only counts from the second on.
    if (twice && !(last && last.with === w && last.seems === g.seems && last.step === this.stepNow)) this.noteLook({ sees: '', do: 'nothing', with: w, seems: g.seems });
    else { this.follow(w, this.lastLook ? this.lastLook.split(' ')[0] as With : undefined); if (twice && last) last.at = now; }
    this.lastLook = key;
    if (this.watched) { this.watched.glances++; if (g.unsure || g.seems === 'puzzled') this.watched.unsure++; if (g.doing === 'writing') this.watched.wrote++; }
    if (this.called && w === 'yes') { this.helped.push({ way: 'call', ok: true }); this.called = 0; }
    else if (this.called && now - this.called > 20_000) { this.helped.push({ way: 'call', ok: false }); this.called = 0; }
    const minutes = Math.round((now - this.began) / 60_000);
    if (!this.faded && twice && minutes >= 3 && (w === 'drifting' || g.seems === 'bored' || g.seems === 'tired')) { this.faded = true; this.helped.push({ way: 'fade', ok: true, n: minutes }); }
    this.set({});
  }
  /** They got this idea's question wrong, or have been silent for long after one. */
  private struggling() {
    const a = this.learner.answers.find((x) => x.idea === this.stepAt(this.stepNow)?.idea);
    return a?.quiz === 'wrong' || a?.verdict === 'no' || (!!this.waiting && this.state.mode === 'wait' && Date.now() - Math.max(this.heardAt, this.watched?.at ?? 0) > 12_000);
  }
  /** What the teacher needs to know to make sense of a picture, or null when this is no time to speak up. */
  moment(): Omit<LookAsk, 'frames'> | null {
    const s = this.state, v = s.view;
    if (this.closed || !s.lesson?.steps.length || (s.paused && !this.lent) || (this.nudge && Date.now() - this.nudge.at < this.time.freshLook) || s.mode === 'listen' || s.mode === 'think' || (this.trying ? s.mode !== 'wait' : this.busy && !s.holding && !this.answering && !this.prompting) || Date.now() - this.soundAt < this.time.falseAlarm || !['slide', 'quiz', 'explain', 'check', 'page', 'clip', 'home', 'done'].includes(v.kind)) return null;
    const ago = (t: number) => Math.min(9999, (Date.now() - t) / 1000);
    return { step: this.stepNow, stage: this.guessing(v) ? 'guess' : v.kind === 'slide' ? 'teach' : v.kind, line: s.caption, quietFor: ago(this.heardAt), sinceSpoke: ago(this.spokeAt), sinceAsked: ago(Math.max(this.askedAt, v.kind === 'quiz' || v.kind === 'explain' || this.guessing(v) ? Date.now() : -1e9)), holding: s.holding, ...(s.paused ? { paused: true } : {}), ...(this.struggling() ? { struggling: true } : {}), recent: this.spokenUp.slice(-6), ...(this.trying ? { doing: doing(this.trying) } : {}), past: this.past(this.guessing(v) ? 'guess' : v.kind === 'slide' ? 'teach' : v.kind) };
  }
  /** Something the teacher noticed. It is said after the current sentence, and never over the learner. A raised hand stops the teacher at once. False when this is no time to say it, so that it is tried again. */
  notice(l: Look, why?: Why): boolean {
    const m = this.state.camera ? this.moment() : null;
    if (!m) return false;
    this.noteLook(l);
    if (l.help) this.set({ help: l.help });
    if (l.work?.text) this.page = { text: l.work.text, at: Date.now() };
    if (l.work?.slip) this.helped.push({ way: 'slip', ok: true, detail: l.work.slip });
    if (l.do === 'go') { this.endHold?.(l.line); return true; }
    // A hand is answered every time, and a phone is called out every time, also in the same words.
    const again = why === 'hand' || why === 'phone';
    if (l.do === 'nothing' || !l.line || this.state.holding || (!again && this.spokenUp.some((x) => alike(x, l.line!.caption)))) return true;
    this.nudge = { look: l, step: m.step, stage: m.stage, at: Date.now() };
    this.voice.prepare([l.line.say]);
    // While a hint is being said, or an answer to a hand that is up again, the new thing comes first.
    const cut = this.busy && (why === 'hand' || (this.prompting && l.with === 'drifting'));
    if (cut || this.trying || this.state.paused || (!this.busy && (this.state.view.kind === 'clip' || (this.waiting && this.state.mode === 'wait')))) this.speakUp();
    else {
      this.set({});
      // Nobody hears the rest of this sentence, so they are called back now and it is told again afterwards.
      if (l.with === 'drifting' || why === 'hand' || why === 'gone') void this.cutIn(this.nudge, l.line.say);
    }
    return true;
  }
  /** Breaks off the sentence for something that can't wait. The lesson goes on until the new words can be heard, so there is never a silence in between, and it fades instead of being chopped. A sentence that is nearly over is left to end. */
  private async cutIn(n: Tutor['nudge'], say: string) {
    const may = () => this.nudge === n && this.voice.playing && !this.busy && this.voice.progress < 0.8, gone = () => { this.enough = false; this.voice.stop(); };
    if (!may()) return;
    if (!this.voice.ready) return gone();
    await Promise.race([this.voice.ready(say).catch(() => {}), this.rest(this.time.cutBy)]);
    if (!may()) return;
    this.voice.duck(true);
    await this.rest(120);
    if (may()) gone(); else if (this.state.mode !== 'listen') this.voice.duck(false);
  }
  /** Says it, and for a question leaves room for the answer. Whatever the learner says is handled like any other interruption. */
  private speakUp() {
    const n = this.nudge!;
    this.nudge = null;
    // The learner spoke, or the lesson went on, while this waited for the sentence to end.
    if (!this.moment() || (n.look.with !== 'drifting' && !n.look.help && (this.moment()!.step !== n.step || this.moment()!.stage !== n.stage)) || this.heardAt > n.at || Date.now() - n.at > this.time.freshLook) return;
    const l = n.look, line = l.line!, mine = ++this.turn, rest = this.state.paused;
    if (this.answering || this.prompting) { this.answering = this.prompting = false; this.abort?.abort(); this.voice.stop(); }
    this.busy ??= holder();
    this.clipPause(true);
    this.aside = true;
    if (rest) this.set({ paused: false });
    this.resumeView ??= { view: this.state.view, focus: this.state.focus, caption: this.state.caption, reached: this.state.reached };
    this.spokeAt = Date.now();
    if (l.do === 'ask') this.askedAt = this.spokeAt;
    // Waiting for them is the last thing to try, so after it the count starts again.
    if (l.do === 'wait') this.tries = []; else if (l.with === 'drifting') { this.tries.push(this.spokeAt); this.called = this.spokeAt; }
    if (l.do === 'change') this.helped.push({ way: 'again' });
    this.spokenUp.push(line.caption);
    this.log('(camera)', `${l.with ?? ''} ${l.seems ?? ''}, ${l.do}: ${line.caption}`);
    // The learner's next words are most likely about this, so it counts as the line they are replying to.
    this.history.push({ heard: '(said nothing)', said: line.caption });
    this.resumeView.caption = line.caption;
    (async () => {
      const more = l.do === 'change' && l.how ? this.retell(l.how) : null;
      await this.sayNowLine(line, mine);
      if (more) await more(mine);
      // Someone in danger matters more than the lesson, so it waits until they want it back.
      if (l.help) { this.release(); this.stopped = Date.now(); this.set({ paused: true, mode: 'wait', help: l.help, care: { text: line.caption, aloud: false } }); this.lent = this.state.camera; this.clipPause(true); return; }
      if (l.do === 'ask') {
        // Someone who is looking at the lesson again and says nothing wants it to go on, so it doesn't wait as long for them.
        const soon = Math.min(this.time.afterBack, this.time.afterNudge);
        await this.pauseFor(soon, mine);
        const g = this.glanced(5000), back = l.with === 'drifting' && !!g && (g.doing === 'lesson' || g.doing === 'writing') && !g.hand;
        if (!back) await this.pauseFor(this.time.afterNudge - soon, mine);
      }
      if (l.do === 'wait' && this.state.camera && !this.trying && !(await this.hold(mine))) { this.release(); this.set({ paused: true, mode: 'wait' }); return; }
      this.release();
      // They had asked for quiet, so it is quiet again.
      if (rest) { this.set({ paused: true, mode: 'wait' }); this.lent = this.state.camera; }
    })().catch((e) => { if (!(e instanceof Stale)) { console.error(e); if (mine === this.turn) this.release(); } });
  }
  /** Tells the idea on screen another way, without being asked. It is being written while the teacher says that it's coming. */
  private retell(how: string) {
    const lines: Line[] = [], abort = this.abort = new AbortController(), step = this.stepAt(this.stepNow);
    let over = false;
    if (step) this.retold.add(step.id);
    this.api.reply(this.state.lesson!.id, '(said nothing)', { ...this.where(this.resumeView!.view), redo: how }, (p) => { if (p.part === 'line') { lines.push(p.line); this.voice.prepare([p.line.say]); } this.set({}); }, abort.signal)
      .catch(() => {}).finally(() => { over = true; this.set({}); });
    return async (mine: number) => {
      for (let k = 0; ; k++) {
        while (k >= lines.length && !over) { if (mine !== this.turn || this.closed) throw new Stale(); if (this.state.mode !== 'think') this.set({ mode: 'think' }); else await this.changed.promise; }
        if (k >= lines.length) break;
        await this.sayNowLine(lines[k], mine);
      }
      // It has just been told in full, so the sentence it broke into isn't needed any more.
      if (lines.length) this.enough = true;
      if (!lines.length) return;
      const words = this.write(['back']);
      this.history.push({ heard: '(said nothing)', said: lines.map((l) => l.caption).join(' ') });
      await this.pauseFor(this.time.afterAnswer, mine);
      this.enough = !this.waiting && this.lastProgress >= 0.6;
      await this.sayNowFrom(words, 'back', mine);
    };
  }
  /** The lesson waits until the learner is seen to be ready, or speaks. False when they were away so long that it is paused instead. */
  private async hold(mine: number): Promise<boolean> {
    let back: { line?: Line } | null = null, late = false;
    this.endHold = (line) => { back = { line }; this.set({}); };
    const t = setTimeout(() => { late = true; this.set({}); }, this.time.longestHold);
    this.lull = true;
    this.set({ holding: true, mode: 'wait' });
    try { while (!back && !late) { if (mine !== this.turn || this.closed) throw new Stale(); await this.changed.promise; } }
    finally { clearTimeout(t); this.endHold = null; this.lull = false; this.set({ holding: false }); }
    if (mine !== this.turn) throw new Stale();
    const line = (back as { line?: Line } | null)?.line;
    if (line) await this.sayNowLine(line, mine);
    return !late;
  }

  // ---------- Trying something at home ----------

  private home: Activity | null = null;
  /** What the learner is trying right now. The lesson waits for them, and everything they say is about this first. */
  private trying: Activity | null = null;
  private tried = false;
  /** Asks once whether something in this lesson is worth trying. The lesson never waits for the answer. */
  private async findHome() {
    try { await this.until(() => !!this.state.lesson && !this.state.building); this.home = (await this.api.home?.(this.state.lesson!.id)) ?? null; } catch { /* The lesson is complete without it. */ }
  }
  /** Offers it after the idea it belongs to, at most once in a lesson. */
  private async offerHome(i: number) {
    const a = this.home;
    if (!a || this.tried || a.step !== this.stepAt(i)?.id || this.state.outcomes[i] === 'skipped') return;
    await this.part(async () => {
      await this.clear();
      const mine = ++this.turn;
      this.busy = holder();
      this.resumeView = { view: this.state.view, focus: [], caption: '', reached: this.state.reached };
      this.tryOut(a, mine).then(() => this.release()).catch((e) => { if (!(e instanceof Stale)) { console.error(e); if (mine === this.turn) this.endTry(); } });
      await this.clear();
    });
  }
  /** Shows it and says what to do. */
  private async tryOut(a: Activity, mine: number) {
    this.trying = a; this.tried = true;
    this.history.push({ heard: '(tries something at home)', said: a.lines.map((l) => l.caption).join(' ') });
    this.set({ view: { kind: 'home', step: this.stepNow, activity: a }, focus: [], reached: 0, own: false, cite: undefined, sites: undefined });
    this.voice.prepare(a.lines.map((l) => l.say));
    for (const l of a.lines) await this.sayNowLine(l, mine);
    this.askedAt = Date.now();
  }
  /** Quiet, until they speak or the camera shows something. After a long silence the lesson goes on. */
  private leaveToIt() {
    const mine = ++this.turn;
    this.set({ view: { kind: 'home', step: this.stepNow, activity: this.trying! }, focus: [], own: false, cite: undefined, sites: undefined, heard: '' });
    this.pauseFor(this.time.trying, mine).then(() => this.sayNowFrom(this.write(['back']), 'back', mine)).then(() => this.endTry()).catch((e) => { if (!(e instanceof Stale)) console.error(e); });
  }
  private endTry() { this.trying = null; this.enough = false; this.release(); }

  // ---------- Video clips ----------

  private clipPause: (paused: boolean) => void = () => {};
  /** The player on screen tells the tutor how to pause it, and when the clip is over. */
  attachClip(control: (paused: boolean) => void) { this.clipPause = control; return () => { if (this.clipPause === control) this.clipPause = () => {}; }; }
  clipEnded = () => this.clipDone?.();
  private async clip(i: number, turn?: number) {
    const over = later<void>();
    this.clipDone = over.resolve;
    this.set({ view: { kind: 'clip', step: i }, mode: 'speak', caption: '', focus: [] });
    const s = clipOf(this.stepAt(i)!);
    const longest = s ? setTimeout(() => over.resolve(), (s.end - s.start) * 1000 + 180_000) : undefined;
    await over.promise;
    clearTimeout(longest);
    this.clipDone = null;
    if (turn === undefined) await this.clear();
    else if (turn !== this.turn) throw new Stale();
  }

  // ---------- Pictures ----------

  private drawSoon(s: Slide | MadeSlide) {
    if (s.kind !== 'made' || (s.visual.type !== 'diagram' && s.visual.type !== 'photo') || (s.visual.type === 'photo' ? s.visual.photo : s.visual.svg) || this.state.photos[s.id] || this.state.pictures[s.id] || this.drawing.has(s.id)) return;
    this.drawing.set(s.id, this.api.draw(this.state.lesson!.id, s.id, (svg, photo) => { if (this.closed) return; if (photo) this.set({ photos: { ...this.state.photos, [s.id]: photo } }); else this.set({ pictures: { ...this.state.pictures, [s.id]: svg ?? '' } }); }).catch(() => {}).finally(() => { this.finished.add(s.id); this.set({}); }));
  }

  /** They asked to be shown something, so the teacher sets the scene and then waits for the picture before explaining it. */
  private async drawn(s: Slide | MadeSlide, part: number, mine: number) {
    // They asked for this picture, so it is waited for longer than one of the lesson's own.
    const since = Date.now(), before = this.waitedFor.get(s.id) ?? 0, coming = () => this.coming(s, part, this.time.picture * 2);
    if (!coming()) return;
    const words = this.told.has(s.id) ? null : this.writeWait(s);
    let next = since + this.time.blank;
    const lines: Cue[] = words ? ['drawing', 'drawing2'] : [];
    while (coming()) {
      if (lines.length && Date.now() > next) { this.told.add(s.id); await this.sayNowFrom(words!, lines.shift()!, mine); next = Date.now() + this.time.chat; }
      await this.pauseFor(100, mine);
      this.waitedFor.set(s.id, before + Date.now() - since);
    }
  }

  // ---------- Controls ----------

  pick(option: number) { const v = this.state.view; if (v.kind === 'quiz' && v.pick === undefined && (!this.busy || this.prompting)) { this.hush(); this.unanswereds = 0; if (this.state.paused) this.set({ paused: false }); this.give('quiz', option); } }
  /** Pauses or carries on. `quiet` is for when the app pauses the lesson, not the learner. */
  togglePause(quiet = false) {
    const paused = !this.state.paused;
    this.set({ paused });
    if (paused) this.voice.stop(); else this.endHold?.();
    this.clipPause(paused);
    if (paused && !quiet) void this.checkIn();
  }
  private stopped = 0;
  private async careFor(line: Line) {
    const care = { text: line.caption, aloud: true };
    this.keepLately(line);
    this.saying = line.say;
    this.set({ care });
    await this.voice.play(line.say, this.state.speed, () => {}).catch(() => {});
    if (this.state.care === care) this.set({ care: { ...care, aloud: false } });
  }
  /** Asks what happened, the way a person would, looks in once more much later, and then leaves them in peace. */
  private async checkIn() {
    const soon = Date.now() - this.stopped < 120_000, v = this.state.view;
    const mine = this.stopped = Date.now(), still = () => this.state.paused && !this.closed && !this.busy && this.state.mode !== 'listen' && this.stopped === mine;
    if (v.kind === 'prep' || v.kind === 'done' || this.trying) return;
    const words = this.write(['pause'], { why: soon ? 'soon' : this.waiting ? 'thinking' : undefined });
    // A tap that is taken back at once needs no question.
    await this.rest(this.time.checkIn);
    const line = (await words).pause;
    if (!still()) return;
    if (line) await this.careFor(line);
    if (soon) return;
    await this.rest(this.time.checkAgain);
    if (!still()) return;
    const more = (await this.write(['pause2'])).pause2;
    if (still() && more) await this.careFor(more);
  }
  /** Opens the side bar when the learner asks for it. */
  onMenu: () => void = () => {};
  /** How the ideas went last time, by their ids. */
  remember(marks: Record<string, Outcome>) { this.set({ outcomes: Object.fromEntries((this.state.lesson?.steps ?? []).flatMap((s, i) => (marks[s.id] ? [[i, marks[s.id]]] : []))) }); }
  /** The lesson is about to start at an idea the learner chose, so that one is written if it isn't yet. */
  aim(i: number) { this.goal = this.stepAt(i)?.id ?? ''; }
  /** Goes to an idea the learner chose. Whatever is being said or answered ends at once. */
  goTo(i: number) {
    const s = this.stepAt(i);
    if (!s || this.closed || this.state.building || s.state === 'dropped' || s.state === 'known') return;
    this.turn++;
    this.abort?.abort();
    clearTimeout(this.alarm); clearTimeout(this.finalTimer);
    Object.assign(this, { lastPartial: '', unanswered: '', early: null, nudge: null, trying: null, enough: false, aside: false, asideTill: 0, onward: false, rewind: false, skipLine: false });
    this.goal = s.id;
    this.set({ guess: null });
    this.failed.delete(i);
    this.jump = new Jump('go');
    this.clipDone?.();
    this.voice.stop();
    this.voice.duck(false);
    if (this.busy) this.release(false);
    this.set({ paused: false, error: '' });
  }
  cycleSpeed() { const at = SPEEDS.findIndex((s) => Math.abs(s - this.state.speed) < 0.06); this.setSpeed(SPEEDS[(at + 1) % SPEEDS.length]); }
  private changeSpeed(c: 'slower' | 'faster') { this.setSpeed(Math.min(1.5, Math.max(0.65, +(this.state.speed + (c === 'slower' ? -0.2 : 0.25)).toFixed(2)))); }
  private setSpeed(speed: number) { this.set({ speed }); this.voice.speed(speed); }
  setMuted(muted: boolean) { this.set({ muted }); if (muted && this.state.mode === 'listen') this.onFinal(this.lastPartial); }
  toggleCaptions() { this.set({ captions: !this.state.captions }); }
  setMic(mic: State['mic']) { this.set({ mic }); }
  setNet(net: State['net']) { if (net !== this.state.net) { if (this.state.net === 'down') this.heardAt = Date.now(); this.set({ net }); } }
  /** The line can be heard, so the voice is there. */
  private heardLine(line: Line) { if (this.state.noVoice) this.set({ noVoice: false }); this.look(line); }
  /** A line without sound: on a bad connection it is said again once that is over. True when it should be. */
  private async reconnect(line: Line): Promise<boolean> {
    if (this.state.net === 'ok') {
      // They read it instead: as long as saying it would take, unless something else comes up.
      this.set({ noVoice: true }); this.look(line);
      const turn = this.turn; let read = false;
      const t = setTimeout(() => { read = true; this.set({}); }, (1500 + line.caption.length * 70) / this.state.speed);
      try { await this.until(() => read || this.closed || !!this.jump || this.turn !== turn); } finally { clearTimeout(t); }
      return false;
    }
    while (this.state.net === 'down' && !this.closed) await this.changed.promise;
    return true;
  }
  setError(error: string) { this.set({ error, building: false }); }
  /** A tap on the wave: carry on when paused, otherwise hush and listen. */
  tap() { if (this.state.paused) this.togglePause(); else if (this.lull) this.type(this.trying ? 'skip' : 'ok'); else if (this.state.mode === 'speak') this.togglePause(); }
  close() { if (!this.closed && this.state.lesson) this.api.over?.(this.state.lesson.id); this.closed = true; this.turn++; clearTimeout(this.alarm); clearTimeout(this.finalTimer); this.abort?.abort(); this.busy?.resolve(); this.clipDone?.(); this.voice.close(); this.set({}); }
}

/** Where an idea stands for this learner, for the list of ideas. */
export type IdeaState = 'now' | 'done' | 'known' | 'again' | 'skipped' | 'coming';
export const ideaState = (s: State, i: number): IdeaState => ('step' in s.view && s.view.step === i ? 'now' : wentState(s.outcomes[i], s.lesson?.steps[i]));
/** The same for a lesson that isn't open, from what was kept about it. */
export function wentState(o: Outcome | undefined, step: Step | undefined): IdeaState {
  return o === 'first' || o === 'second' ? 'done' : o === 'known' || step?.state === 'known' ? 'known' : o === 'missed' ? 'again' : o === 'skipped' ? 'skipped' : 'coming';
}
/** The part of the video an idea comes from. Older lessons keep it on the slide. */
export const clipOf = (s: Step): { videoId: string; start: number; end: number } | undefined => s.clip ?? (s.slide.kind === 'video' ? s.slide : undefined);
/** What the server is told about the activity. */
const doing = (a: Activity) => `${a.title}. Uses: ${a.need.join(', ')}. Steps: ${a.todo.join('; ')}. What should happen: ${a.result}`;
/** Nearly the same sentence, so it isn't said twice. */
const alike = (a: string, b: string) => { const w = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []), x = w(a), y = w(b); return [...x].filter((k) => y.has(k)).length / Math.max(1, Math.min(x.size, y.size)) >= 0.75; };
const holder = () => { const d = later<void>(); return { promise: d.promise, resolve: () => d.resolve() }; };
/** "Ho gaya", after drawing. */
const isDone = (s: string) => /^\W*(ho gaya|ho gayi|bana diya|bas|done|finished|that s it|हो गया|बना दिया|बस)\W*(bas|done|hai|है)?\W*$/i.test(s.replace(/’|'/g, ' '));
/** Telling an explanation apart from a question, while the learner is explaining. */
/** "One minute, I'll tell you": not an answer yet. */
export const needsTime = (s: string) => s.trim().split(/\s+/).length <= 9 && /(^|\s)((ek|do|one|two|a|एक|दो) (minute|min|second|sec|moment|मिनट|मिनिट|सेकंड)|ruko|ruk jao|ruk jaiye|wait|hold on|sochne do|रुको|रुकिए|सोचने दो)([\s,.!?।]|$)/iu.test(s);
export const asksSomething = (s: string) => /\?\s*$/.test(s) && s.split(/\s+/).length <= 12 && /(^|\s)(kya|kyun|kyon|kaise|kaunsa|kitn\w+|matlab|what|why|how|which|can you|hint|क्या|क्यों|कैसे|कितन\S*|मतलब)(\s|\?|$)/i.test(s);
