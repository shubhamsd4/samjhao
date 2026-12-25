import type { Lang } from '../../shared/languages.ts';
import type { TeacherId } from '../../shared/teachers.ts';
import type { Lesson } from '../../shared/types.ts';
import type { Outcome } from './tutor.ts';

/** A lesson the learner has opened. The list lives in this browser: there are no accounts, so the server never lists lessons. */
export interface Shelved {
  id: string; title: string; kind: Lesson['kind']; lang: Lang; teacher: TeacherId;
  /** When it was added, for the order. */
  at: number;
  /** When it was last opened. */
  seen?: number;
  /** The idea they stopped at, counted as the learner sees it. */
  n: number; of: number; done: boolean;
  /** How each idea went, by its id. */
  marks: Record<string, Outcome>;
  /** The learner's own name for it. */
  name?: string;
}

const KEY = 'samjhao:lessons', PLACE = 'samjhao:place:';
const listeners = new Set<() => void>();
let raw: string | null = null, list: Shelved[] = [];

export function lessons(): Shelved[] {
  const now = localStorage.getItem(KEY);
  if (now === raw) return list;
  raw = now;
  try { const x = JSON.parse(now ?? '[]'); list = Array.isArray(x) ? x.filter((e) => e && typeof e.id === 'string') : []; } catch { list = []; }
  return list;
}
function write(next: Shelved[]) {
  // A full or blocked store must never stop a lesson.
  try { localStorage.setItem(KEY, JSON.stringify(next.sort((a, b) => (b.seen ?? b.at) - (a.seen ?? a.at)))); } catch (e) { console.error(e); }
  listeners.forEach((f) => f());
}
/** Changes made in another tab count too. */
export const watch = (f: () => void) => {
  const other = (e: StorageEvent) => { if (e.key === KEY || e.key === null) f(); };
  listeners.add(f); addEventListener('storage', other);
  return () => { listeners.delete(f); removeEventListener('storage', other); };
};

export const placeOf = (id: string) => Number(localStorage.getItem(PLACE + id)) || 0;
const shown = (l: Lesson) => l.steps.filter((s) => s && s.state !== 'dropped');
export const counted = (l: Lesson, step: number) => ({ n: Math.max(1, shown({ ...l, steps: l.steps.slice(0, step + 1) }).length), of: shown(l).length });

export function add(l: Lesson, at = Date.now()) {
  if (lessons().some((x) => x.id === l.id)) return;
  write([...lessons(), { id: l.id, title: l.title, kind: l.kind, lang: l.lang, teacher: l.teacher, at, ...counted(l, placeOf(l.id)), done: false, marks: {} }]);
}
/** Keeps an entry up to date. A lesson the learner removed from the list isn't put back. */
export function keep(l: Lesson, step: number, outcomes: Record<number, Outcome>, done: boolean) {
  const old = lessons().find((x) => x.id === l.id);
  try { if (done) localStorage.removeItem(PLACE + l.id); else if (step >= 0 && old) localStorage.setItem(PLACE + l.id, String(step)); } catch (e) { console.error(e); }
  if (!old) return;
  const marks = Object.fromEntries(Object.entries(outcomes).flatMap(([i, o]) => (l.steps[+i] ? [[l.steps[+i].id, o]] : [])));
  const next: Shelved = { ...old, title: l.title, lang: l.lang, teacher: l.teacher, ...(step >= 0 ? counted(l, step) : {}), done, marks };
  if (JSON.stringify(next) !== JSON.stringify(old)) write(lessons().map((x) => (x.id === l.id ? next : x)));
}
/** Opening a lesson brings it to the top. */
export function touch(id: string, seen = Date.now()) { write(lessons().map((x) => (x.id === id ? { ...x, seen } : x))); }
export function rename(id: string, name: string) { write(lessons().map((x) => (x.id === id ? { ...x, name: name.trim().slice(0, 80) || undefined } : x))); }
export function remove(id: string) { localStorage.removeItem(PLACE + id); write(lessons().filter((x) => x.id !== id)); }
/** Lessons that were begun before there was a list. */
export const unlisted = () => Object.keys(localStorage).filter((k) => k.startsWith(PLACE)).map((k) => k.slice(PLACE.length)).filter((id) => !lessons().some((x) => x.id === id));
