/** What the server keeps in mind while one learner is in one lesson. It is gone when the server stops; everything lasting is in memory.ts. */
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DATA } from './env.ts';
import { did } from './smith.ts';
import type { AskAt, Outcome } from '../shared/student.ts';
import type { Learner } from '../shared/types.ts';

export interface Question { topic: string; text: string; at: AskAt; /** Still waiting for what they say. */ open: boolean; /** What this question is about, when it is about an earlier lesson. */ about?: string }
export interface Session {
  lesson: string; student: string;
  /** Questions about the learner in this lesson. */
  asked: Question[];
  went: Map<string, Outcome>;
  /** What they answered about each idea. Kept only here, until the note about the lesson is written. */
  answers: Map<string, Learner['answers'][0]>;
  /** Something was done since that note was last written. */
  news: boolean;
  /** How often they were vulgar in this lesson. The third time the teacher stops and waits. */
  rude?: number;
  /** What the deep teacher wants kept in mind for the next idea. */
  note: string;
  /** Facts that were given to the teacher in the last few replies. */
  touched: number[];
  /** The newest camera picture and what was read in it, only while a reply is being made. */
  frame?: string; sees?: string;
  /** Background work that is running, so it is never done twice at once. */
  busy: Set<string>;
}
const all = new Map<string, Session>();
export function session(lesson: string, student: string): Session {
  const key = `${lesson}/${student}`;
  let s = all.get(key);
  if (!s) {
    all.set(key, (s = { lesson, student, asked: [], went: new Map(), answers: new Map(), news: false, note: '', touched: [], busy: new Set() }));
    if (all.size > 500) all.delete(all.keys().next().value!);
  }
  return s;
}

/** Forgets the camera picture of one reply, and what was read in it. A newer reply's own picture stays until that one is done. */
export function dropPicture(s: Session, frame: unknown) { if (s.frame === undefined || s.frame === frame) { s.frame = undefined; s.sees = undefined; } }

/** Everything about this learner is deleted, so what is still in mind goes too. */
export function forgetSessions(student: string) { for (const [k, s] of all) if (s.student === student) all.delete(k); }

/** One line for each thing that was decided or done, joined by the id of the turn. It never holds what is remembered about someone. It is kept on this computer, and sent to LangSmith when that is on (smith.ts). */
export interface Trace { turn: string; lesson?: string; who: 'fast' | 'deep' | 'tool' | 'code'; what: string; ok?: boolean; ms?: number; more?: string }
export const newTurn = () => randomUUID().slice(0, 8);
export const seen: Trace[] = [];
export function trace(t: Trace) {
  did(t);
  seen.push(t); if (seen.length > 400) seen.shift();
  if (process.env.SHOW_INTENT) console.log('trace', JSON.stringify(t));
  if (!process.env.VITEST) fs.appendFile(path.join(DATA, 'trace.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...t }) + '\n', () => {});
}
