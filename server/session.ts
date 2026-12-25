/** What the server keeps in mind while one learner is in one lesson. It is gone when the server stops; everything lasting is in memory.ts. */
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DATA } from './env.ts';
import type { AskAt, Outcome } from '../shared/student.ts';

export interface Question { topic: string; text: string; at: AskAt; /** Still waiting for what they say. */ open: boolean }
export interface Session {
  lesson: string; student: string;
  /** Questions about the learner in this lesson. */
  asked: Question[];
  went: Map<string, Outcome>;
  /** What the deep teacher wants kept in mind for the next idea. */
  note: string;
  /** Facts that were given to the teacher in the last few replies. */
  touched: number[];
  /** Background work that is running, so it is never done twice at once. */
  busy: Set<string>;
}
const all = new Map<string, Session>();
export function session(lesson: string, student: string): Session {
  const key = `${lesson}/${student}`;
  let s = all.get(key);
  if (!s) {
    all.set(key, (s = { lesson, student, asked: [], went: new Map(), note: '', touched: [], busy: new Set() }));
    if (all.size > 500) all.delete(all.keys().next().value!);
  }
  return s;
}

/** One line for each thing that was decided or done, joined by the id of the turn. It stays on this computer, and never holds what is remembered about someone. */
export interface Trace { turn: string; lesson?: string; who: 'fast' | 'deep' | 'tool' | 'code'; what: string; ok?: boolean; ms?: number; more?: string }
export const newTurn = () => randomUUID().slice(0, 8);
export const seen: Trace[] = [];
export function trace(t: Trace) {
  seen.push(t); if (seen.length > 400) seen.shift();
  if (process.env.SHOW_INTENT) console.log('trace', JSON.stringify(t));
  if (!process.env.VITEST) fs.appendFile(path.join(DATA, 'trace.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...t }) + '\n', () => {});
}
