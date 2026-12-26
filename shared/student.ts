export const FACT_TYPES = ['goal', 'interest', 'learning', 'plan', 'life'] as const;
export type FactType = (typeof FACT_TYPES)[number];
/** One thing the teacher knows about a learner. `quote` is what they said. `about` is the day a plan is for. */
export interface Fact { id: number; type: FactType; fact: string; quote: string; at: number; about: number | null; used: number; /** Set when nobody said it, but the lessons showed it. */ source?: string; /** The teacher who heard it. Empty when nobody did. */ teacher?: string }
/** What is kept of one lesson. `mixed` and `helped` may be empty. `used` is when the learner was last asked about it. */
export interface Note { lesson: string; title: string; covered: string; mixed: string; helped: string; at: number; used: number }
export const OUTCOMES = ['first', 'second', 'missed', 'skipped', 'known'] as const;
export type Outcome = (typeof OUTCOMES)[number];
/** What the lesson itself showed about how someone learns. `ok`: whether it helped, or null when how the idea went decides that. `n` is seconds for "time" and minutes for "fade". */
export const WAYS = ['again', 'call', 'time', 'paper', 'unsure', 'fade', 'slip'] as const;
export type Way = (typeof WAYS)[number];
export interface Tried { way: Way; ok?: boolean; n?: number; detail?: string }
/** The times in a lesson when the teacher may ask something about the learner. */
export const ASK_AT = ['start', 'right', 'confused', 'end'] as const;
export type AskAt = (typeof ASK_AT)[number];
/** The longest fact, in letters. */
export const MOST_WORDS = 200;
export const STUDENT_ID = /^[\w-]{16,64}$/;
