import type { Mode } from './modes.ts';
import type { HelpFor } from './help.ts';
import type { Lang } from './languages.ts';
import type { TeacherId } from './teachers.ts';
import type { Pitch } from './level.ts';

export type Box = [number, number, number, number]; // x1,y1,x2,y2 as a share of the page, 0..1

export interface Block { id: string; tag: string; text: string; box: Box }
export interface Page { num: number; label: string; ratio: number; blocks: Block[] }
export interface Moment { id: string; start: number; end: number; text: string }

export interface Source {
  id: string;
  /** `voice` is a recording of a person explaining something. Its `name` is that person. */
  kind: 'pdf' | 'video' | 'voice';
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
  /** With `film` it is a painted world that moves: `svg` then holds the rows of the scene (shared/play/scene.ts), one on each line. */
  | { type: 'diagram'; brief: string; labels: string[]; svg?: string; failed?: boolean; film?: boolean }
  /** A real photo. `brief` is the drawing to make instead when no suitable photo is found. */
  | { type: 'photo'; search: string; shows: string; brief: string; labels: string[]; photo?: Photo }
  /** A 3D model from the library. While line n is spoken, the learner sees `shows[n]`: which part is lit, and how the model is set. */
  | { type: 'model'; body: string; shows: Shown[] };
export interface Shown { part: string; at: Record<string, number>; /** Parts taken away, so what is behind them can be seen. */ hide?: string[] }

/** A photo from an open collection, with everything its licence asks to be shown. */
export interface Photo { file: string; title: string; by: string; license: string; licenseUrl: string; page: string; alt: string; w: number; h: number }
/** A web page that an answer came from. */
export interface Site { name: string; title: string; url: string }

export interface Cite { sourceId: string; name: string; page?: number; label?: string; blocks: string[]; quote?: string; start?: number; end?: number }

interface SlideBase { id: string; title: string; lines: Line[] }
export interface PageSlide extends SlideBase { kind: 'page'; cite: Cite }
export interface VideoSlide extends SlideBase { kind: 'video'; cite: Cite; videoId: string; start: number; end: number; quote: string }
export interface MadeSlide extends SlideBase { kind: 'made'; visual: Visual; /** Where the idea comes from in the source. The picture itself is drawn. */ cite?: Cite; /** Pages on the web that the facts came from. */ sites?: Site[]; /** The learner guesses what happens before the line with this number shows it. */ guess?: { before: number; ask: Line } }
export type Slide = PageSlide | VideoSlide | MadeSlide;

export interface Quiz { ask: string; say: string; options: string[]; answer: number; right: Line; wrong: Line; /** The question as a picture. Its first part is the situation, its second part shows the answer. */ picture?: MadeSlide }

export interface Step {
  id: string;
  idea: string;
  /** Page or time in the source, for the list of ideas. */
  where: string;
  /** `planned` waits for the learner's last answer. `slide` means it can be taught, `full` that its quiz is ready too. `known` is left out because the learner already knows it. */
  state: 'planned' | 'writing' | 'slide' | 'full' | 'dropped' | 'known';
  /** What to teach, kept so the step can be written later. */
  about?: string;
  refs?: string[];
  /** Something simpler that was added because this learner was missing it. */
  basic?: boolean;
  /** What this learner was missing for the idea has been taught on the spot, so nothing simpler is added after it. */
  helped?: boolean;
  /** The learner's wishes this was written for, so it can be written again when they change. */
  wished?: string;
  /** The language its words were put into after it was written. */
  told?: Lang;
  /** Goes up each time the idea is written again, so an old picture is never shown for a new slide. */
  rev?: number;
  /** A short version for a learner who is doing well: no explaining back. */
  quick?: boolean;
  /** Planned as an idea where most people guess wrong, so the learner may guess first. */
  guess?: boolean;
  /** False when there is nothing in it to work out, such as part of a story: it is told, and the lesson moves on without a question. */
  check?: boolean;
  /** What the learner can use elsewhere, in English. */
  takeaway?: string;
  /** The slide is showing, but more of its lines are still being written. */
  more?: boolean;
  slide: Slide;
  /** Played before the slide, when the lesson comes from a video. */
  clip?: { videoId: string; start: number; end: number };
  quiz: Quiz;
  /** The same idea taught another way, used after a wrong answer. */
  again: MadeSlide;
  explain: { ask: Line; mustSay: string[] };
}

export interface Lesson {
  id: string;
  title: string;
  lang: Lang;
  /** The language it began in, once they asked for another one. */
  first?: Lang;
  teacher: TeacherId;
  kind: 'pdf' | 'video' | 'topic' | 'voice';
  /** They read or watch it by themselves, and the teacher helps when asked. It has no steps. */
  self?: true;
  /** Where they were when this began: the second of the video, or the page as the screen counts them. */
  from?: number;
  /** They asked for a quick recap of what came before that. */
  recap?: true;
  /** What the learner asked for. */
  topic?: string;
  /** The 3D model that goes with the ready lesson they chose. */
  model?: string;
  /** Who it is written for. It never leaves the server. */
  pitch?: Pitch;
  /** How the learner asked to be taught from now on, in plain English, newest last. */
  wishes?: string[];
  /** The way of learning they picked. Missing means the normal one. */
  mode?: Mode;
  sources: Source[];
  steps: Step[];
  keyterms: string[];
  /** Spoken before the first slide. Topic lessons say here that there is no source. */
  intro: Line[];
  note?: string;
  /** What was looked up on the web before the lesson was planned. */
  web?: { text: string; sites: Site[] };
  /** Something to try at home during this lesson. Null when it was looked for and nothing fits. */
  home?: Activity | null;
}

/** One small, safe thing to do with what is at home. `result` is what should happen: for the teacher, never shown. `step` is the id of the idea it belongs to. */
export interface Activity { step: string; title: string; need: string[]; todo: string[]; result: string; lines: Line[] }

type Asked = Pick<Lesson, 'wishes' | 'mode'> & Partial<Pick<Lesson, 'lang' | 'first'>>;
const wishesOf = (l: Asked) => [...(l.first && l.lang !== l.first ? [`in ${l.lang}`] : []), ...(l.mode && l.mode !== 'normal' ? [l.mode] : []), ...(l.wishes ?? [])].join('\n');
/** False when the learner has asked for another way of teaching since this idea was written. */
export const fits = (s: Step, l: Asked) => ['planned', 'dropped', 'known'].includes(s.state) || (s.wished ?? '') === wishesOf(l);
export { wishesOf };

/** Sent while a lesson is being made, so each part can be used as soon as it exists. */
export type Progress =
  /** What they asked for is something to learn, so a lesson is on its way. */
  | { type: 'in' }
  /** It isn't: a hello, nonsense, or something that is not taught. The teacher answers, and no lesson is made. */
  | { type: 'ask'; line: Line | null; help?: HelpFor[] }
  | { type: 'read'; lesson: Lesson }
  | { type: 'idea'; index: number; step: Step }
  /** What the tutor opens with, written for this topic. */
  | { type: 'intro'; lines: Line[] }
  | { type: 'title'; title: string; keyterms: string[] }
  | { type: 'step'; index: number; step: Step }
  | { type: 'plan'; steps: Step[] }
  /** What they said about themselves calls for another lesson: everything so far is let go, and the new one follows. */
  | { type: 'refit' }
  | { type: 'ready'; lesson: Lesson }
  | { type: 'error'; message: string };

/** Sent while an answer is being written. */
export type ReplyPart = /** Who to call, on screen before the teacher has finished speaking. */ { part: 'help'; help: HelpFor[] } | { part: 'cite'; cite: Cite } | { part: 'line'; line: Line } | { part: 'making' } | { part: 'web'; sites: Site[] } | { part: 'steer'; wishes: string[]; steps: Step[]; lang: Lang; title?: string } | { part: 'slide'; slide: MadeSlide } | { part: 'home'; activity: Activity } | { /** Something the lesson does in between, asked for together with other things. */ part: 'do'; act: 'slower' | 'faster' | 'page' | 'clip' } | { part: 'end'; reply: Reply };

/** What the learner's words mean, decided by the server when the browser can't tell on its own. */
export type Reply =
  | { do: 'command'; command: Command }
  | { do: 'answer'; heard: string; lines: Line[]; cite?: Cite; slides: MadeSlide[]; from: 'source' | 'made'; /** Where the lesson goes once this has been said. `to` is the idea or the option. */ then?: 'next' | 'quiz' | 'repeat' | 'goto' | 'pick'; to?: string; /** The backup agent dealt with it. */ agent?: boolean; /** Only a few words back to a remark, so the lesson goes on with nothing more said. */ chat?: boolean; /** The tutor asked something back, so it waits longer. */ asks?: boolean; /** The lesson stays paused, because they need time. */ stay?: boolean; /** What they said was vulgar, unsafe or about being in danger, so it is kept out of what the lesson is written from. */ guard?: true; /** Who they can call now. */ help?: HelpFor[] }
  | { do: 'pick'; option: number }
  /** What they said was their guess, though it sounded like a question. */
  | { do: 'guess' }
  /** It was meant for someone else, so nothing is said about it. */
  | { do: 'aside' }
  | { do: 'unclear' };

export type Command = 'stop' | 'go' | 'next' | 'back' | 'repeat' | 'slower' | 'faster' | 'page' | 'clip' | 'menu';

export interface Judged { verdict: 'yes' | 'partly' | 'no' | /** It wasn't meant for the teacher. */ 'aside'; score: number; line: Line; /** They said something else instead of explaining. */ other?: boolean }

/** What the learner has shown so far. The next slides are written from this. */
export interface Learner { answers: { idea: string; quiz?: 'right' | 'wrong'; picked?: string; explained?: string; verdict?: Exclude<Judged['verdict'], 'aside'>; skipped?: boolean; /** A simpler idea they lacked, which was taught on the spot. */ missing?: string }[]; said: string[]; /** What the camera suggested during an idea. Only a hint. */ seemed?: { idea: string; how: string; times: number }[] }

/** What comes back after the quick question that finds out why a learner is stuck. */
export type CheckPart = { part: 'line'; line: Line } | { part: 'slide'; slide: MadeSlide; more?: boolean } | { part: 'steps'; steps: Step[] } | { part: 'end'; missing?: string };

/** What the teacher decides after looking at the learner. */
export interface Look { sees: string; do: 'nothing' | 'say' | 'ask' | 'change' | 'wait' | 'go'; line?: Line; /** For "change": how the idea is told again. */ how?: string; with?: With; seems?: Seems; work?: Work; /** What they wrote says that they are in danger. Who they can call; the lesson waits. */ help?: HelpFor[] }
/** What the quick watcher makes of one picture. */
export interface Glance { doing: 'lesson' | 'writing' | 'phone' | 'elsewhere' | 'person' | 'away' | 'dark'; seems: Seems; shows: 'nothing' | 'page' | 'object'; readable: boolean; /** A hand is up. */ hand: boolean; /** So plainly that nobody needs to look again. */ surely?: boolean; /** The phone, the empty chair, the yawn or the thumb is so plain that the words kept for it can be said without a closer look. */ plain?: boolean; /** Thumbs up. */ good: boolean; /** Looks as if they are about to guess. Only asked during a quiz. */ unsure: boolean }
/** Why the teacher looks closer. */
export type Why = 'back' | 'gone' | 'phone' | 'elsewhere' | 'hand' | 'work' | 'object' | 'blur' | 'stuck' | 'puzzled' | 'bored' | 'tired' | 'clicked' | 'thumb' | 'dark';
/** What was read on the learner's page. `slip` names the kind of mistake, so that the same one is known again. */
export interface Work { text: string; state: 'right' | 'wrong' | 'partly' | 'unclear' | 'none'; slip?: string }
export interface GlanceAsk { frame: string; step: number; stage: string }
export type With = 'yes' | 'drifting' | 'no' | 'unsure';
export type Seems = 'fine' | 'puzzled' | 'bored' | 'tired' | 'pleased';
/** What the camera has shown in the last few minutes. It is kept only in the open lesson. */
export interface Past { seen: { ago: number; with: With; seems: Seems; here: boolean }[]; /** How often the teacher has just tried to win their attention back, and when. */ tries: number; sinceTry: number; /** The last thing they followed, and what was said while they were away. */ followed: string; missed: string[]; /** The idea on screen may still be told another way. */ mayChange: boolean }
export interface LookAsk { frames: string[]; step: number; stage: string; line: string; quietFor: number; sinceSpoke: number; sinceAsked: number; holding: boolean; recent: string[]; /** What they were asked to try at home, while they are doing it. */ doing?: string; past?: Past; why?: Why; /** What was read on their page last time. */ before?: string; /** Something else than the face says that they are stuck: a wrong answer, or a long silence after a question. */ struggling?: boolean; /** They asked for quiet, to work on something. */ paused?: boolean }

/** Who to call and what the teacher says, for someone in danger who would have to log in first. */
export interface Care { line: Line | null; help: HelpFor[] }
