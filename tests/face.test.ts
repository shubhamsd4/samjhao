import { describe, expect, it } from 'vitest';
import { bandsOf, heardAs, mixed, NAMES, SHAPES, SHUT } from '../src/lib/lips.ts';
import { draw, MOODS, poseOf, towards, type Mood } from '../src/ui/rig.ts';
import { moodOf } from '../src/ui/mood.ts';
import type { State } from '../src/lib/tutor.ts';
import { lessonOf, line } from './fake.ts';

/** What an analyser shows for a voice with its strength at these pitches. */
const sound = (peaks: [number, number][]) => Array.from({ length: 1024 }, (_, i) => { const f = (i * 24000) / 1024; return Math.max(-105, ...peaks.map(([at, db]) => db - Math.abs(f - at) / 28)); });
const best = (db: number[]) => { const p = heardAs(bandsOf(db, 48000, -25).features); return NAMES[p.indexOf(Math.max(...p))]; };

describe('the shape of the lips', () => {
  it('closes in silence, and hears a hiss as teeth', () => { expect(best(Array(1024).fill(-110))).toBe('rest'); expect(best(sound([[5200, -38], [7000, -40]]))).toBe('S'); });
  it('does not care how loud the voice is', () => { const a = bandsOf(sound([[700, -30], [1200, -34]]), 48000, -30), b = bandsOf(sound([[700, -42], [1200, -46]]), 48000, -42); a.features.slice(0, 5).forEach((x, i) => expect(x).toBeCloseTo(b.features[i], 0)); });
  it('works at another sample rate', () => { const db = Array.from({ length: 1024 }, (_, i) => (i * 22050) / 1024).map((f) => Math.max(-105, -38 - Math.abs(f - 5200) / 28, -40 - Math.abs(f - 7000) / 28)); const p = heardAs(bandsOf(db, 44100, -25).features); expect(NAMES[p.indexOf(Math.max(...p))]).toBe('S'); });
  it('gives chances that add up to one, and blends shapes by them', () => { expect(heardAs(bandsOf(sound([[500, -30]]), 48000, -30).features).reduce((a, b) => a + b)).toBeCloseTo(1); expect(mixed([[SHAPES.A, 0.5], [SHUT, 0.5]]).o).toBeCloseTo(0.5); });
  it('has a drawing for every shape it can hear', () => { for (const n of NAMES) expect(SHAPES[n]).toBeTruthy(); });
});

describe('the face', () => {
  const all = Object.keys(MOODS) as Mood[];
  it('draws every mood without a broken number, and no two look the same', () => { const seen = all.map((m) => JSON.stringify(draw(poseOf(m, 'learner')))); seen.forEach((s) => expect(s).not.toMatch(/NaN|undefined|null/)); expect(new Set(seen).size).toBe(all.length); });
  it('lets the voice lead the mouth while they talk', () => { expect(draw(poseOf('thinking', 'learner', false, SHAPES.A)).lips['data-open']).toBe(1); expect(draw(poseOf('delighted', 'learner', false, SHUT)).lips['data-open']).toBe(0); });
  it('moves a little at a time and gets there', () => { let p = poseOf('calm', 'learner'); const to = poseOf('listening', 'learner'), one = towards(p, to); expect(one.tilt).toBeGreaterThan(p.tilt); expect(one.tilt).toBeLessThan(to.tilt / 2); for (let i = 0; i < 60; i++) p = towards(p, to); expect(p.tilt).toBeCloseTo(to.tilt, 1); });
  it('looks at the slide, or to the side', () => { expect(poseOf('calm', 'slide').gx).toBeGreaterThan(0); expect(poseOf('calm', 'left').gx).toBeLessThan(0); });
  it('lets Rao sir smile less, but smile', () => { expect(poseOf('calm', 'learner', true).smile).toBeLessThan(poseOf('calm', 'learner').smile); expect(poseOf('delighted', 'learner', true).smile).toBeGreaterThan(0.6); });
});

describe('the mood', () => {
  const lesson = lessonOf(2), slide = { kind: 'slide', step: 0, slide: lesson.steps[0].slide }, of = (more: object) => moodOf({ lesson, view: slide, mode: 'speak', caption: 'Light mudti hai.', paused: false, own: false, net: 'ok', notice: '', care: null, ...more } as unknown as State);
  it('follows the lesson', () => {
    expect(of({})).toBe('explaining'); expect(of({ caption: 'Kya hoga?' })).toBe('asking'); expect(of({ caption: 'Yeh toh sound se bhi tez hai!' })).toBe('amazed'); expect(of({ mode: 'wait' })).toBe('calm'); expect(of({ own: true })).toBe('telling');
    expect(of({ mode: 'listen' })).toBe('listening'); expect(of({ mode: 'think' })).toBe('thinking'); expect(of({ paused: true })).toBe('calm'); expect(of({ notice: 'x' })).toBe('puzzled'); expect(of({ net: 'down' })).toBe('puzzled');
  });
  it('is glad about a right answer, and kind about a wrong one', () => {
    const q = (pick?: number) => of({ view: { kind: 'quiz', step: 0, pick } }); expect([q(), q(0), q(2)]).toEqual(['asking', 'delighted', 'encouraging']);
    const e = (verdict?: string) => of({ view: { kind: 'explain', step: 0 }, verdict }); expect([e(), e('yes'), e('partly'), e('no')]).toEqual(['asking', 'delighted', 'encouraging', 'encouraging']); expect(line('x')).toBeTruthy();
  });
  it('watches the video while it plays', () => { expect(of({ view: { kind: 'clip', step: 0 }, caption: '' })).toBe('watching'); });
});

it('never puts up one finger while thinking', () => {
  const reach = [...String(draw(poseOf('thinking', 'learner')).fingers.d).matchAll(/L(-?\d+)/g)].map((m) => Number(m[1]));
  expect(reach).toHaveLength(4); expect(Math.max(...reach) - Math.min(...reach)).toBeLessThan(10);
});
