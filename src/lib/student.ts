import type { FactType } from '../../shared/student.ts';

const KEY = 'samjhao:student';
let mine = '';
/** This browser's own id. Whoever has it can see what the teacher knows, so it goes nowhere but to our own server. */
export function student(): string {
  if (mine) return mine;
  try { mine = localStorage.getItem(KEY) ?? ''; } catch { /* Blocked: the id lasts until the page is closed. */ }
  if (!/^[\w-]{16,64}$/.test(mine)) { mine = crypto.randomUUID(); try { localStorage.setItem(KEY, mine); } catch { /* as above */ } }
  return mine;
}
/** The next learner in this browser is someone else. */
export function fresh() { mine = ''; try { localStorage.removeItem(KEY); } catch { /* as above */ } }
export interface Known { id: number; type: FactType; fact: string; at: number; about: number | null; /** The learner wrote it themselves. */ edited?: boolean; /** Nobody said it: the lessons showed it. */ noticed?: boolean }
