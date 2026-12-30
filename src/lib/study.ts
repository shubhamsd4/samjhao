import type { Box, Cite, Lesson, Line, Look, MadeSlide, Photo, Why } from '../../shared/types.ts';
import type { AskPart, Did, Item, Kind, Marked, PracticeAsk, Say, Scope, Spot, Turn } from '../../shared/study.ts';
import type { HelpFor } from '../../shared/help.ts';
import type { Lang } from '../../shared/languages.ts';
import type { Level } from '../../shared/level.ts';
import { isFiller, isNod, isUnderstood, spokenOption } from '../../shared/commands.ts';
import { roman } from '../../shared/roman.ts';
import { isEcho, soundsLike, surelyNot, isKnown, isNo, isOn, simple, type Simple } from './simple.ts';
import type { VoiceLike } from './tutor.ts';

/** A page of one of the files. All files together are counted as one long book. */
export interface PageRef { source: string; page: number }
/** What they chose: from word `a` of sentence `from` to word `b` of sentence `to` on that page. `page` counts from 1. In a video `page` is 0, `from` and `to` are lines of the transcript, `a` and `b` count letters, and `time` and `until` say when it was said. */
export interface Chosen { page: number; text: string; from: number; to: number; a?: number; b?: number; boxes: Box[]; time?: number; until?: number; /** The picture of the video that they point at. `text` says what is in it, once she has read it. */ shot?: string }
export const sameChoice = (x: Chosen | null, y: Chosen) => !!x && x.page === y.page && x.from === y.from && x.to === y.to && x.text === y.text;
/** A longer piece holds more to ask about. */
export const howMany = (text: string) => { const n = text.trim().split(/\s+/).length; return n <= 30 ? 2 : n <= 70 ? 3 : n <= 120 ? 4 : 5; };
export interface Answer { ask: string; lines: Line[]; /** The line she is at. Everything up to it is on the picture. */ now: number; /** How many of the lines about the picture have been said. */ shown?: number; slide?: MadeSlide; cite?: Cite; over: boolean }
export interface Practice { kind: Kind; scope: Scope; items: Item[]; i: number; at: 'loading' | 'ask' | 'marking' | 'shown' | 'done' | 'empty'; /** For each question: the option they picked, or null. */ picks: (number | null)[]; right: (boolean | undefined)[]; /** The card was turned by hand, so they say themselves whether they knew it. */ self?: boolean }
export interface Player { play(): void; pause(): void; seek(s: number): void; time(): number }
export type Offer = 'line' | 'stuck' | 'fast' | 'camera' | 'clear' | 'last' | 'level';

export interface StudyState {
  lesson: Lesson | null;
  /** Text: she writes and is not heard, and the microphone is off. */
  text: boolean;
  mode: 'quiet' | 'listen' | 'think' | 'speak';
  caption: string;
  heard: string;
  line: Chosen | null;
  answer: Answer | null;
  practice: Practice | null;
  offer: Offer | null;
  muted: boolean;
  mic: 'asking' | 'on' | 'blocked' | 'offline';
  camera: boolean;
  page: number; pages: PageRef[]; read: number[];
  /** Asks the page or the video to move there. `n` changes each time. */
  go: { page: number; n: number };
  time: number; length: number; playing: boolean;
  saved: string;
  /** Who they can call. It stays until they go on. */
  help: HelpFor[] | null;
  error: string;
  pictures: Record<string, string | null>;
  photos: Record<string, Photo>;
}

export interface StudyApi {
  sayings(id: string): Promise<Record<Say, Line>>;
  ask(id: string, heard: string, spot: Spot, history: Turn[], typed: boolean, each: (p: AskPart) => void, signal: AbortSignal): Promise<void>;
  practice(id: string, a: PracticeAsk, signal: AbortSignal): Promise<Item[]>;
  mark(id: string, i: Item, heard: string): Promise<Marked>;
  practised(id: string, i: Item, right: boolean): void;
  /** Keeps that this happened. */
  did(id: string, what: Did): void;
  translate(id: string, line: string): Promise<Line>;
  /** Whether she should ask how much they know. */
  asksLevel(id: string): Promise<boolean>;
  /** False when what they said was no answer to that. */
  saysLevel(id: string, x: { level: Level } | { asked: string; heard: string }): Promise<boolean>;
  /** What can be seen in a picture of the video, in words. */
  frame(id: string, frame: string): Promise<string>;
  draw(id: string, slide: string, each: (svg: string | null, photo?: Photo) => void): Promise<void>;
}
/** Kept in this browser, so they come back to where they were. */
export interface Kept { page: number; time: number; read: number[]; missed: Item[]; had: string[]; last: Chosen | null; /** She has asked how much they know. */ level?: boolean }
export interface Memory { get(id: string): Kept | null; set(id: string, k: Kept): void }
export const local: Memory = {
  get: (id) => { try { const k = JSON.parse(localStorage.getItem(`samjhao:study:${id}`) ?? 'null'); return k && Array.isArray(k.read) && Array.isArray(k.missed) && Array.isArray(k.had) ? k : null; } catch { return null; } },
  set: (id, k) => { try { localStorage.setItem(`samjhao:study:${id}`, JSON.stringify(k)); } catch { /* Full or blocked: only the place is lost. */ } },
};

/** All in seconds. */
export const PATIENCE = { /** This long in silence she waits for a picture. Without it, nothing is said about it. */ drawing: 30, /** On one page without a word. */ stuck: 150, /** Between two things she says by herself. */ gap: 240, /** After this the camera is offered, once. */ camera: 60, /** A page counts as read after this. */ read: 3, /** Three new pages within this is too quick. */ fast: 18, /** No final words after this: what was heard so far has to do. */ final: 2.5 };
const PROMPTS = { line: 'Explain simply what I selected.', example: 'Give me an example of what I selected, from everyday life.', stuck: 'Explain the hardest idea on this page simply.', last: 'I still do not understand what I selected. Explain it another way.' };

/** Reading or watching by oneself, with the teacher next to you. She speaks only when asked, or when there is a good reason. */
export class Study {
  state: StudyState;
  /** Set by the screen. */
  player: Player | null = null;
  /** A place in the video that was asked for before the player was there. */
  wanted: number | null = null;
  onCamera: () => void = () => {};
  onTeach: () => void = () => {};
  onEnd: () => void = () => {};
  onMenu: () => void = () => {};
  /** The text of a page, for the time before the server has read it. */
  textOf: (page: number) => string = () => '';
  private say_: Partial<Record<Say, Line>> = {};
  private listeners = new Set<() => void>();
  private history: Turn[] = [];
  private queue: { line: Line; on?: () => void; /** It stands on the screen already. */ hide?: boolean; /** It is about the picture. */ about?: boolean }[] = [];
  private turn = 0; private draining = false; private saying = '';
  private abort = new AbortController(); private asking: AbortController | null = null;
  private clock: ReturnType<typeof setInterval> | undefined; private finalTimer: ReturnType<typeof setTimeout> | undefined;
  private partial = ''; private resume = false;
  private since = 0; private lastWord = 0; private lastNudge = -1e9; private began = 0; private turns: number[] = []; private nudged = new Set<number>();
  private missed: Item[] = []; private had: string[] = []; private last: Chosen | null = null; private restored = false;
  private ready!: () => void; private isReady = new Promise<void>((r) => { this.ready = r; });
  private closed = false;

  constructor(private voice: VoiceLike, private api: StudyApi, readonly video: boolean, text = false, private memory: Memory = local, private now = () => Date.now() / 1000, private askCamera = () => false) {
    this.state = { lesson: null, text, mode: 'quiet', caption: '', heard: '', line: null, answer: null, practice: null, offer: null, muted: false, mic: text ? 'on' : 'asking', camera: false, page: 1, pages: [], read: [], go: { page: 1, n: 0 }, time: 0, length: 0, playing: false, saved: '', help: null, error: '', pictures: {}, photos: {} };
    this.began = this.since = this.lastWord = this.now();
    this.clock = setInterval(() => this.tick(), 1000);
  }
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  snapshot = () => this.state;
  private set(x: Partial<StudyState>) { if (this.closed) return; this.state = { ...this.state, ...x }; this.listeners.forEach((f) => f()); }

  // ---------- The lesson ----------

  /** The material has been read. Until then the page can be read already, and questions wait. */
  open(lesson: Lesson) {
    const k = this.memory.get(lesson.id);
    this.restored = !!k;
    // It was opened in the middle: they come from a lesson that had got to here.
    if (!k && lesson.from) { if (this.video) this.set({ time: lesson.from }); else if (this.state.page === 1) this.set({ page: lesson.from, go: { page: lesson.from, n: this.state.go.n + 1 } }); }
    if (k) { this.missed = k.missed; this.had = k.had; this.last = k.last; this.askedLevel = !!k.level; }
    if (!this.askedLevel) void this.api.asksLevel(lesson.id).then((ask) => { this.wantsLevel = ask; }, (e: Error) => console.warn('level:', e.message));
    this.set({ lesson, ...(k ? { read: [...new Set([...k.read, ...this.state.read])], ...(this.state.page === 1 && k.page > 1 ? { page: k.page, go: { page: k.page, n: this.state.go.n + 1 } } : {}), ...(k.time > 5 && this.state.time < 2 ? { time: k.time } : {}) } : {}) });
    void this.api.sayings(lesson.id).then((s) => {
      if (this.closed) return;
      this.say_ = s;
      if (!this.state.text) this.voice.prepare([s.line, s.right, s.wrong].filter(Boolean).map((x) => x.say));
      this.ready();
      if (this.state.mode !== 'quiet' || this.state.caption || this.state.practice) return;
      // They chose a line while the PDF was still being read.
      if (this.state.line) { if (!this.state.text && !this.state.answer) this.words('line', 'line'); return; }
      const back = this.restored && this.last;
      if (back && !this.video) { this.set({ line: back, page: back.page, go: { page: back.page, n: this.state.go.n + 1 } }); this.last = null; this.words('last', 'last'); }
      else this.words(this.restored ? 'back' : this.video ? 'watch' : 'read');
    }, (e: Error) => { console.warn('sayings:', e.message); this.ready(); });
  }
  /** She asks once, at a quiet moment. Whoever has asked something already has shown it by that. */
  private wantsLevel = false;
  private askLevel(): boolean {
    if (!this.wantsLevel) return false;
    this.wantsLevel = false;
    if (this.history.length || !this.say_.level) return false;
    this.askedLevel = true; this.keep(); this.nudge('level', 'level'); return true;
  }
  private askedLevel = false;
  /** They tapped it. */
  chooseLevel(level: Level) { this.interrupt(); this.set({ offer: null }); this.api.saysLevel(this.id, { level }).catch((e: Error) => console.warn('level:', e.message)); this.words('fit'); }
  /** They said it in their own words, or they asked something instead. Then that is answered. */
  private async tellLevel(text: string, typed: boolean) {
    this.hush(); this.asking?.abort();
    const mine = this.asking = new AbortController(), asked = this.say_.level?.caption ?? '';
    this.set({ mode: 'think', offer: null, caption: '' });
    const told = await this.api.saysLevel(this.id, { asked, heard: text }).catch(() => false);
    if (this.asking !== mine || mine.signal.aborted || this.closed) return;
    this.asking = null;
    if (told) return this.words('fit');
    if (isNod(text) || isNo(text)) return this.quietly();
    void this.ask(text, typed);
  }
  setPages(pages: PageRef[]) { this.set({ pages, page: Math.min(this.state.page, pages.length || 1) }); }
  get id() { return this.state.lesson?.id ?? ''; }
  close() {
    this.keep();
    this.closed = true;
    clearInterval(this.clock); clearTimeout(this.finalTimer);
    this.abort.abort(); this.asking?.abort(); this.turn++; this.voice.close(); this.listeners.clear();
  }
  private keep() { if (this.id) this.memory.set(this.id, { page: this.state.page, time: this.state.time, read: this.state.read, missed: this.missed.slice(-20), had: this.had.slice(-40), last: this.last, ...(this.askedLevel ? { level: true } : {}) }); }

  // ---------- Speaking ----------

  /** Says one of the sentences that are always there. */
  private words(k: Say, offer: Offer | null = null) { const line = this.say_[k]; if (!line) return; this.hush(); this.offeredAt = this.now(); this.set({ offer, heard: '' }); this.speak(line); }
  // ---------- Words and picture ----------

  /** Said while the picture is still being drawn. */
  private spare: Line[] = [];
  /** The picture of this answer: undefined while it is drawn, then whether there is one. */
  private art: { ok?: boolean } | null = null;
  /** Waits for the picture, and goes on teaching meanwhile. False when there will be none: then nothing is said about it. */
  private async drawn(mine: number): Promise<boolean> {
    let still = 0;
    while (mine === this.turn) {
      if (this.art?.ok !== undefined) return this.art.ok;
      if ((!this.art && !this.asking) || still >= PATIENCE.drawing * 10) return false;
      const more = this.state.text ? undefined : this.spare.shift();
      if (more) { await this.voiced(more, () => { this.add(more); this.set({ caption: more.caption, mode: 'speak' }); }, mine); continue; }
      still++; await new Promise((r) => setTimeout(r, 100));
    }
    return false;
  }
  private async voiced(line: Line, begins: () => void, mine: number) {
    const show = () => { if (mine === this.turn) begins(); };
    this.saying = line.say;
    try { await this.voice.play(line.say, 1, show); }
    catch { show(); await new Promise((r) => setTimeout(r, 1200 + line.caption.length * 45)); }
  }
  /** A line that is part of the answer from the moment it is said. */
  private add(line: Line, about = false) { const a = this.state.answer; if (a) this.answered({ lines: [...a.lines, line], now: a.lines.length, ...(about ? { shown: (a.shown ?? 0) + 1 } : {}) }); }

  private speak(line: Line, on?: () => void, hide?: boolean, about?: boolean) { this.queue.push({ line, on, hide, about }); if (!this.draining) void this.drain(this.turn); }
  private hush() { this.turn++; this.queue = []; this.spare = []; this.art = null; this.draining = false; this.saying = ''; this.voice.stop(); }
  private async drain(mine: number) {
    this.draining = true;
    while (this.queue.length && mine === this.turn) {
      const { line, on, hide, about } = this.queue.shift()!;
      if (about && !(await this.drawn(mine))) { if (mine === this.turn && !this.queue.length && this.state.offer === 'clear') this.set({ offer: null }); continue; }
      if (mine !== this.turn) return;
      const show = () => { if (mine === this.turn) { on?.(); this.set({ ...(hide ? {} : { caption: line.caption }), mode: this.state.text ? this.state.mode : 'speak' }); } };
      if (this.state.text) { show(); continue; }
      const next = this.queue[0]?.about && !about && !this.art?.ok ? [this.spare[0], this.queue[0].line] : [this.queue[0]?.line];
      this.voice.prepare(next.flatMap((x) => (x ? [x.say] : [])));
      await this.voiced(line, show, mine);
    }
    if (mine !== this.turn) return;
    this.draining = false; this.saying = '';
    if (this.state.mode === 'speak') this.set({ mode: this.asking ? 'think' : 'quiet' });
    if (!this.asking) this.rested();
  }
  /** Everything has been said. */
  private rested() {
    this.lastWord = this.now();
    const a = this.state.answer;
    if (a && !a.over) this.set({ answer: { ...a, over: true } });
    // A question back is waited for. Anything else, and the video goes on.
    if (this.video && this.resume && !this.state.offer && !this.state.practice) { this.resume = false; const mine = this.turn; setTimeout(() => { if (mine === this.turn && this.state.mode === 'quiet' && !this.state.practice) { this.set({ answer: null, caption: '' }); this.player?.play(); } }, 1200); }
  }

  // ---------- Listening ----------

  onStart = () => { if (this.deaf) return; if (this.voice.playing) this.voice.duck(true); };
  onPartial = (text: string) => {
    if (this.deaf || (this.saying && isEcho(text, this.saying)) || this.noise(text) || this.fromVideo(text)) return;
    // The first scraps of a sentence can't be told from the video. It goes on until two words are surely not its own.
    if (this.state.playing && !surelyNot(text, this.inVideo()) && !simple(text, true)) return;
    this.partial = text; this.lastWord = this.now();
    this.interrupt();
    this.set({ mode: 'listen', heard: this.shown(text) });
    clearTimeout(this.finalTimer); this.finalTimer = setTimeout(() => this.onFinal(this.partial), PATIENCE.final * 1000);
  };
  onFinal = (text: string) => {
    clearTimeout(this.finalTimer);
    const said = this.partial; this.partial = '';
    if (this.voice.playing) this.voice.duck(false);
    if (this.deaf) return;
    if (!text || this.noise(text) || (!said && this.saying && isEcho(text, this.saying)) || this.fromVideo(text)) { if (this.state.mode === 'listen') this.set({ mode: 'quiet', heard: '' }); return; }
    // The recogniser may send the end of what was already dealt with.
    if (!said && text === this.lastFinal && this.now() - this.finalAt < 4) return;
    this.lastFinal = text; this.finalAt = this.now();
    this.interrupt(); this.hear(text, false);
  };
  /** "Umm" is nothing, but in a quiz a single letter is an answer. */
  private noise(text: string) { const p = this.state.practice; return isFiller(text) && !(p?.kind === 'quiz' && p.at === 'ask' && /^\W*[a-c]\W*$/i.test(text)); }
  private lastFinal = ''; private finalAt = -1e9;
  /** The microphone may hear the video as well. What is being said in it right now is not the learner. */
  private fromVideo(text: string) { const { playing } = this.state; return playing && (isEcho(text, this.inVideo()) || soundsLike(text, this.inVideo())); }
  private inVideo() { const { time, lesson } = this.state; return (lesson?.sources[0]?.moments ?? []).filter((m) => m.start < time + 6 && m.end > time - 25).map((m) => m.text).join(' '); }
  private get deaf() { return this.state.text || this.state.muted || this.closed; }
  private shown(t: string) { return this.state.lesson?.lang === 'hinglish' || !this.state.lesson ? roman(t) : t; }
  /** They want to say something: she stops, and so does the video. */
  private interrupt() {
    if (this.state.playing) { this.resume = true; this.player?.pause(); }
    // Questions that are being written are not thrown away because somebody coughed.
    const writing = this.state.practice?.at === 'loading';
    if (this.draining || (this.asking && !writing)) { if (!writing) { this.asking?.abort(); this.asking = null; } this.hush(); this.set({ mode: 'quiet' }); }
  }
  type(text: string) { const t = text.trim(); if (!t) return; this.interrupt(); this.lastWord = this.now(); this.hear(t, true); }

  private hear(text: string, typed: boolean) {
    this.set({ heard: this.shown(text), mode: 'quiet', error: '', saved: '' });
    const p = this.state.practice;
    if (p && this.answering(p, text)) return;
    const s = simple(text, this.video), offer = this.state.offer;
    if (s) return this.act(s);
    if (offer === 'level') {
      // The microphone may bring her own question late. A real answer is made of the same words, but shorter.
      const asked = this.say_.level?.caption ?? '';
      if (!typed && isEcho(text, asked) && text.split(/\s+/).length * 2 > asked.split(/\s+/).length) return this.set({ mode: 'quiet', heard: '', caption: asked });
      return void this.tellLevel(text, typed);
    }
    if (offer) {
      const yes = isNod(text) || isUnderstood(text), no = isNo(text);
      if (yes && offer !== 'clear' && offer !== 'last') return this.accept(offer, text);
      if (yes) { this.set({ offer: null, answer: null, line: null, caption: '' }); if (offer === 'last') this.words('good'); else this.quietly(); return; }
      if (no && offer !== 'clear') { if (offer === 'last') return void this.ask(PROMPTS.last, typed, text); this.set({ offer: null }); return this.quietly(); }
    } else if (!this.state.answer && isNod(text)) return this.quietly();
    void this.ask(text, typed);
  }
  /** Nothing to say. The video goes on if it was stopped for this. */
  private quietly() { this.set({ mode: 'quiet', heard: '', caption: '' }); this.rested(); }
  private accept(offer: Offer, said: string) {
    this.set({ offer: null });
    if (offer === 'stuck' || offer === 'fast') this.api.did(this.id, 'yes');
    if (offer === 'camera') { this.onCamera(); return this.quietly(); }
    if (offer === 'fast') return this.start('quiz', 'page');
    void this.ask(offer === 'stuck' ? PROMPTS.stuck : PROMPTS.line, false, said);
  }

  act(s: Simple) {
    const n = this.state.pages.length, to = (page: number) => { if (page >= 1 && page <= n) { this.set({ go: { page, n: this.state.go.n + 1 }, page, answer: null, line: null, practice: null }); this.turned(page); } this.quietly(); };
    this.set({ offer: null });
    if (s.act === 'next') return to(this.state.page + 1);
    if (s.act === 'back') return to(this.state.page - 1);
    if (s.act === 'page') return to(s.n ?? 0);
    if (s.act === 'quiz' || s.act === 'cards') return this.start(s.act, s.scope);
    if (s.act === 'teach') return this.onTeach();
    if (s.act === 'end') return this.onEnd();
    if (s.act === 'screen') return void this.look();
    if (s.act === 'clear') return this.clear();
    if (s.act === 'translate') return void this.translate();
    this.set({ answer: null, caption: '', heard: '' });
    if (s.act === 'pause') { this.resume = false; this.player?.pause(); }
    if (s.act === 'rewind') { this.seek(this.state.time - (s.n || 10)); this.player?.play(); }
    if (s.act === 'play') this.player?.play();
    this.resume = false;
  }
  /** One of the lines that are always there, for whoever goes on from here. */
  /** They asked for another language: what she says of her own accord follows too. */
  private speaks(lang: Lang) {
    const l = this.state.lesson;
    if (!l || l.lang === lang) return;
    this.set({ lesson: { ...l, lang } });
    void this.api.sayings(l.id).then((s) => { if (!this.closed && this.state.lesson?.lang === lang) this.say_ = s; }, (e: Error) => console.warn('sayings:', e.message));
  }
  sayOf(k: Say): Line | undefined { return this.say_[k]; }
  clear() { this.interrupt(); this.hush(); this.set({ help: null, practice: null, answer: null, line: null, offer: null, mode: 'quiet', heard: '', caption: '' }); this.rested(); }

  // ---------- The line they chose ----------

  choose(line: Chosen | null) {
    this.lastWord = this.now();
    if (!line) { const was = this.state.offer === 'line'; if (was) this.hush(); this.set({ line: null, ...(was ? { offer: null, caption: '', mode: 'quiet' as const } : {}) }); return; }
    this.interrupt();
    this.set({ line, answer: null, heard: '', caption: '' });
    // When reading along she asks aloud. In writing the suggestions under the box do that.
    if (!this.state.text) this.words('line', 'line'); else this.set({ offer: 'line' });
  }
  suggest(what: 'explain' | 'example' | 'translate', label: string) { this.interrupt(); this.set({ offer: null }); if (what === 'translate') void this.translate(label); else void this.ask(what === 'explain' ? PROMPTS.line : PROMPTS.example, true, label); }
  /** Whether the line is in letters that they don't read their lessons in. */
  get foreign() { const t = this.state.line?.text ?? '', l = this.state.lesson?.lang; if (!t || !l || this.state.line?.shot) return false; const latin = (t.match(/[a-z]/gi)?.length ?? 0) > (t.match(/\p{L}/gu)?.length ?? 1) / 2; return l === 'en' ? !latin : latin; }
  async translate(label = '') {
    const line = this.state.line;
    if (!line) return;
    this.hush(); this.asking?.abort();
    const mine = this.asking = new AbortController();
    this.set({ mode: 'think', offer: null, answer: { ask: label, lines: [], now: -1, over: false } });
    await this.isReady;
    try {
      const l = await this.api.translate(this.id, line.text);
      if (this.asking !== mine) return;
      this.api.did(this.id, 'translate');
      this.asking = null; this.answerLine(l); this.remember(label || 'Translate this line.', [l]);
      if (this.state.text) this.finish();
    } catch { if (this.asking === mine) { this.asking = null; this.failed(); } }
  }

  // ---------- Asking ----------

  /** What takes a picture of the video. `live` when the browser has been allowed to. */
  lens: { live: boolean; shot(): Promise<string> } | null = null;
  private reading: Promise<unknown> = Promise.resolve();
  /** They point at what the video shows right now. It is read once, and from then on it is like any other thing they chose. */
  async look(then?: { text: string; typed: boolean }): Promise<void> {
    const lens = this.lens;
    if (!lens) return;
    // A picture is best taken while the video runs, before YouTube lays its own signs over it. The first time the browser asks, and that takes a while.
    if (!lens.live) this.interrupt();
    let jpeg: string;
    try { jpeg = await lens.shot(); } catch (e) {
      if (this.closed) return;
      console.warn('frame:', (e as Error).message);
      if (then || (e as Error).name !== 'NotAllowedError') return this.words('screen');
      return this.quietly();
    }
    if (this.closed) return;
    this.interrupt();
    const line: Chosen = { page: 0, time: this.state.time, from: -1, to: -1, boxes: [], text: '', shot: `data:image/jpeg;base64,${jpeg}` }, mine = () => this.state.line?.shot === line.shot;
    this.reading = this.isReady.then(() => this.api.frame(this.id!, jpeg)).then((text) => { if (mine()) this.set({ line: { ...this.state.line!, text } }); }, (e) => { console.warn('frame:', (e as Error).message); if (mine()) this.set({ line: null, offer: null }); });
    if (this.state.practice) this.set({ practice: null });
    if (!then) return this.choose(line);
    this.set({ line, answer: null });
    return this.ask(then.text, then.typed);
  }

  private spot(): Spot {
    const { page, pages, line, time, read } = this.state, at = pages[(line?.page || page) - 1];
    if (this.video) return { source: 's1', time: line?.time ?? time, ...(line?.until ? { until: line.until } : {}), ...(line ? { line: line.text } : {}), ...(line?.shot ? { seen: true } : {}), ...(this.lens ? { sees: true } : {}), read: [time, ...read] };
    return { source: at?.source ?? 's1', page: at?.page ?? 1, ...(line ? { line: line.text } : {}), text: this.textOf(line?.page || page).slice(0, 4500), read: read.filter((n) => pages[n - 1]?.source === (at?.source ?? 's1')).map((n) => pages[n - 1].page) };
  }
  async ask(text: string, typed: boolean, shown = text): Promise<void> {
    this.hush(); this.asking?.abort();
    const mine = this.asking = new AbortController(), here = () => this.asking === mine && !this.closed;
    const p = this.state.practice;
    let waits = false;
    this.set({ mode: 'think', heard: this.shown(shown), caption: '', offer: null, error: '', answer: { ask: this.shown(shown), lines: [], now: -1, over: false } });
    if (this.state.line && this.state.line.page) this.last = this.state.line;
    await this.isReady;
    if (this.state.line?.shot && !this.state.line.text) { await this.reading; if (here() && !this.state.line) { this.asking = null; return this.failed(); } }
    if (!here()) return;
    if (!this.id) { this.asking = null; return this.failed(); }
    const spot = this.spot(), said: Line[] = []; let acted: Simple | null = null, asks = false;
    // After a question in the quiz, "this" is the sentence it was about.
    if (p && p.items[p.i] && !spot.line) spot.line = p.items[p.i].cite.quote;
    try {
      await this.api.ask(this.id, text, spot, this.history.slice(-4), typed || this.state.text, (x) => {
        if (!here()) return;
        if (x.part === 'line' && x.when === 'more') this.spare.push(x.line);
        else if (x.part === 'line' && x.when === 'show') { said.push(x.line); const line = x.line; if (this.state.answer?.shown === undefined) this.answered({ shown: 0 }); this.speak(line, () => this.add(line, true), false, true); }
        else if (x.part === 'line') { said.push(x.line); this.answerLine(x.line); }
        else if (x.part === 'wait') { waits = true; this.resume = false; this.set({ help: x.help.length ? x.help : null }); }
        else if (x.part === 'cite') this.source(x.cite);
        else if (x.part === 'slide') { this.answered({ slide: x.slide }); this.picture(x.slide); }
        else if (x.part === 'do') acted = { act: x.act, ...(x.n !== undefined ? { n: x.n } : {}), ...(x.scope ? { scope: x.scope } : {}) };
        else if (x.part === 'lang') this.speaks(x.lang);
        else if (x.part === 'saved') this.set({ saved: x.fact });
        else if (x.part === 'end') asks = !!x.asks;
        else if (x.part === 'error') throw new Error(x.message ?? '');
      }, AbortSignal.any([mine.signal, this.abort.signal]));
      if (!here()) return;
      this.asking = null;
      if (!waits && this.state.help) this.set({ help: null });
      if (acted) { this.set({ answer: null }); return (acted as Simple).act === 'screen' ? void this.look({ text, typed }) : this.act(acted); }
      if (!said.length) { this.set({ answer: null }); return this.quietly(); }
      this.remember(shown, said);
      if (asks) this.set({ offer: 'clear' });
      // What is said about the picture may still be waiting for it.
      if (!this.draining) this.finish(); else if (this.state.text) this.set({ mode: 'quiet' });
    } catch (e) {
      if (!here()) return;
      this.asking = null;
      if ((e as Error).message) console.warn('ask:', (e as Error).message);
      if (said.length) { if (!this.draining) this.finish(); } else this.failed((e as Error).message.startsWith('You have used') || (e as Error).message.startsWith('Today’s') || (e as Error).message.startsWith('The $') ? (e as Error).message : '');
    }
  }
  private finish() { this.set({ mode: 'quiet' }); this.rested(); }
  private failed(error = '') { this.set({ answer: null, mode: 'quiet', heard: '', error }); if (!error) { if (this.say_.failed) this.words('failed'); else this.set({ error: 'That didn’t work. Please try again.' }); } }
  private remember(heard: string, said: Line[]) { this.history = [...this.history, { heard, said: said.map((x) => x.caption).join(' ') }].slice(-6); }
  private answered(x: Partial<Answer>) { const a = this.state.answer; if (a) this.set({ answer: { ...a, ...x } }); }
  private answerLine(line: Line) {
    const a = this.state.answer; if (!a) return;
    const i = a.lines.length;
    this.answered({ lines: [...a.lines, line], ...(this.state.text ? { now: i } : {}) });
    this.speak(line, () => this.answered({ now: i }));
  }
  /** Where the answer stands lights up. If that is another page, the learner stays where they are. */
  private source(cite: Cite) { this.answered({ cite }); }
  /** Opens the page or the moment that something comes from. */
  show(cite: Cite) {
    if (this.video) { if (cite.start !== undefined) { this.set({ practice: null }); this.seek(cite.start); } return; }
    const page = this.pageOf(cite); if (page) { this.set({ go: { page, n: this.state.go.n + 1 }, page, practice: null }); this.turned(page); }
  }
  pageOf(c: Cite) { return this.state.pages.findIndex((p) => p.source === c.sourceId && p.page === c.page) + 1; }
  private picture(s: MadeSlide) {
    const art: { ok?: boolean } = this.art = {};
    // A 3D model is not drawn, so nothing has to wait for it.
    if (s.visual.type === 'model') { art.ok = true; return; }
    void this.api.draw(this.id, s.id, (svg, photo) => this.set(photo ? { photos: { ...this.state.photos, [s.id]: photo } } : { pictures: { ...this.state.pictures, [s.id]: svg } })).then(() => { art.ok = !!(this.state.pictures[s.id] || this.state.photos[s.id]); }, () => { art.ok = false; this.set({ pictures: { ...this.state.pictures, [s.id]: null } }); });
  }

  // ---------- Quiz and flashcards ----------

  /** With a line chosen it is about that line, otherwise about what they have read. */
  start(kind: Kind, scope?: Scope) {
    const wide: Scope = this.video || this.state.read.length > 1 ? 'read' : 'page', use = scope === 'line' && !this.state.line ? wide : scope ?? (this.state.line ? 'line' : wide);
    this.interrupt(); this.hush(); this.asking?.abort(); this.asking = null;
    if (this.state.playing) { this.resume = true; this.player?.pause(); }
    void this.load(kind, use);
  }
  private async load(kind: Kind, scope: Scope) {
    const p: Practice = { kind, scope, items: [], i: 0, at: 'loading', picks: [], right: [] }, mine = this.asking = new AbortController();
    this.set({ practice: p, answer: null, offer: null, caption: '', heard: '', mode: 'quiet', error: '' });
    await this.isReady;
    const here = () => this.asking === mine && this.state.practice === p;
    if (scope === 'line' && this.state.line?.shot && !this.state.line.text) { await this.reading; if (here() && !this.state.line) { this.asking = null; this.set({ practice: { ...p, at: 'empty' } }); return this.words('failed'); } }
    if (!here()) return;
    const n = scope === 'line' ? howMany(this.state.line?.text ?? '') : 5;
    // Cards they missed last time come first.
    const old = kind === 'cards' && scope !== 'line' ? this.missed.filter((x) => !x.options.length).slice(0, 2) : [];
    try {
      const fresh = await this.api.practice(this.id, { kind, scope, spot: this.spot(), n: n - old.length, had: this.had.slice(-30) }, AbortSignal.any([mine.signal, this.abort.signal]));
      if (!here()) return;
      this.asking = null;
      const items = [...old, ...fresh];
      if (!items.length) { this.set({ practice: { ...p, at: 'empty' } }); return this.words('none'); }
      this.api.did(this.id, kind);
      this.had = [...this.had, ...fresh.map((x) => x.ask.caption)];
      this.set({ practice: { ...p, items, at: 'ask', picks: items.map(() => null), right: items.map(() => undefined) } });
      this.question();
    } catch (e) { if (here()) { this.asking = null; this.set({ practice: { ...p, at: 'empty' } }); this.words('failed'); console.warn('practice:', (e as Error).message); } }
  }
  private question() { const p = this.state.practice!; this.hush(); this.set({ caption: '', heard: '', answer: null }); if (!this.state.text) this.speak(p.items[p.i].ask, undefined, true); if (p.items[p.i + 1] && !this.state.text) this.voice.prepare([p.items[p.i + 1].ask.say]); }
  private practise(x: Partial<Practice>) { if (this.state.practice) this.set({ practice: { ...this.state.practice, ...x } }); }
  pick(option: number) {
    const p = this.state.practice; if (!p || p.at !== 'ask' || p.kind !== 'quiz') return;
    this.interrupt(); this.hush();
    const item = p.items[p.i], right = option === item.answer;
    this.practise({ at: 'shown', picks: p.picks.map((x, i) => (i === p.i ? option : x)) });
    this.scored(right);
    this.told(right ? this.say_.right : this.say_.wrong, item.back);
  }
  /** The verdict in words, and then why. The why stands on the card, so it isn't written twice. */
  private told(verdict: Line | undefined, back: Line) { this.set({ caption: '', heard: '' }); if (verdict) this.speak(verdict); this.speak(back, undefined, true); }
  private scored(right: boolean) {
    const p = this.state.practice!, item = p.items[p.i];
    this.practise({ right: p.right.map((x, i) => (i === p.i ? right : x)), self: false });
    this.missed = this.missed.filter((x) => x.ask.caption !== item.ask.caption); if (!right) this.missed.push(item);
    this.api.practised(this.id, item, right); this.keep();
  }
  /** Turns the card. They say themselves whether they knew it. */
  flip() { const p = this.state.practice; if (!p || p.kind !== 'cards' || p.at !== 'ask') return; this.interrupt(); this.hush(); this.practise({ at: 'shown', self: true }); this.told(undefined, p.items[p.i].back); }
  knew(right: boolean) { const p = this.state.practice; if (!p || p.at !== 'shown') return; this.scored(right); this.next(); }
  next() {
    const p = this.state.practice; if (!p || p.at !== 'shown') return;
    this.hush();
    if (p.i + 1 < p.items.length) { this.practise({ i: p.i + 1, at: 'ask', self: false }); this.question(); }
    else { this.practise({ at: 'done' }); this.words(p.right.every((x) => x) ? 'good' : 'finish'); }
  }
  again() { const p = this.state.practice; if (p) this.start(p.kind, p.scope); }
  /** True when the words were an answer, so nobody else has to deal with them. */
  private answering(p: Practice, text: string): boolean {
    const s = simple(text, this.video);
    if (s?.act === 'clear' || s?.act === 'quiz' || s?.act === 'cards') { this.act(s); return true; }
    if (p.at === 'loading' || p.at === 'marking') { this.set({ heard: '' }); return true; }
    if (p.at === 'ask' && p.kind === 'quiz') { const o = spokenOption(text, p.items[p.i].options) ?? spokenOption(roman(text), p.items[p.i].options); if (o === null) this.words('again'); else this.pick(o); return true; }
    if (p.at === 'ask') { if (isKnown(text)) this.flip(); else void this.marked(p, text); return true; }
    if (p.at === 'shown' && isOn(text)) { if (p.self) this.knew(true); else this.next(); return true; }
    return false;
  }
  private async marked(p: Practice, text: string) {
    const item = p.items[p.i], mine = this.turn; this.practise({ at: 'marking' }); this.set({ mode: 'think' });
    let r: Marked;
    try { r = await this.api.mark(this.id, item, text); } catch { if (this.state.practice?.i === p.i && mine === this.turn) { this.practise({ at: 'shown', self: true }); this.set({ mode: 'quiet' }); } return; }
    const now = this.state.practice;
    if (!now || now.items !== p.items || now.i !== p.i || now.at !== 'marking') return;
    if (r.other) { this.practise({ at: 'ask' }); return void this.ask(text, this.state.text); }
    this.practise({ at: 'shown' }); this.scored(r.right); this.set({ mode: 'quiet' }); this.told(r.line, item.back);
  }

  // ---------- The page and the video ----------

  /** The page that is in view changed. */
  sees(page: number) { if (page === this.state.page) return; this.set({ page }); this.turned(page); }
  private turned(page: number) {
    const now = this.now();
    this.since = now;
    this.expire(true);
    if (!this.state.read.includes(page)) this.turns = [...this.turns, now].slice(-3);
    this.keep();
  }
  watches(time: number, length: number, playing: boolean) {
    // It had only just begun when they asked for the quiz, or it was still loading. Nothing plays behind the questions.
    if (playing && this.state.practice) { this.resume = true; this.player?.pause(); playing = false; }
    if (Math.abs(time - this.state.time) < 0.2 && length === this.state.length && playing === this.state.playing) return;
    if (playing && !this.state.playing) { this.resume = false; if (this.state.help) this.set({ help: null }); if (this.state.mode === 'speak' && !this.state.answer) this.hush(); this.set({ caption: '', offer: null, mode: 'quiet', answer: this.asking ? this.state.answer : null }); }
    const stopped = this.state.playing && !playing;
    this.set({ time, length, playing });
    // A reload right after stopping comes back to this second.
    if (stopped) this.keep();
  }

  seek(t: number) { const to = Math.max(0, this.state.length ? Math.min(t, this.state.length - 1) : t); this.set({ time: to }); if (this.player) this.player.seek(to); else if (this.video) this.wanted = to; this.keep(); }

  // ---------- Speaking up by herself ----------

  private tick() {
    this.expire();
    const s = this.state, now = this.now();
    if (!this.video && s.pages.length && !s.practice && now - this.since >= PATIENCE.read && !s.read.includes(s.page)) { this.set({ read: [...s.read, s.page] }); this.keep(); }
    if (this.video && s.playing && Math.floor(now) % 10 === 0) this.keep();
    if (!s.lesson || s.mode !== 'quiet' || s.practice || s.answer || s.offer || s.line || s.help || document_hidden() || this.draining) return;
    if (!s.playing && this.askLevel()) return;
    if (!s.camera && !this.hadCamera && now - this.began > PATIENCE.camera && !s.playing && this.askCamera()) { this.nudge('camera', 'camera'); return; }
    if (this.video || now - this.lastNudge < PATIENCE.gap) return;
    if (this.turns.length === 3 && now - this.turns[0] < PATIENCE.fast && now - this.turns[2] > 2) { this.turns = []; this.nudge('fast', 'fast'); return; }
    if (!this.nudged.has(s.page) && now - Math.max(this.since, this.lastWord) > PATIENCE.stuck) { this.nudged.add(s.page); this.nudge('stuck', 'stuck'); }
  }
  private offeredAt = 0;
  /** Whoever has had it on knows where it is. */
  private hadCamera = false;
  /** What she offered by herself is over when they turn the page or say nothing to it. A "yes" much later means something else. */
  private expire(turned = false) { const o = this.state.offer; if ((o === 'stuck' || o === 'fast' || o === 'camera' || o === 'level') && (turned || (this.state.mode === 'quiet' && this.now() - this.offeredAt > 40))) { if (turned) this.hush(); this.set({ offer: null, caption: '', ...(this.state.mode === 'speak' ? { mode: 'quiet' as const } : {}) }); } }
  private nudge(k: Say, offer: Offer | null = null) { this.lastNudge = this.now(); if (this.say_[k] && (k === 'stuck' || k === 'fast')) this.api.did(this.id, k); this.words(k, offer); }

  /** What the camera told her. False when this isn't the moment for it. */
  noticed(why: Why, look?: Look): boolean {
    const s = this.state;
    if (s.mode !== 'quiet' || s.practice || !s.lesson) return false;
    if (look?.help) { this.interrupt(); this.resume = false; this.set({ help: look.help }); }
    if (look?.line && (why === 'work' || why === 'object' || why === 'blur')) { if (look.do === 'nothing') return true; this.interrupt(); this.hush(); this.set({ offer: null }); if (look.help) this.resume = false; this.speak(look.line); return true; }
    if (why === 'hand') { this.interrupt(); this.resume = this.resume || s.playing; this.words('open'); return true; }
    if (why === 'thumb' || why === 'clicked') { if (s.answer || s.offer) { this.set({ answer: null, line: null }); this.words('good'); } return true; }
    if (why === 'gone') { this.away = true; if (s.playing) { this.resume = true; this.player?.pause(); } return true; }
    if (why === 'back') { this.away = false; this.words('back'); return true; }
    if (why === 'phone') { if (s.playing) return true; this.words('phone'); return true; }
    if (why === 'tired') { this.nudge('tired'); return true; }
    if ((why === 'puzzled' || why === 'stuck') && !s.playing && !s.answer && this.now() - this.lastNudge > 90) { this.nudge('stuck', 'stuck'); return true; }
    return true;
  }
  away = false;
  get quietFor() { return this.now() - this.lastWord; }

  // ---------- Switches ----------

  setText(text: boolean) { this.interrupt(); this.hush(); const a = this.state.answer; this.set({ text, mode: 'quiet', heard: '', ...(a ? { answer: { ...a, now: a.lines.length - 1, over: true } } : {}) }); }
  setMuted(muted: boolean) { this.set({ muted, ...(muted && this.state.mode === 'listen' ? { mode: 'quiet' as const, heard: '' } : {}) }); if (muted && this.partial) { const t = this.partial; this.partial = ''; clearTimeout(this.finalTimer); this.hear(t, false); } }
  setMic(mic: StudyState['mic']) { this.set({ mic }); }
  setCamera(camera: boolean) { const was = this.state.camera; if (camera) this.hadCamera = true; this.set({ camera, ...(this.state.offer === 'camera' ? { offer: null } : {}) }); if (camera && !was && this.state.mode === 'quiet' && !this.state.answer && !this.state.practice && !this.state.playing) this.words('seen'); }
  /** The menu is open over the page, or they went to another one. */
  hold() { this.interrupt(); this.hush(); this.set({ mode: 'quiet' }); }
}
const document_hidden = () => typeof document !== 'undefined' && document.hidden;
