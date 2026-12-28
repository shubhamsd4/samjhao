import type { Age, Level } from './level.ts';
import type { TeacherId } from './teachers.ts';
import type { Outcome } from './student.ts';

/** How a lesson ended. */
export const ENDS = { none: 'Never got going', quiet: 'Teacher asked, no reply', cut: 'Got no full reply', talk: 'Left mid-conversation', part: 'Stopped partway', end: 'Reached the end' } as const;
export type End = keyof typeof ENDS;
/** `asked`: it was taught, and no answer came. `later`: they never got to it. */
export type How = Outcome | 'asked' | 'later';
export interface Taken {
  id: string; /** Whose it was, as a fingerprint. */ who: string;
  at: number; last: number; minutes: number;
  title: string; /** What they typed. */ typed?: string; kind: 'pdf' | 'video' | 'topic' | 'voice'; /** They read or watched by themselves. */ self?: true;
  lang: string; teacher: TeacherId; level?: Level; age?: Age;
  spoke: number; end: End; ideas: { text: string; how: How }[];
  /** Pages, or minutes of the video, when they read or watched by themselves. */ n?: number; of?: number;
}
export interface Person {
  id: string; /** From Google. Null for a guest. */ name: string | null; email: string; /** When they first logged in. */ signed: number | null;
  /** False when a lesson can't be matched to anyone, so nobody can tell whether they came back. */ known: boolean;
  /** US dollars. Null when it was not kept. */ usd: number | null;
}
export interface Dash { now: number; people: Person[]; lessons: Taken[]; spent: number; limit: number; /** How long the teacher typically takes to write a reply, in ms. */ reply: number | null }
/** One thing in a conversation. `note` is what happened instead of words. */
export interface Said { at: number; who: 'them' | 'teacher' | 'note'; text: string }
