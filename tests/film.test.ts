import { describe, expect, it } from 'vitest';
import { filmPrompt, moved, sceneNow } from '../server/film.ts';
import { toMade } from '../server/lesson.ts';
import { possible } from '../server/tools.ts';
import { isFilm, sceneRows, type Row } from '../shared/play/scene.ts';

const ROWS: Row[] = [
  { k: 'scene', title: 'Baadh', look: 'grass', mode: 'live' }, { k: 'var', id: 'rain', label: 'Baarish', min: 0, max: 100, value: 10 },
  { k: 'thing', id: 'river', kind: 'water', x: 50, y: 56, w: 100, h: 'rain/5' }, { k: 'thing', id: 'house', kind: 'real', pic: 'A house', x: 60, y: 40, w: 20, src: '/api/play/picture/a' },
  { k: 'thing', id: 'bank', kind: 'spot', find: 'the bank', label: 'Kinara', line: 2, x: 40, y: 60 }, { k: 'try', label: '1', say: '', set: {} }, { k: 'try', label: '2', say: '', set: { rain: 60 } },
];
const text = ROWS.map((r) => JSON.stringify(r)).join('\n');
const raw = { title: 'Baadh', visual: { type: 'scene' as const, items: ['Nadi'], values: [], values2: [], names: [], unit: '', formula: '', brief: 'A river rises', search: '', shows: '' }, lines: [{ say: 'a', focus: [] }, { say: 'b', focus: [] }] };

describe('scenes on lesson slides', () => {
  it('is a drawing that can wait, with a sentence for each look', () => {
    const s = toMade(raw); expect(s.visual).toEqual({ type: 'diagram', film: true, brief: 'A river rises', labels: ['Nadi'] }); expect(s.lines.map((l) => l.focus)).toEqual([['1'], ['2']]);
  });
  it('tells a scene from a drawing', () => { expect(isFilm(text)).toBe(true); expect(isFilm('<svg/>')).toBe(false); expect(isFilm(undefined)).toBe(false); expect(sceneRows(text)).toHaveLength(7); expect(sceneRows(text + '\n{"k":"th')).toHaveLength(7); });
  it('goes on from how it was left, and never past its ends', () => {
    const m = moved(ROWS, [{ say: 'Aur baarish.', set: [{ id: 'rain', to: 900 }, { id: 'nothing', to: 1 }], go: false }, { say: ' ', set: [], go: false }]);
    expect(m.rows.find((r) => r.k === 'var')).toMatchObject({ value: 60 }); expect(m.rows.filter((r) => r.k === 'try')).toEqual([{ k: 'try', label: '1', say: '', set: { rain: 100 }, go: false }]);
    expect(m.lines).toEqual([{ say: 'Aur baarish.', caption: 'Aur baarish.', focus: ['1'] }]); expect(m.rows.find((r) => r.k === 'thing' && r.id === 'house')).toMatchObject({ src: '/api/play/picture/a' });
    expect(m.rows.find((r) => r.k === 'thing' && r.id === 'bank')).toMatchObject({ line: 0, x: 40 });
  });
  it('asks for one look for each sentence, and keeps the outcome for after the guess', () => {
    const p = filmPrompt({ title: 'T', brief: 'B', labels: ['Nadi'], lines: ['ek', 'do', 'teen'], guess: 3 }); expect(p).toContain('exactly 3 try rows'); expect(p).toContain('3. teen'); expect(p).toContain('before sentence 3');
  });
  it('keeps the answer of a question out of its first look', () => {
    const p = filmPrompt({ title: 'T', brief: 'B', labels: [], lines: ['Kya chunenge?', 'Mitti sokhti hai.'], quiz: true }); expect(p).toContain('change is 0 at sentence 1 and 1 at sentence 2'); expect(filmPrompt({ title: 'T', brief: 'B', labels: [], lines: ['a'] })).not.toContain('quiz question');
  });
  it('can be moved only while it is on the screen', () => {
    const slide = toMade(raw), l = { id: 'film-test', title: 'T', lang: 'hi', teacher: 'meera', kind: 'topic', sources: [], steps: [{ id: 'a', idea: 'x', slide, state: 'full' }], keyterms: [], intro: [] } as any, m = { step: 0, stage: 'teach', line: '', history: [] } as any;
    expect(sceneNow(l, 0)).toBeNull(); expect(possible({ l, m }).some((t) => t.name === 'move_scene')).toBe(false);
    (slide.visual as any).svg = text; expect(sceneNow(l, 0)).toBe(slide); expect(sceneNow(l, 1)).toBeNull();
  });
});
