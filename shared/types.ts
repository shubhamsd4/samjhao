import type { Lang } from './languages.ts';

export type Box = [number, number, number, number]; // x1,y1,x2,y2 as a share of the page, 0..1

export interface Block { id: string; tag: string; text: string; box: Box }
export interface Page { num: number; label: string; ratio: number; blocks: Block[] }
export interface Moment { id: string; start: number; end: number; text: string }

export interface Source {
  id: string;
  kind: 'pdf' | 'video';
  name: string;
  pages: Page[];
  moments: Moment[];
  videoId?: string;
  /** Pages in the file, when only the first part of a long file was read. */
  totalPages?: number;
}

/** One spoken sentence. `say` goes to the voice, `caption` to the screen, `focus` lights up part of the slide. */
export interface Line { say: string; caption: string; focus: string[] }

export type Visual =
  | { type: 'points'; items: string[] }
  | { type: 'compare'; unit: string; items: { label: string; value: number; display: string }[] }
  | { type: 'steps'; items: string[] }
  | { type: 'chart'; xLabel: string; yLabel: string; x: number[]; series: { name: string; values: number[] }[] }
  | { type: 'formula'; formula: string; parts: string[] }
  | { type: 'diagram'; brief: string; labels: string[]; svg?: string; failed?: boolean };

export interface Cite { sourceId: string; name: string; page?: number; label?: string; blocks: string[]; quote?: string; start?: number; end?: number }

interface SlideBase { id: string; title: string; lines: Line[] }
export interface PageSlide extends SlideBase { kind: 'page'; cite: Cite }
export interface VideoSlide extends SlideBase { kind: 'video'; cite: Cite; videoId: string; start: number; end: number; quote: string }
export interface MadeSlide extends SlideBase { kind: 'made'; visual: Visual }
export type Slide = PageSlide | VideoSlide | MadeSlide;

export interface Quiz { ask: string; say: string; options: string[]; answer: number; right: Line; wrong: Line }

export interface Step {
  id: string;
  idea: string;
  /** Page or time in the source, for the list of ideas. */
  where: string;
  /** Steps are written side by side. `slide` means it can be taught, `full` that its quiz is ready too. */
  state: 'writing' | 'slide' | 'full' | 'dropped';
  /** The slide is showing, but more of its lines are still being written. */
  more?: boolean;
  slide: Slide;
  quiz: Quiz;
  /** The same idea taught another way, used after a wrong answer. */
  again: MadeSlide;
  explain: { ask: Line; mustSay: string[] };
}

export interface Lesson {
  id: string;
  title: string;
  lang: Lang;
  kind: 'pdf' | 'video' | 'topic';
  sources: Source[];
  steps: Step[];
  keyterms: string[];
  /** Spoken before the first slide. Topic lessons say here that there is no source. */
  intro: Line[];
  note?: string;
}

/** Sent while a lesson is being made, so each part can be used as soon as it exists. */
export type Progress =
  | { type: 'read'; lesson: Lesson }
  | { type: 'idea'; index: number; step: Step }
  | { type: 'title'; title: string; keyterms: string[] }
  | { type: 'step'; index: number; step: Step }
  | { type: 'ready'; lesson: Lesson }
  | { type: 'error'; message: string };

/** Sent while an answer is being written. */
export type ReplyPart = { part: 'cite'; cite: Cite } | { part: 'line'; line: Line } | { part: 'making' } | { part: 'slide'; slide: MadeSlide } | { part: 'end'; reply: Reply };

/** What the learner's words mean, decided by the server when the browser can't tell on its own. */
export type Reply =
  | { do: 'command'; command: Command }
  | { do: 'answer'; heard: string; lines: Line[]; cite?: Cite; slides: MadeSlide[]; from: 'source' | 'made' }
  | { do: 'pick'; option: number }
  | { do: 'unclear' };

export type Command = 'stop' | 'go' | 'next' | 'back' | 'repeat' | 'slower' | 'faster' | 'page' | 'clip';

export interface Judged { verdict: 'yes' | 'partly' | 'no'; score: number; line: Line }
