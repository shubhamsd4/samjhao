/** What a 3D model's card says. One file in shared/play/models for each model; the skill add-3d-model tells how to write one. */
import type { Lang } from '../languages.ts';

export interface Part { id: string; /** In Hinglish. */ name: string; en: string; /** The model file's own names for it. */ nodes: string[] }
export interface Knob { id: string; label: string; min: number; max: number; value: number; unit: string; means: string; /** Only set when somebody asks: otherwise the model finds its own view. */ free?: boolean; /** Goes round: 270 is the same as -90. */ round?: boolean; /** Only whole numbers. */ whole?: boolean }
/** One movement of a model that has several. The parts it `uses` glow while it runs, and those that only `helps` glow less. */
export interface Clip { id: string; /** The file's own name for it. */ file: string; en: string; uses?: string[]; helps?: string[]; /** The side it is best seen from, in degrees, as in TURNS. */ turn?: number; tilt?: number; /** With `follow`: the part this movement is about, and how much is seen round it, in its own sizes. All of the model when left out. */ about?: string; wide?: number; /** With `lamp`: parts throw shadows on each other, as in an eclipse. */ shadows?: boolean }
/** One of several things in one file, of which only one is shown at a time: one molecule, one solid shape. */
export interface Kind { id: string; en: string; /** The file's own names for it. */ nodes: string[]; /** The card's parts that it has. */ parts: string[] }
export interface Body {
  id: string;
  /** Words that a lesson about it has in it, in every language. "life butterfly" needs both words, in any order, and wins over a card that has only "butterfly". */
  words: string[];
  /** Beginnings of such words, for languages that add endings to them. */
  stems: string[]; /** Topics that bring it up only when they are all that was typed: "The human body", but not "Lungs in the human body". */ alone?: string[];
  /** Beginnings of words that mean another thing is meant: a cell with "battery" or "phone" beside it is not the living one. */
  not?: string[];
  /** Parts that can only be seen when it is open or pulled apart. */
  inside: string[];
  /** The settings a part needs to be seen at all, when open at 100 is not right for it. They always win, but turn, tilt and zoom are only where the learner begins: an angle that is asked for wins over them. */
  best?: Record<string, Record<string, number>>;
  /** For each part that stands behind others: the parts that step aside while it is lit. */
  clears?: Record<string, string[]>;
  /** How much of the model is seen round a small lit part: 0.45, almost half of it, when left out. Less for a tall model with small parts. */
  near?: number;
  /** How orange a lit part turns: 1, clearly orange, when left out. About 0.25 for parts that are whole things with colours worth seeing, such as the stages of a life cycle: the rest still turns grey. One number for all, or one for each part that needs it. */
  glow?: number | Record<string, number>;
  /** For a model whose parts travel, such as planets: the camera goes along with the lit one, and small parts may be seen from very close. */
  follow?: boolean;
  /** The part that gives all the light, and the part it is aimed at: the other side of everything is dark. */
  lamp?: { from: string; to: string };
  /** For a part that is looked at from another one, as the Moon is from the Earth. */
  seenFrom?: Record<string, string>;
  name: string; ask: string; file: string; credit: string; source: string; licence: string;
  /** What we did to the file, because most licences ask us to say so: gave it colour and movement, or only made it fit. */
  changed?: 'moves' | 'fits';
  parts: Part[];
  /** What the parts are called in every other language, in the order of `parts`. */
  names: Record<Exclude<Lang, 'en' | 'hinglish'>, string[]>;
  knobs: Knob[]; facts: string; tries: string[];
  /** A model with a viewer of its own, because it does something no file can hold. All others share one. */
  viewer?: 'heart';
  /** Where it is looked at from when nobody asked for an angle, as x (right), y (up), z (to the learner). For a model that is flat or dull from the front, such as a butterfly. A part that needs another side gets a turn and tilt in `best`. */
  view?: [number, number, number];
  /** The way the cut looks, as x (right), y (up), z (to the learner). Straight at the learner when left out. */
  cut?: [number, number, number];
  /** For a file that brings its own cutaway: the pieces that go when it is opened, and those that only show then. It is not cut with a plane. */
  cutaway?: { goes: string[]; comes: string[] };
  /** Where parts go when it is pulled apart, as x (right), y (up), z (to the learner), in the file's own units. For a machine that comes apart in an order; a part left out goes straight out from the middle. */
  away?: Record<string, [number, number, number]>;
  /** The file's animation to play. All of them when left out. */
  clip?: string;
  /** Movements the teacher chooses from by voice. The card takes MOVE(clips) as a knob. Before one is chosen the model stands as its file has it. */
  clips?: Clip[];
  /** Things the teacher chooses from by voice, one at a time, each in the middle of the file. The card takes KIND(kinds) as a knob, and the first one is there from the start. */
  kinds?: Kind[];
}

/** Every model can be turned to an exact angle. */
export const TURNS: Knob[] = [
  { id: 'turn', label: 'Ghumao', min: -180, max: 180, value: 0, unit: '°', free: true, round: true, means: "the side it is looked at from, in degrees: 0 is the front, 90 the body's own left side, 180 the back, -90 its right side. Set it only for a wish about the side or the angle; otherwise the lit part is turned to the learner by itself" },
  { id: 'tilt', label: 'Jhukao', min: -80, max: 80, value: 0, unit: '°', free: true, means: 'how high it is looked at from, in degrees: 80 is from above, 0 level, -80 from below. Set it only for such a wish' },
];
/** What the shared viewer can do with any file. A card takes those that show something in its model. */
export const ZOOM: Knob = { id: 'zoom', label: 'Paas lao', min: 50, max: 400, value: 100, unit: '%', free: true, means: 'how close it is: 100 is the usual view of the lit part, 200 twice as close, 50 from further away. Set it only for such a wish' };
export const OPEN: Knob = { id: 'open', label: 'Andar dekho', min: 0, max: 100, value: 0, unit: '%', means: 'how far the front is cut away: 0 is whole, 100 is cut through the middle and shows the inside' };
export const APART: Knob = { id: 'apart', label: 'Alag karo', min: 0, max: 100, value: 0, unit: '%', means: 'how far the parts are pulled away from each other: 0 is put together, 100 shows every part by itself' };
/** Only for a file that has an animation. */
export const SPEED: Knob = { id: 'speed', label: 'Raftaar', min: 0, max: 200, value: 100, unit: '%', means: 'how fast it moves: 100 is as made, 20 is slow motion, 0 stands still' };
export const MOMENT: Knob = { id: 'moment', label: 'Yahan roko', min: 0, max: 100, value: 0, unit: '%', free: true, means: 'holds the movement still at one moment: 0 is its beginning, 50 its middle, 100 its end. Setting speed lets it run on' };
/** For a file with several movements: 0 is standing still, 1 the first one. */
export const MOVE = (clips: Clip[]): Knob => ({ id: 'move', label: 'Harkat', min: 0, max: clips.length, value: 0, unit: '', whole: true, means: `which movement it makes. 0: it stands still. ${clips.map((c, i) => `${i + 1}: ${c.en}${c.uses?.length ? `, which uses ${c.uses.join(', ')}` : ''}${c.helps?.length ? `, helped by ${c.helps.join(', ')}` : ''}`).join('. ')}.${clips.some((c) => c.uses?.length) ? ' While it moves and no part is lit, all the parts it uses glow by themselves and those that help glow a little: so to show what works in a movement, light no part' : ''}` });
/** For a file with several things: 1 is the first one. */
export const KIND = (kinds: Kind[]): Knob => ({ id: 'kind', label: 'Kaun sa', min: 1, max: kinds.length, value: 1, unit: '', whole: true, means: `which one is shown. Only one can be seen at a time, and each has only the parts named here. ${kinds.map((k, i) => `${i + 1}: ${k.en} (${k.parts.join(', ')})`).join('. ')}. Always set it before you speak of another one` });
