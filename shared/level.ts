/** How much someone knows about a subject. */
export const LEVELS = ['new', 'some', 'strong'] as const;
export type Level = (typeof LEVELS)[number];
export const AGES = ['child', 'teen', 'adult'] as const;
export type Age = (typeof AGES)[number];
/** Who one lesson is written for. Mostly a reading of what they asked, so it stays on the server and is never kept as something known about them. */
export interface Pitch { subject: string; level: Level; age: Age; /** What they want to be able to do with it, in plain English. */ aim: string; /** What they asked already shows how much they know. */ sure: boolean }
/** What is known about someone in one subject. `level` is empty until they said it or their lessons showed it. */
export interface Skill { id: number; subject: string; level: Level | ''; /** They said how much they know, or chose it themselves. */ said: boolean; knows: string[]; gaps: string[]; at: number }
