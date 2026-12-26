import { describe, expect, it } from 'vitest';
import { Notice, type Now } from '../src/lib/notice.ts';
import { sort } from '../server/watch.ts';
import { Memory } from '../server/memory.ts';
import { learnWays } from '../server/ways.ts';
import type { Glance, Why } from '../shared/types.ts';
import type { Outcome, Tried } from '../shared/student.ts';

const g = (x: Partial<Glance> = {}): Glance => ({ doing: 'lesson', seems: 'fine', shows: 'nothing', readable: false, hand: false, good: false, unsure: false, ...x });
const NOW: Now = { holding: false, struggling: false, quietFor: 60 };
/** Shows one glance every three seconds and lists what made the teacher look, with the number of the glance. */
function run(all: Partial<Glance>[], now: Partial<Now> = {}, n = new Notice(), from = 0) {
  const out: [number, Why][] = [];
  all.forEach((x, i) => { const at = 1e6 + (from + i) * 3000; n.add(g(x), at); const w = n.why({ ...NOW, ...now }, at); if (w) { n.took(w, at); out.push([i + 1, w]); } });
  return out;
}
const times = (n: number, x: Partial<Glance>) => Array.from({ length: n }, () => x), page = { shows: 'page', readable: true } as const, pen = { doing: 'writing', ...page } as const;

describe('when the teacher looks closer', () => {
  it.each<[string, Partial<Glance>[], [number, Why][]]>([
    ['nothing special', times(40, {}), []],
    ['writing notes', times(40, { doing: 'writing' }), []],
    ['one glance at the phone', [{}, { doing: 'phone' }, {}, { doing: 'phone' }, {}], []],
    ['on the phone', times(9, { doing: 'phone' }), [[2, 'phone']]],
    ['on it, back, and on it again', [...times(3, { doing: 'phone' }), ...times(3, {}), ...times(3, { doing: 'phone' })], [[2, 'phone'], [8, 'phone']]],
    ['up and down every few seconds', [...times(2, { doing: 'phone' }), {}, ...times(2, { doing: 'phone' }), {}, ...times(2, { doing: 'phone' })], [[2, 'phone']]],
    ['on the phone for long', times(22, { doing: 'phone' }), [[2, 'phone'], [11, 'phone'], [20, 'phone']]],
    ['looking elsewhere', times(10, { doing: 'elsewhere' }), [[4, 'elsewhere']]],
    ['gone', times(5, { doing: 'away' }), [[2, 'gone']]],
    ['someone came in', [{}, { doing: 'person' }, { doing: 'person' }], [[3, 'gone']]],
    ['a hand', [{}, { hand: true }, { hand: true }], [[2, 'hand']]],
    ['one puzzled face', [...times(3, { seems: 'puzzled' }), ...times(5, {})], []],
    ['puzzled for long', times(8, { seems: 'puzzled' }), [[5, 'puzzled']]],
    ['tired', [{ seems: 'tired' }, {}, { seems: 'tired' }, {}, { seems: 'tired' }], [[5, 'tired']]],
    ['bored', times(8, { seems: 'bored' }), [[5, 'bored']]],
    ['a page held up', times(20, page), [[2, 'work']]],
    ['a blurred page', times(8, { shows: 'page' }), [[3, 'blur']]],
    ['blurred, then clear', [...times(3, { shows: 'page' }), ...times(5, page)], [[3, 'blur'], [7, 'work']]],
    ['still writing on it', times(20, pen), []],
    ['stopped writing', [...times(5, pen), ...times(2, page)], [[7, 'work']]],
    ['stuck on it', [...times(5, pen), ...times(14, page)], [[7, 'work'], [11, 'stuck']]],
    ['another page', [...times(4, page), ...times(2, {}), ...times(3, page)], [[2, 'work'], [8, 'work']]],
    ['an object', times(9, { shows: 'object' }), [[2, 'object']]],
    ['a covered camera, once', times(60, { doing: 'dark' }), [[6, 'dark']]],
    ['it clicked', [...times(5, { seems: 'puzzled' }), ...times(5, {}), ...times(2, { seems: 'pleased' })], [[5, 'puzzled'], [12, 'clicked']]],
    ['a thumbs up', [{}, { good: true, seems: 'pleased' }, {}], [[2, 'thumb']]],
    ['pleased all along', times(20, { seems: 'pleased' }), []],
  ])('%s', (_n, all, want) => { expect(run(all)).toEqual(want); });
  it('looks again after a while when nothing came of it', () => {
    const n = new Notice(); expect(run(times(3, { doing: 'phone' }), {}, n)).toEqual([[2, 'phone']]); n.missed('phone', 1e6 + 3000); expect(run(times(5, { doing: 'phone' }), {}, n, 3)).toEqual([[1, 'phone']]);
    const w = new Notice(); expect(run(times(2, page), {}, w)).toEqual([[2, 'work']]); w.missed('work', 1e6 + 3000); expect(run(times(10, page), {}, w, 2)).toEqual([[5, 'work']]);
  });
  it('takes a puzzled face more seriously after a wrong answer', () => { expect(run(times(4, { seems: 'puzzled' }), { struggling: true })).toEqual([[3, 'puzzled']]); });
  it('does not ask someone who has just spoken whether they are stuck', () => { expect(run(times(10, { seems: 'puzzled' }), { quietFor: 3 })).toEqual([]); });
  it('sees only their return while it waits for them', () => { expect(run([...times(4, { doing: 'away' }), { doing: 'phone' }, {}], { holding: true })).toEqual([[6, 'back']]); });
  it('leaves them alone when they asked for quiet, except for their page and a hand', () => {
    const quiet = { paused: true };
    expect(run([...times(10, { doing: 'phone' }), ...times(8, { seems: 'puzzled' })], quiet)).toEqual([]); expect(run([...times(3, pen), ...times(2, page)], quiet)).toEqual([[5, 'work']]); expect(run([{ hand: true }], quiet)).toEqual([[1, 'hand']]);
  });
});

describe('sorting what the watcher answers', () => {
  const raw = (doing: [string, number], more: Record<string, number> = {}, seems: [string, number] = ['fine', 0.9], shows: [string, number] = ['nothing', 0.9]) => ({ doing: { choice: doing[0], probabilities: { [doing[0]]: doing[1] } }, seems: { choice: seems[0], probabilities: { [seems[0]]: seems[1] } }, shows: { choice: shows[0], probabilities: { [shows[0]]: shows[1] } }, ...Object.fromEntries(['readable', 'hand', 'good', 'pen'].map((k) => [k, { noul: more[k] ?? 0 }])) });
  it('takes a weak answer for nothing special', () => { expect(sort(raw(['phone', 0.45], {}, ['bored', 0.5]))).toMatchObject({ doing: 'lesson', seems: 'fine' }); expect(sort(raw(['phone', 0.9]))).toMatchObject({ doing: 'phone' }); });
  it('counts two answers that mean nearly the same together', () => {
    const r = raw(['lesson', 0.38], {}, ['bored', 0.58]); Object.assign(r.doing.probabilities, { phone: 0.35, elsewhere: 0.27 }); Object.assign(r.seems.probabilities, { tired: 0.36 }); expect(sort(r)).toMatchObject({ doing: 'phone', seems: 'bored' });
    const calm = raw(['lesson', 0.7]); Object.assign(calm.doing.probabilities, { phone: 0.1, elsewhere: 0.2 }); expect(sort(calm).doing).toBe('lesson');
  });
  it('does not take a short look away for more, however quickly the pictures come', () => {
    const n = new Notice(), why = [0, 1.2, 2.4, 3.6, 6.6].map((s) => { n.add(g({ doing: 'elsewhere' }), 1e6 + s * 1000); return n.why(NOW, 1e6 + s * 1000); }); expect(why).toEqual([null, null, null, null, 'elsewhere']);
  });
  it('calls it writing only when there is a pen', () => { expect(sort(raw(['writing', 0.8], { pen: 0.04 })).doing).toBe('lesson'); expect(sort(raw(['writing', 0.8], { pen: 0.5 })).doing).toBe('writing'); });
  it('takes a hand that is fairly plain for a hand', () => { expect(sort(raw(['lesson', 0.9], { hand: 0.7 }))).toMatchObject({ hand: true, surely: true }); expect(sort(raw(['lesson', 0.9], { hand: 0.55 }))).toMatchObject({ hand: true }); expect(sort(raw(['lesson', 0.9], { hand: 0.55 }))).not.toHaveProperty('surely'); expect(sort(raw(['lesson', 0.9], { hand: 0.2 })).hand).toBe(false); });
  it('reads no mood into an empty chair', () => { expect(sort(raw(['away', 0.9], { hand: 0.9, good: 0.9 }, ['tired', 0.9]))).toMatchObject({ seems: 'fine', hand: false, good: false }); });
});

describe('remembering what helps', () => {
  const make = () => { const m = new Memory(':memory:'); return { m, facts: () => m.facts('s').map((f) => f.fact), go: (lesson: string, step: string, o: Outcome, ...t: Tried[]) => learnWays('s', lesson, step, o, t, m) }; };
  it('keeps it only after three times in two lessons', () => {
    const x = make(); x.go('a', '1', 'first', { way: 'again' }); x.go('a', '2', 'second', { way: 'again' }); x.go('a', '3', 'first', { way: 'again' }); expect(x.facts()).toEqual([]);
    x.go('b', '1', 'first', { way: 'again' }); expect(x.facts()).toEqual([expect.stringContaining('everyday example')]); expect(x.m.facts('s')[0]).toMatchObject({ type: 'learning', source: 'again' });
  });
  it('drops it when it stops helping', () => {
    const x = make(); for (const [l, s] of [['a', '1'], ['a', '2'], ['b', '1']]) x.go(l, s, 'first', { way: 'again' }); expect(x.facts()).toHaveLength(1);
    for (const s of ['1', '2']) x.go('c', s, 'missed', { way: 'again' }); expect(x.facts()).toHaveLength(1); x.go('c', '3', 'missed', { way: 'again' }); expect(x.facts()).toEqual([]);
  });
  it('does not keep what works only now and then, and takes nothing from a skipped idea', () => {
    const x = make(); ['a', 'b', 'c', 'd'].forEach((l) => { x.go(l, '1', 'first', { way: 'unsure', ok: true }); x.go(l, '2', 'first', { way: 'unsure', ok: false }); }); expect(x.facts()).toEqual([]);
    ['a', 'b', 'c'].forEach((l) => x.go(l, '1', 'skipped', { way: 'again' })); expect(x.facts()).toEqual([]);
  });
  it('knows how long they need, and keeps the number up to date', () => {
    const x = make(); [['a', 9], ['b', 14], ['c', 12]].forEach(([l, n]) => x.go(String(l), '1', 'first', { way: 'time', ok: true, n: Number(n) })); expect(x.facts()[0]).toContain('about 12 quiet');
    x.go('d', '1', 'first', { way: 'time', ok: true, n: 20 }); expect(x.facts()).toHaveLength(1); expect(x.facts()[0]).toContain('about 14 quiet');
  });
  it('keeps each kind of slip apart, and nothing private', () => {
    const x = make(), slip = (d: string) => ({ way: 'slip', ok: true, detail: d }) as const; ['a', 'b', 'c'].forEach((l) => x.go(l, '1', 'second', slip('keeps the sign when moving a term across'), slip('my depression'), slip(`slip of ${l}`)));
    expect(x.facts()).toEqual(['Makes this slip at times: keeps the sign when moving a term across.']); expect(x.m.slips('s')).toContain('slip of a'); expect(x.m.slips('s').join()).not.toContain('depression');
  });
  it('never brings back what the learner deleted or put in their own words', () => {
    const x = make(), three = () => ['a', 'b', 'c'].forEach((l) => x.go(l, '1', 'first', { way: 'paper' })); three(); x.m.forget('s', [x.m.facts('s')[0].id]); three(); expect(x.facts()).toEqual([]);
    const y = make(); ['a', 'b', 'c'].forEach((l) => y.go(l, '1', 'first', { way: 'paper' })); y.m.edit('s', y.m.facts('s')[0].id, 'I like paper.'); y.go('d', '1', 'first', { way: 'paper' }); expect(y.facts()).toEqual(['I like paper.']);
    for (const s of ['1', '2', '3', '4', '5', '6']) y.go('e', s, 'missed', { way: 'paper' }); expect(y.facts()).toEqual(['I like paper.']);
  });
  it('goes with everything else when all is forgotten, and comes along when they log in', () => {
    const x = make(); ['a', 'b'].forEach((l) => x.go(l, '1', 'first', { way: 'call', ok: true })); x.m.move('s', 't'); learnWays('t', 'c', '1', 'first', [{ way: 'call', ok: true }], x.m); expect(x.m.facts('t')).toHaveLength(1);
    x.m.forgetAll('t'); expect(x.m.facts('t')).toEqual([]); learnWays('t', 'd', '1', 'first', [{ way: 'call', ok: true }], x.m); expect(x.m.facts('t')).toEqual([]);
  });
});
