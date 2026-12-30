import { ENDS, type End, type How, type Person, type Taken } from '../../shared/dash.ts';
import { language } from '../../shared/languages.ts';

/** What the owner's page works out from the lessons. Days are the owner's own, and weeks start on Monday. */
export type View = 'day' | 'week';
export type Period = 'all' | 'week' | 'today';
export type Group = 'all' | 'in' | 'guest';
export type Way = 'all' | 'teach' | 'study';

export const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((n, x) => n + f(x), 0);
export const some = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const mins = (n: number) => (n < 0.05 ? '0 min' : `${n.toFixed(1)} min`);
export const usd = (n: number | null) => (n === null ? 'Unknown' : n > 0 && n < 0.01 ? 'Under $0.01' : `$${n.toFixed(2)}`);
export const middle = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), k = s.length; return k ? (s[(k - 1) >> 1] + s[k >> 1]) / 2 : 0; };

/** Counted in whole days, so a change of the clock doesn't matter. */
export const dayOf = (at: number) => { const d = new Date(at); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000); };
/** Day 4 was a Monday. */
export const weekOf = (day: number) => Math.floor((day - 4) / 7);
export const dayName = (day: number, weekday = true) => new Date(day * 86_400_000).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(weekday ? { weekday: 'short' } : {}) }).replace(',', '');
export const clock = (at: number) => new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
export function when(at: number, now: number) { const d = dayOf(at), ago = dayOf(now) - d; return `${ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : dayName(d)}, ${clock(at)}`; }

export const inPeriod = (at: number, p: Period, now: number) => p === 'all' || dayOf(at) > dayOf(now) - (p === 'today' ? 1 : 7);
export const inGroup = (p: Person | undefined, g: Group) => g === 'all' || (g === 'in') === !!p?.signed;

export const inWay = (l: Taken, w: Way) => w === 'all' || (w === 'study') === !!l.self;

const KIND = { topic: 'Typed topic', pdf: 'PDF', video: 'YouTube video', voice: 'Voice note' };
export const langName = (l: string) => { const x = language(l); return x.id === 'hinglish' || x.id === 'en' ? x.name : new Intl.DisplayNames('en', { type: 'language' }).of(x.id === 'od' ? 'or' : x.id) ?? x.name; };
export const about = (l: Taken) => `${KIND[l.kind]}, ${langName(l.lang)}${l.self ? ', Study with me' : ''}`;
export const nameOf = (p: Person | undefined, all: Taken[]) => p?.name || (p?.signed ? p.email || 'No name' : `Guest, ${all.find((l) => l.who === p?.id)?.title ?? 'no lesson'}`);

const went = (ls: Taken[], h: How[]) => sum(ls, (l) => l.ideas.filter((i) => h.includes(i.how)).length);
/** Ideas that were asked about, and how many of them went right the first time. */
export const checked = (ls: Taken[]) => ({ first: went(ls, ['first']), all: went(ls, ['first', 'second', 'missed']) });
/** What Study with me is about: how far they got, whether they used the teacher, and what came of its own offers. */
export function studied(ls: Taken[]) {
  const far = ls.filter((l) => l.n && l.of).map((l) => Math.min(1, l.n! / l.of!)), of = (f: (x: NonNullable<Taken['study']>) => number) => sum(ls, (l) => (l.study ? f(l.study) : 0));
  return { far: far.length ? middle(far) : null, known: far.length, asked: ls.filter((l) => l.spoke).length, questions: sum(ls, (l) => l.spoke), offered: of((x) => x.offered), took: of((x) => x.took) };
}
export const endings = (ls: Taken[]) => (Object.keys(ENDS) as End[]).map((id) => ({ id, n: ls.filter((l) => l.end === id).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);

export function levelOf(l: Taken) {
  if (!l.level) return 'Their level was not worked out.';
  const age = l.age === 'child' ? 'a child' : l.age === 'teen' ? 'a teen' : 'an adult', knows = { new: 'is new to this', some: 'knows some of this', strong: 'knows this well' };
  return `Taught as ${age} who ${knows[l.level]}.`;
}

export interface Cell { kind: 'share' | 'now' | 'later' | 'unknown' | 'empty'; n: number; of: number; share: number }
export interface Kept {
  cols: string[]; rows: { name: string; size: number; cells: Cell[] }[]; average: Cell[];
  /** When the first number will be there. Null when it is there already, or can't be told. */
  ready: string | null;
  sameDay: number; unknown: number;
}
const STEPS = { day: 8, week: 6 };
/** Someone starts with their first lesson. They are kept in a later day or week when they start another lesson then, or after it. */
export function retention(people: Person[], lessons: Taken[], view: View, now: number, most = 10): Kept {
  const at = (ms: number) => (view === 'week' ? weekOf(dayOf(ms)) : dayOf(ms)), today = at(now), steps = Array.from({ length: STEPS[view] }, (_, k) => k);
  const all = people.map((p) => { const ls = lessons.filter((l) => l.who === p.id).sort((a, b) => a.at - b.at); return { p, ls, at: ls.map((l) => at(l.at)) }; }).filter((x) => x.ls.length);
  const share = (n: number, of: number): Cell => ({ kind: 'share', n, of, share: n / of }), plain = (kind: Cell['kind']): Cell => ({ kind, n: 0, of: 0, share: 0 });
  const starts = [...new Set(all.map((x) => x.at[0]))].sort((a, b) => a - b);
  const rows = starts.map((start) => {
    const g = all.filter((x) => x.at[0] === start), known = g.filter((x) => x.p.known);
    const cell = (k: number) => {
      if (!k) return share(g.length, g.length);
      if (start + k > today) return plain('later');
      if (!known.length) return plain('unknown');
      return start + k === today ? plain('now') : share(known.filter((x) => x.at.some((d) => d - start >= k)).length, known.length);
    };
    return { name: view === 'week' ? dayName(start * 7 + 4, false) : dayName(start), size: g.length, cells: steps.map(cell) };
  });
  const average = steps.map((k) => { const c = rows.map((r) => r.cells[k]).filter((x) => x.kind === 'share'); return c.length ? share(sum(c, (x) => x.n), sum(c, (x) => x.of)) : plain('empty'); });
  const first = all.filter((x) => x.p.known).map((x) => x.at[0]).sort((a, b) => a - b)[0];
  return {
    cols: steps.map((k) => `${view === 'week' ? 'Week' : 'Day'} ${k}`), rows: rows.slice(-most), average,
    ready: average[1].kind === 'share' || first === undefined ? null : dayName(view === 'week' ? (first + 2) * 7 + 4 : first + 2),
    sameDay: all.filter((x) => again(x.ls).same).length, unknown: all.filter((x) => !x.p.known).length,
  };
}

/** Half an hour away makes it another visit. */
const AWAY = 30 * 60_000;
/** Whether someone came back later on their first day, and how many days later they were last here for a lesson. */
export function again(ls: Taken[]): { same: boolean; days: number } {
  const s = [...ls].sort((a, b) => a.at - b.at), first = s[0];
  if (!first) return { same: false, days: 0 };
  const day = dayOf(first.at);
  return { same: s.some((l, i) => i > 0 && dayOf(l.at) === day && l.at - s[i - 1].last > AWAY), days: dayOf(s.at(-1)!.at) - day };
}
