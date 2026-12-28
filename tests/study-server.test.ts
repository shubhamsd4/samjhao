import { afterEach, describe, expect, it, vi } from 'vitest';
import { alike, pieces } from '../server/indic.ts';
import { chosen, isHere, material, mixed, mostly, pageOnScreen, parts, place, sound } from '../server/study.ts';
import { BODIES } from '../shared/play/bodies.ts';
import { LONGEST } from '../shared/study.ts';
import { spotIn } from '../server/study-routes.ts';
import type { Spot } from '../shared/study.ts';
import type { Lesson } from '../shared/types.ts';

const page = (num: number, text: string) => ({ num, label: String(num), ratio: 1.4, blocks: [{ id: `s1p${num}b1`, kind: 'text', text, box: [0, 0, 1, 1] }] });
const book = (texts: string[]) => ({ id: 'l1', kind: 'pdf', lang: 'en', teacher: 'meera', steps: [], sources: [{ id: 's1', kind: 'pdf', name: 'book.pdf', moments: [], pages: texts.map((t, i) => page(i + 1, t)) }] }) as unknown as Lesson;
const film = () => ({ ...book([]), kind: 'video', sources: [{ id: 's1', kind: 'video', name: 'film', pages: [], moments: Array.from({ length: 20 }, (_, i) => ({ id: `m${i + 1}`, start: i * 10, end: i * 10 + 10, text: `What was said at moment ${i}.` })) }] }) as unknown as Lesson;
const at = (x: Partial<Spot> = {}): Spot => ({ source: 's1', page: 1, read: [], ...x });
const raw = (x: object = {}) => ({ source: 's1p1b1', quote: 'friction holds the two surfaces together', ask: 'What does friction do?', options: ['A. Holds', 'Pushes', 'Melts'], answer: 0, back: 'It holds.', ...x });
const l = book(['Everybody knows that friction holds the two surfaces together firmly.', 'Gravity pulls every apple down to the ground.']);
afterEach(() => vi.unstubAllGlobals());

describe('questions', () => {
  it('keeps a whole question and takes the letters off its options', () => { const [x] = sound(l, 'quiz', [raw()], at(), false); expect(x.options).toEqual(['Holds', 'Pushes', 'Melts']); expect(x.cite.page).toBe(1); });
  it('drops one whose source is made up', () => expect(sound(l, 'quiz', [raw({ quote: 'words that are nowhere on the page' })], at(), false)).toEqual([]));
  it('drops one with two options that are the same, too few options, no such answer or no reason', () => expect(sound(l, 'quiz', [raw({ options: ['a', 'A', 'b'] }), raw({ options: ['a', 'b'] }), raw({ answer: 3 }), raw({ answer: -1 }), raw({ back: ' ' }), raw({ ask: '' })], at(), false)).toEqual([]));
  it('asks nothing twice', () => expect(sound(l, 'cards', [raw(), raw({ ask: 'what does friction do?' })], at(), false)).toHaveLength(1));
  it('works on a page after the server’s limit, but only with words that stand there', () => {
    const far = at({ page: 57, text: 'Heat always moves from the warm body to the cold body.' });
    const [x] = sound(l, 'quiz', [raw({ source: 'none', quote: 'moves from the warm body to the cold' })], far, false);
    expect(x.cite).toMatchObject({ page: 57, quote: 'moves from the warm body to the cold' });
    expect(sound(l, 'quiz', [raw({ source: 'none', quote: 'made up words about something else' })], far, false)).toEqual([]);
  });
  it('shuffles without losing the right answer', () => { const [x] = sound(l, 'quiz', [raw()], at(), false); for (let i = 0; i < 20; i++) { const y = mixed(x); expect(y.options[y.answer]).toBe('Holds'); } });
});

describe('what the questions are about', () => {
  it('is this page, what was read, or everything', () => {
    expect(chosen(l, 'page', at({ page: 2 }))).toContain('apple'); expect(chosen(l, 'page', at({ page: 2 }))).not.toContain('friction');
    expect(chosen(l, 'read', at({ page: 1, read: [1] }))).not.toContain('apple'); expect(chosen(l, 'all', at())).toContain('apple');
  });
  it('is what the browser found when the server never read the page, and nothing on an empty one', () => { expect(chosen(l, 'page', at({ page: 57, text: 'Only here.' }))).toBe('Only here.'); expect(chosen(l, 'page', at({ page: 57 }))).toBe(''); });
  it('takes in the page they are on, even when the server never read it', () => { const t = chosen(l, 'read', at({ page: 57, read: [1, 57], text: 'Only here.' })); expect(t).toContain('friction'); expect(t).toContain('Only here.'); });
  it('reads every part of a video that a long selection touches', () => { const v = film(), n = (until?: number) => parts(v.sources).filter((p) => isHere(p, at({ page: undefined, time: 5, ...(until ? { until } : {}) }))).length; expect(n()).toBe(1); expect(n(170)).toBeGreaterThan(1); });
  it('never goes past where a video was watched', () => { const v = film(); expect(chosen(v, 'read', at({ page: undefined, time: 85 }))).not.toContain('moment 17'); expect(parts(v.sources).filter((p) => isHere(p, at({ page: undefined, time: 85 })))).toHaveLength(1); });
});

describe('finding the passage', () => {
  const long = book(Array.from({ length: 30 }, (_, i) => `${i === 20 ? 'Photosynthesis happens in leaves. ' : ''}${`Filler number ${i} about other things. `.repeat(40)}`));
  it('reads a short text whole', async () => expect(await material(l, at(), 'why')).toContain('apple'));
  it('falls back to shared words when the embeddings are down, and keeps their own page', async () => {
    vi.stubGlobal('fetch', async () => new Response('no', { status: 400 })); vi.spyOn(console, 'error').mockImplementation(() => {});
    const t = await material(long, at({ page: 3 }), 'what is photosynthesis'); expect(t).toContain('Photosynthesis'); expect(t).toContain('Filler number 2 '); expect(t.length).toBeLessThan(17_000);
  });
});

describe('page numbers', () => {
  const two = book(['One.', 'Two.', 'Three.']); two.sources[0].pages.forEach((p, i) => { p.label = String(49 + i); }); two.sources[0].totalPages = 10; two.sources.push({ ...book(['Second file.']).sources[0], id: 's2', name: 'more.pdf' });
  it('are the ones on the screen for the teacher who sits beside them', async () => { const t = await material(two, at(), 'x'); expect(t).toContain('book.pdf, page 2 ---'); expect(t).not.toContain('page 50'); expect(t).toContain('more.pdf, page 11 ---'); expect(pageOnScreen(two.sources, 's2', 1)).toBe(11); });
  it('are the printed ones for the lesson that goes on from there', () => { expect(place(two.sources, 2)).toBe('page 50 of book.pdf'); expect(place(two.sources, 11)).toBe('page 1 of more.pdf'); expect(place(two.sources, 7)).toBe('page 51 of book.pdf'); expect(place(two.sources, 99)).toBe('page 99'); });
});

describe('small things', () => {
  it('cuts long text where a sentence ends and loses nothing', () => { const t = 'This is a sentence. '.repeat(120).trim(), p = pieces(t); expect(p.every((x) => x.length <= 950 && x.endsWith('.'))).toBe(true); expect(p.join(' ')).toBe(t); expect(pieces('x'.repeat(2000)).join('')).toHaveLength(2000); expect(pieces('  ')).toEqual([]); });
  it('compares directions', () => { expect(alike([1, 0], [1, 0])).toBe(1); expect(alike([1, 0], [0, 1])).toBe(0); });
  it('makes what the browser sends safe', () => {
    expect(spotIn({ source: '../x', page: -4, time: 'soon', read: ['1', 'x', 2], line: 7 }, l)).toEqual({ source: 's1', line: '7', read: [1, 2] });
    expect(spotIn(null, l)).toEqual({ source: 's1', read: [] }); expect(spotIn({ line: 'x'.repeat(5000) }, l).line).toHaveLength(LONGEST);
  });
});

describe('3D models and the language, while reading by oneself', () => {
  const heart = ['The heart is a muscle that pumps blood around the body.', 'The left ventricle has the thickest wall in the heart.', 'Paper is made from wood in a large mill near here.'];
  it('takes the model a page is mostly about, not one named in passing', () => {
    expect(mostly(heart.join('\n'))?.id).toBe('heart'); expect(mostly([heart[0], ...Array(9).fill(heart[2])].join('\n'))).toBeNull(); expect(mostly('')).toBeNull();
  });
  it('gives a question the model only when it has something to show, and names nothing before the answer', () => {
    const one = (shows?: string[], kind: 'quiz' | 'cards' = 'quiz') => sound(l, kind, [raw({ shows })], at(), false, BODIES.heart)[0].visual as any;
    expect(one(['lv', 'lv open=100']).shows.map((x: any) => x.part)).toEqual(['', 'lv']); expect(one([])).toBeUndefined(); expect(one()).toBeUndefined(); expect(one(['whole', 'nothing such'])).toBeUndefined(); expect(one(['whole', 'lv'], 'cards')).toBeUndefined();
    expect(sound(l, 'quiz', [raw({ shows: ['whole', 'lv'] })], at(), false)[0].visual).toBeUndefined();
  });
});
