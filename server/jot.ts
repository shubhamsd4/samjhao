import fs from 'node:fs';
import path from 'node:path';
import { DATA } from './env.ts';

export const TURNS = path.join(DATA, 'turns.jsonl');
/** Keeps what was heard in a lesson and what the teacher did about it. */
export function jot(lesson: string, heard: string, did: string) { if (!process.env.VITEST) fs.appendFileSync(TURNS, JSON.stringify({ at: new Date().toISOString(), lesson, heard, did }) + '\n'); }
