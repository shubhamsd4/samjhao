/**
 * A scene someone can play with, for any subject. It is a list of rows: what can be changed, what follows from it, what is seen,
 * and what the teacher says and tries. Each row is complete in itself, so the scene is put together while it is still being written.
 */
import { formula, words, type Formula, type Get } from './expr.ts';

export type E = string | number;
export type Sets = Record<string, E>;
export type Row =
  | { k: 'scene'; title: string; look?: string; place?: string; later?: string; change?: E; src?: string; src2?: string; /** The place itself is what the idea is about, so it is painted whole and not left empty. */ whole?: boolean; mode?: 'live' | 'go'; ask?: string }
  /** A picture of a real thing, asked for before anything else so that it is there sooner. Things name it by its id. */
  | { k: 'pic'; id: string; pic: string; later?: string }
  | { k: 'var'; id: string; label: string; min: number; max: number; value: number; step?: number; unit?: string }
  | { k: 'state'; id: string; start: E; rate: E; min?: E; max?: E }
  | { k: 'calc'; id: string; be: E }
  | { k: 'when'; if: E; set: Sets }
  | Thing
  | { k: 'number'; id: string; label: string; be: string }
  | { k: 'graph'; id: string; title: string; over: string; from?: E; to?: E; lines: { be: E; name: string; color?: string }[] }
  | { k: 'act'; label: string; set?: Sets }
  | { k: 'try'; label: string; say: string; set?: Sets; go?: boolean }
  | { k: 'tell'; if: E; say: string };
export interface Thing { k: 'thing'; /** For a spot: what in the painted place it names, and from which sentence. Its x and y are then hundredths of that picture. */ find?: string; line?: number; id: string; kind: string; icon?: string; color?: string; label?: string; x?: E; y?: E; w?: E; h?: E; turn?: E; fade?: E; level?: E; count?: E; rate?: E; from?: string; to?: string; x2?: E; y2?: E; drag?: string; bob?: boolean; /** What a real thing looks like, and what it turns into as `change` goes from 0 to 1. */ pic?: string; later?: string; change?: E; src?: string; src2?: string }
export const KINDS = ['real', 'water', 'rain', 'smoke', 'spot', 'icon', 'disc', 'box', 'tank', 'pile', 'arrow', 'flow', 'rod'];
export const LOOKS = ['table', 'grass', 'room', 'lab', 'space', 'water', 'city', 'plain'];
export const W = 100, H = 56, FLOOR = 48;
const PARTS = ['x', 'y', 'w', 'h', 'turn', 'fade', 'level', 'count', 'rate', 'x2', 'y2', 'change'] as const;

/** Reads one line. Null when it can't be used, which leaves the rest of the scene as it is. */
export function readRow(line: string): Row | null {
  const from = line.indexOf('{');
  if (from < 0) return null;
  let r: any;
  try { r = JSON.parse(line.slice(from, line.lastIndexOf('}') + 1)); } catch { return null; }
  try {
    const ex = (x: unknown) => { if (x !== undefined) formula(x as E); }, id = (x: unknown) => { if (typeof x !== 'string' || !/^[A-Za-z_]\w*$/.test(x)) throw new Error('id'); }, sets = (s: unknown) => { for (const [k, v] of Object.entries(s ?? {})) { id(k); ex(v); } };
    if (r.k === 'scene') { ex(r.change); return typeof r.title === 'string' ? r : null; }
    if (r.k === 'pic') { id(r.id); return typeof r.pic === 'string' ? r : null; }
    if (r.k === 'var') { id(r.id); for (const n of ['min', 'max', 'value'] as const) if (typeof r[n] !== 'number') return null; if (r.max <= r.min) return null; r.value = Math.min(r.max, Math.max(r.min, r.value)); return r; }
    if (r.k === 'state') { id(r.id); [r.start, r.rate, r.min, r.max].forEach(ex); return r; }
    if (r.k === 'calc') { id(r.id); ex(r.be); return r; }
    if (r.k === 'when') { ex(r.if); sets(r.set); return r; }
    if (r.k === 'thing') { id(r.id); if (!KINDS.includes(r.kind) || (r.kind === 'real' && typeof r.pic !== 'string' && !(r.pic = r.id))) return null; PARTS.forEach((p) => ex(r[p])); if (r.label) words(String(r.label)); return r; }
    if (r.k === 'number') { id(r.id); words(String(r.be)); return r; }
    if (r.k === 'graph') { id(r.id); id(r.over); ex(r.from); ex(r.to); r.lines = r.lines.slice(0, 3); r.lines.forEach((l: any) => ex(l.be)); return r; }
    if (r.k === 'act') { sets(r.set); return r; }
    if (r.k === 'try') { sets(r.set); return typeof r.say === 'string' ? r : null; }
    if (r.k === 'tell') { ex(r.if); return typeof r.say === 'string' ? r : null; }
  } catch { return null; }
  return null;
}
/** A drawing that is a scene, and not SVG. */
export const isFilm = (art?: string) => !!art?.startsWith('{');
export const sceneRows = (text: string) => text.split('\n').map(readRow).filter((r): r is Row => !!r);
export const keyOf = (r: Row, n: number) => ('id' in r ? `${r.k === 'thing' || r.k === 'pic' ? r.k : 'value'}:${r.id}` : r.k === 'scene' ? 'scene' : `${r.k}:${'label' in r ? r.label : n}`);

const made = new Map<E, Formula>();
const f = (x: E): Formula => { let y = made.get(x); if (!y) made.set(x, (y = formula(x))); return y; };
const all = <K extends Row['k']>(rows: Row[], k: K) => rows.filter((r): r is Extract<Row, { k: K }> => r.k === k);

/** What the scene is like at this moment, and how it goes on. */
export class Model {
  rows: Row[] = []; vars = new Map<string, number>(); states = new Map<string, number>(); t = 0; running = false;
  private was = new Map<Row, boolean>(); private memo = new Map<string, number>(); private asking = new Set<string>(); private over: Record<string, number> | null = null;
  private still: { t: number; seen: number[] } = { t: 0, seen: [] }; private calcs = new Map<string, E>(); private byState = new Map<string, Extract<Row, { k: 'state' }>>();
  get scene() { return all(this.rows, 'scene')[0]; }
  get live() { return this.scene?.mode !== 'go'; }
  add(r: Row) {
    const key = keyOf(r, this.rows.length), at = this.rows.findIndex((x, n) => keyOf(x, n) === key);
    if (at >= 0) this.rows[at] = r; else this.rows.push(r);
    if (r.k === 'var') this.vars.set(r.id, r.value);
    if (r.k === 'calc') this.calcs.set(r.id, r.be);
    if (r.k === 'state') this.byState.set(r.id, r);
    if (r.k === 'state' || r.k === 'var' || r.k === 'calc') this.reset();
  }
  /** Every name that means a number. */
  knows = (id: string) => id === 't' || this.vars.has(id) || this.byState.has(id) || this.calcs.has(id);
  get: Get = (id) => {
    if (this.over && Object.hasOwn(this.over, id)) return this.over[id];
    if (id === 't') return this.t;
    if (this.vars.has(id)) return this.vars.get(id)!;
    if (this.states.has(id)) return this.states.get(id)!;
    const had = this.memo.get(id), be = this.calcs.get(id);
    if (had !== undefined) return had;
    if (be === undefined || this.asking.has(id)) return 0;
    this.asking.add(id);
    const x = f(be).run(this.get);
    this.asking.delete(id); this.memo.set(id, x);
    return x;
  };
  value(x: E | undefined, or = 0) { return x === undefined ? or : f(x).run(this.get); }
  text(s: string) { return words(s).run(this.get); }
  /** The same formula as if something else were true, for drawing a graph. */
  as(x: E, over: Record<string, number>) { this.over = over; const kept = this.memo; this.memo = new Map(); const y = f(x).run(this.get); this.over = null; this.memo = kept; return y; }
  set(id: string, x: number) {
    const v = all(this.rows, 'var').find((r) => r.id === id);
    if (v) { const s = v.step || (v.max - v.min) / 100; this.vars.set(id, Math.min(v.max, Math.max(v.min, Math.round((x - v.min) / s) * s + v.min))); } else if (this.byState.has(id)) this.states.set(id, x);
    this.memo.clear();
  }
  reset() {
    this.t = 0; this.still = { t: 0, seen: [] }; this.running = this.live; this.was.clear(); this.states.clear(); this.memo.clear();
    for (const s of this.byState.values()) { this.states.set(s.id, this.value(s.start)); this.memo.clear(); }
  }
  go(set?: Sets) { this.reset(); this.change(set); this.running = true; }
  change(set?: Sets) { const to = Object.entries(set ?? {}).map(([id, x]) => [id, this.value(x)] as const); to.forEach(([id, x]) => this.set(id, x)); }
  /** Goes on by some seconds, in small even steps. Returns what the teacher now has to say. */
  step(dt: number): string[] {
    const said: string[] = [], states = [...this.byState.values()];
    for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 120) {
      const d = Math.min(left, 1 / 120);
      if (this.running) {
        const to = states.map((s) => [s, this.get(s.id) + this.value(s.rate) * d] as const), before = new Map(this.states);
        for (const [s, x] of to) {
          // Friction can stop a thing, but never push it back.
          const lim = Math.min(this.value(s.max, Infinity), Math.max(this.value(s.min, -Infinity), x)), was = before.get(s.id)!;
          this.states.set(s.id, lim * was < 0 && /sign\s*\(/.test(String(s.rate)) ? 0 : lim);
        }
        this.t += d; this.memo.clear();
      }
      for (const r of this.rows) if (r.k === 'when') { const now = !!this.value(r.if); if (now && this.was.get(r) !== true && this.running) this.change(r.set); this.was.set(r, now); }
    }
    // A run is over when nothing on the stage has moved for a while.
    if (!this.live && this.running) {
      const seen = all(this.rows, 'thing').flatMap((r) => PARTS.map((p) => this.value(r[p])));
      if (seen.some((x, n) => Math.abs(x - (this.still.seen[n] ?? NaN)) >= 0.02 || this.still.seen[n] === undefined)) this.still = { t: this.t, seen };
      if (this.t - this.still.t > 0.35 || this.t > 25) this.running = false;
    }
    for (const r of this.rows) if (r.k === 'tell') { const now = !!this.value(r.if); if (now && this.was.get(r) === false) said.push(r.say); this.was.set(r, now); }
    return said;
  }
}

/** Where a thing is and how big, from the moment's numbers. Things stand on `y`. */
export interface Box { x: number; y: number; w: number; h: number }
export function boxOf(m: Model, r: Thing): Box {
  const wide = Math.max(0, m.value(r.w, r.kind === 'pile' ? 14 : r.kind === 'water' ? 100 : 10)), w = r.kind === 'icon' ? Math.max(wide, m.value(r.h, 0)) : wide;
  return { x: m.value(r.x, 50), y: m.value(r.y, FLOOR), w, h: r.kind === 'icon' ? w : r.kind === 'pile' ? 5 + Math.floor(Math.min(60, Math.max(0, m.value(r.count, 5))) / Math.max(1, Math.round(w / 5))) * 2.3 : Math.max(0, m.value(r.h, w)) };
}

/** What is wrong with a finished scene, in words a model can act on. */
export function problems(rows: Row[], lang = ''): string[] {
  const bad: string[] = [], m = new Model();
  rows.forEach((r) => m.add(r));
  const things = all(rows, 'thing'), vars = all(rows, 'var'), ids = new Set(things.map((x) => x.id));
  if (!m.scene) bad.push('There is no scene row.');
  if (!vars.length) bad.push('There is no var, so nothing can be changed.');
  if (!m.scene?.later && things.length < 2) bad.push("There are fewer than 2 things to see.");
  if (!all(rows, 'try').length) bad.push('There is no try row.');
  if (!m.live && !all(rows, 'act').length) bad.push('The mode is "go" but there is no act row to start it.');
  const check = (where: string, list: (string[] | undefined)[]) => { for (const id of new Set(list.flatMap((x) => x ?? []))) if (!m.knows(id)) bad.push(`${where} uses "${id}", which is not defined.`); };
  const ex = (x?: E) => (x === undefined ? undefined : f(x).ids), sets = (where: string, s?: Sets) => { check(where, Object.values(s ?? {}).map(ex)); for (const id of Object.keys(s ?? {})) if (!vars.some((v) => v.id === id) && !all(rows, 'state').some((x) => x.id === id)) bad.push(`${where} sets "${id}", which is not a var or a state.`); };
  for (const r of rows) {
    if (r.k === 'scene') check('scene', [ex(r.change)]);
    if (r.k === 'calc') check(`calc ${r.id}`, [ex(r.be)]);
    if (r.k === 'state') check(`state ${r.id}`, [r.start, r.rate, r.min, r.max].map(ex));
    if (r.k === 'when' || r.k === 'tell') check(r.k, [ex(r.if)]);
    if (r.k === 'when' || r.k === 'act' || r.k === 'try') sets(r.k, r.set);
    if (r.k === 'number') check(`number ${r.id}`, [words(r.be).ids]);
    if (r.k === 'graph') { check(`graph ${r.id}`, [ex(r.from), ex(r.to), ...r.lines.map((l) => ex(l.be))]); if (r.over !== 't' && !vars.some((v) => v.id === r.over)) bad.push(`graph ${r.id} goes over "${r.over}", which is not a var or t.`); }
    if (r.k === 'thing') { check(`thing ${r.id}`, [...PARTS.map((p) => ex(r[p])), r.label ? words(r.label).ids : undefined]); if ((r.kind === 'arrow' || r.kind === 'flow') && r.from && r.to) for (const id of [r.from, r.to]) if (!ids.has(id)) bad.push(`${r.id} goes to or from "${id}", which is not a thing.`); }
  }
  if (bad.length) return bad;
  if (lang === 'hi') for (const r of rows) if ((r.k === 'try' || r.k === 'tell') && !/[\u0900-\u097F]/.test(r.say)) { bad.push('Every say in try and tell must be in Devanagari, with English words in Latin letters. Write all of those rows again.'); break; }
  // From the moment it starts, something has to happen.
  const start = () => { const x = new Model(); rows.forEach((r) => x.add(r)); if (!x.live) x.go(all(rows, 'act')[0]?.set); return x; }, places = (x: Model) => things.flatMap((r) => PARTS.map((p) => x.value(r[p])));
  if (!m.live) { const x = start(), a = places(x); let far = 0; for (let n = 0; n < 100; n++) { x.step(0.05); places(x).forEach((v, i) => { far = Math.max(far, Math.abs(v - a[i])); }); } if (far < 2) bad.push('Nothing moves when the act starts it. A thing must depend on a state whose rate is not 0, such as a speed that is lost to friction.'); }
  { const x = start(); x.step(0.02); for (const r of all(rows, 'tell')) if (x.value(r.if)) bad.push(`tell "${r.if}" is already true at the start. It must become true only when the learner changes something or the run gets there.`); }
  for (const r of things) if (!r.label && !['rod', 'box', 'water', 'rain', 'smoke', 'spot'].includes(r.kind)) bad.push(`${r.id} has no label.`);
  // Everything that can be seen, at a few moments.
  const look = (set: Record<string, number>) => {
    const x = new Model(); rows.forEach((r) => x.add(r)); for (const [k, v] of Object.entries(set)) x.set(k, v);
    if (x.live) x.reset(); else { const s = new Map(x.vars); x.go(all(rows, 'act')[0]?.set); s.forEach((v, k) => { if (k in set) x.set(k, v); }); }
    const seen: string[] = [];
    for (let n = 0; n < 40; n++) { x.step(0.1); if (n % 8 === 7) seen.push(things.map((r) => PARTS.map((p) => (r[p] === undefined ? '' : x.value(r[p]).toFixed(1))).join() + (r.label ? x.text(r.label) : '')).join('|')); }
    return seen.join('\n') + x.value(x.scene?.change).toFixed(1) + all(rows, 'graph').map((g) => g.lines.map((l) => [0.3, 1].map((q) => x.as(l.be, { [g.over]: q * 10 }).toFixed(1)))).join();
  };
  for (const v of vars) if (look({ [v.id]: v.min }) === look({ [v.id]: v.max })) bad.push(`Moving "${v.id}" changes no thing on the stage. Something the learner sees must depend on it.`);
  // A slider has to change what is seen, not only what is written.
  const enough = (v: string, lo: number, hi: number) => {
    const at = (x: number) => { const y = new Model(); rows.forEach((r) => y.add(r)); y.set(v, x); if (y.live) y.reset(); else { y.go(all(rows, 'act')[0]?.set); y.set(v, x); } const seen: number[] = []; for (let n = 0; n < 50; n++) { y.step(0.1); if (n % 10 === 9) { things.forEach((r) => PARTS.forEach((p) => seen.push(y.value(r[p])))); PARTS.forEach((p) => seen.push(p === 'change' ? y.value(y.scene?.change) : 0)); } } return seen; };
    const a = at(lo), b = at(hi), need: Record<string, number> = { x: 3, y: 3, w: 3, h: 3, x2: 3, y2: 3, turn: 12, fade: 0.25, level: 0.15, count: 2, rate: 1.5, change: 0.3 };
    return a.some((x, i) => Math.abs(x - b[i]) >= need[PARTS[i % PARTS.length]]);
  };
  if (!bad.length) for (const v of vars) if (!enough(v.id, v.min, v.max)) bad.push(`From one end of "${v.id}" to the other, things on the stage hardly change. Scale it so that they move, grow or fill by at least 10 of the 100 units. Check the units of the formula too.`);
  const stay = things.filter((r) => !['arrow', 'flow', 'rod', 'water', 'rain', 'smoke', 'spot'].includes(r.kind)), box = stay.map((r) => ({ r, b: boxOf(m, r) }));
  for (const { r, b } of box) if (b.x < 0 || b.x > W || b.y - b.h < -4 || b.y > H + 1) bad.push(`${r.id} is outside the stage at the start (x ${b.x.toFixed(0)}, y ${b.y.toFixed(0)}).`);
  for (let a = 0; a < box.length; a++) for (let c = a + 1; c < box.length; c++) {
    const p = box[a], q = box[c], w = Math.min(p.b.x + p.b.w / 2, q.b.x + q.b.w / 2) - Math.max(p.b.x - p.b.w / 2, q.b.x - q.b.w / 2), h = Math.min(p.b.y, q.b.y) - Math.max(p.b.y - p.b.h, q.b.y - q.b.h);
    if (w > 0 && h > 0 && ['icon', 'real'].includes(p.r.kind) && ['icon', 'real'].includes(q.r.kind) && w * h > (p.r.kind === 'real' ? 0.75 : 0.45) * Math.min(p.b.w * p.b.h, q.b.w * q.b.h)) bad.push(`${p.r.id} and ${q.r.id} lie on top of each other at the start.`);
  }
  return bad;
}
