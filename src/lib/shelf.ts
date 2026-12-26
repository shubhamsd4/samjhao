import type { Lang } from '../../shared/languages.ts';
import type { TeacherId } from '../../shared/teachers.ts';
import type { Row } from '../../shared/account.ts';
import type { Lesson } from '../../shared/types.ts';
import type { Outcome } from './tutor.ts';

/** A lesson the learner has opened. The list lives in this browser. For someone who is logged in, account.ts keeps it the same on all their devices. */
export interface Shelved {
  id: string; title: string; kind: Lesson['kind']; lang: Lang; teacher: TeacherId;
  /** When it was added, for the order. */
  at: number;
  /** When it was last opened. */
  seen?: number;
  /** When anything about it last changed. The newest change counts when two devices differ. */
  changed?: number;
  /** The idea they stopped at, counted as the learner sees it. */
  n: number; of: number; done: boolean;
  /** How each idea went, by its id. */
  marks: Record<string, Outcome>;
  /** They read or watch it by themselves. Then `n` and `of` are pages, or minutes. */
  self?: true;
  /** The learner's own name for it. */
  name?: string;
}

const KEY = 'samjhao:lessons', PLACE = 'samjhao:place:', GONE = 'samjhao:gone';
const listeners = new Set<() => void>();
let raw: string | null = null, list: Shelved[] = [];

export function lessons(): Shelved[] {
  const now = localStorage.getItem(KEY);
  if (now === raw) return list;
  raw = now;
  try { const x = JSON.parse(now ?? '[]'); list = Array.isArray(x) ? x.filter((e) => e && typeof e.id === 'string') : []; } catch { list = []; }
  return list;
}
let tell = () => {};
/** Called after each change the learner makes here. */
export const onChange = (f: () => void) => { tell = f; };
function write(all: Shelved[], here = true) {
  const old = new Map(lessons().map((x) => [x.id, JSON.stringify(x)])), next = here ? all.map((x) => (old.get(x.id) === JSON.stringify(x) ? x : { ...x, changed: Date.now() })) : all;
  // A full or blocked store must never stop a lesson.
  try { localStorage.setItem(KEY, JSON.stringify(next.sort((a, b) => (b.seen ?? b.at) - (a.seen ?? a.at)))); } catch (e) { console.error(e); }
  listeners.forEach((f) => f());
  if (here) tell();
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
  write([...lessons(), { id: l.id, title: l.title, kind: l.kind, lang: l.lang, teacher: l.teacher, at, ...counted(l, placeOf(l.id)), done: false, marks: {}, ...(l.self ? { self: true as const } : {}) }]);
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
/** How far they have read or watched by themselves. */
export function reached(id: string, n: number, of: number) {
  const old = lessons().find((x) => x.id === id), at = Math.max(1, Math.min(n, of));
  if (old && of > 0 && (old.n !== at || old.of !== of)) write(lessons().map((x) => (x.id === id ? { ...x, n: at, of } : x)));
}
/** Opening a lesson brings it to the top. */
export function touch(id: string, seen = Date.now()) { write(lessons().map((x) => (x.id === id ? { ...x, seen } : x))); }
export function rename(id: string, name: string) { write(lessons().map((x) => (x.id === id ? { ...x, name: name.trim().slice(0, 80) || undefined } : x))); }
export function remove(id: string) { localStorage.removeItem(PLACE + id); wipe({ ...gone(), [id]: Date.now() }); write(lessons().filter((x) => x.id !== id)); }
/** Lessons that were taken off the list, and when, so that another device doesn't bring them back. */
const gone = (): Record<string, number> => { try { const x = JSON.parse(localStorage.getItem(GONE) ?? '{}'); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
const wipe = (x: Record<string, number>) => { try { localStorage.setItem(GONE, JSON.stringify(Object.fromEntries(Object.entries(x).sort((a, b) => b[1] - a[1]).slice(0, 200)))); } catch (e) { console.error(e); } };
const changedAt = (x: Shelved) => x.changed ?? x.seen ?? x.at;

/** The whole list, ready to travel. */
export function rows(): Row[] {
  const here = lessons(), ids = new Set(here.map((x) => x.id));
  return [...here.map((x) => ({ id: x.id, changed: changedAt(x), entry: { ...x, place: placeOf(x.id) } })), ...Object.entries(gone()).filter(([id]) => !ids.has(id)).map(([id, changed]) => ({ id, changed, entry: null }))];
}
/** Puts what the account has into this browser. Anything changed here since then stays. */
export function take(got: Row[]) {
  const list = new Map(lessons().map((x) => [x.id, x])), off = gone();
  for (const r of got) {
    const mine = list.get(r.id);
    if ((mine ? changedAt(mine) : off[r.id] ?? -1) > r.changed) continue;
    const { place, ...x } = (r.entry ?? {}) as unknown as Shelved & { place?: number };
    try { if (r.entry && Number(place) > 0) localStorage.setItem(PLACE + r.id, String(place)); else localStorage.removeItem(PLACE + r.id); } catch (e) { console.error(e); }
    if (r.entry && typeof x.title === 'string') { list.set(r.id, { ...x, id: r.id, changed: r.changed }); delete off[r.id]; } else { list.delete(r.id); off[r.id] = r.changed; }
  }
  wipe(off); write([...list.values()], false);
}
/** For the next learner in this browser. */
export function clear() { Object.keys(localStorage).filter((k) => k.startsWith(PLACE) || k === GONE).forEach((k) => localStorage.removeItem(k)); write([], false); }
/** Lessons that were begun before there was a list. */
export const unlisted = () => Object.keys(localStorage).filter((k) => k.startsWith(PLACE)).map((k) => k.slice(PLACE.length)).filter((id) => !lessons().some((x) => x.id === id));
