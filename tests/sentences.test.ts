import { describe, expect, it } from 'vitest';
import { at, between, cut, outside, quoted, sentences, spoken, terms, whole, wordAt, type Bit } from '../src/lib/sentences.ts';

const row = (text: string, y: number, x = 0.1, h = 0.02): Bit => ({ text, x, y, w: text.length * 0.008, h });
const texts = (s: string) => cut(s).map(([a, b]) => s.slice(a, b).trim());

describe('sentences on a page', () => {
  it('ends a sentence at its end, and not in the middle', () => {
    expect(texts('See Fig. 2 for this. It is 3.5 m long. Is it? Yes!')).toEqual(['See Fig. 2 for this.', 'It is 3.5 m long.', 'Is it?', 'Yes!']);
    expect(texts('Force, i.e. a push, moves it. Then it stops')).toEqual(['Force, i.e. a push, moves it.', 'Then it stops']);
    expect(texts('घर्षण गति का विरोध करता है। यह सतह पर निर्भर है।')).toEqual(['घर्षण गति का विरोध करता है।', 'यह सतह पर निर्भर है।']);
  });
  it('joins a sentence over two lines, with a box on each', () => {
    const s = sentences([row('Friction acts here. It stops the', 0.1), row('box from sliding. The end.', 0.13)]);
    expect(s.map((x) => x.text)).toEqual(['Friction acts here.', 'It stops the box from sliding.', 'The end.']);
    expect(s[1].boxes).toHaveLength(2);
    expect(s[1].boxes[0][0]).toBeGreaterThan(s[0].boxes[0][2]);
    expect(s[1].boxes[1][0]).toBeCloseTo(0.1);
  });
  it('puts a word that was cut at the end of a line together again', () => {
    expect(sentences([row('This is re-', 0.1), row('fraction of light.', 0.13)])[0].text).toBe('This is refraction of light.');
  });
  it('keeps a heading, a new paragraph and another column apart', () => {
    const s = sentences([row('Heading', 0.05, 0.1, 0.035), row('First part', 0.1), row('goes on', 0.13), row('Second part', 0.2), row('Other column', 0.1, 0.6)]);
    expect(s.map((x) => x.text)).toEqual(['Heading', 'First part goes on', 'Second part', 'Other column']);
  });
  it('keeps a raised letter in its line', () => {
    const s = sentences([{ text: 'E = mc', x: 0.1, y: 0.1, w: 0.05, h: 0.02 }, { text: '2', x: 0.151, y: 0.096, w: 0.006, h: 0.012 }, { text: ' is known.', x: 0.158, y: 0.1, w: 0.08, h: 0.02 }]);
    expect(s).toHaveLength(1); expect(s[0].text).toBe('E = mc2 is known.');
  });
  it('finds the sentence under a finger, and none far away', () => {
    const s = sentences([row('First one here.', 0.1), row('Second one here.', 0.3)]);
    expect(at(s, 0.12, 0.11)).toBe(0); expect(at(s, 0.12, 0.325)).toBe(1); expect(at(s, 0.9, 0.7)).toBe(-1);
  });
  it('keeps all they chose marked around the line an answer comes from', () => {
    const s = sentences([row('One stands here.', 0.1), row('Two stands here.', 0.125), row('Three stands here.', 0.15)]), all = between(s, { s: 0, w: 0 }, { s: 2, w: 2 }, 4000), lit = quoted(s, 'Two stands here.')!;
    expect(all.boxes).toHaveLength(3); expect(outside(all.boxes, lit)).toEqual([...s[0].boxes, ...s[2].boxes]); expect(outside(all.boxes, [])).toEqual(all.boxes);
  });
  it('marks no more than is sent, from where they began', () => {
    const s = sentences([row('One stands here.', 0.1), row('Two stands here.', 0.2), row('Three stands here.', 0.3)]);
    expect(between(s, { s: 0, w: 0 }, { s: 2, w: 2 }, 35)).toMatchObject({ from: 0, to: 1, text: 'One stands here. Two stands here.' }); expect(between(s, { s: 2, w: 2 }, { s: 0, w: 0 }, 36)).toMatchObject({ from: 1, to: 2, text: 'Two stands here. Three stands here.' }); expect(whole(s, 1, 5)).toMatchObject({ from: 1, to: 1, text: 'Two' });
  });
  it('takes exactly the words they pull over, in either direction', () => {
    const s = sentences([row('One stands here. Two stands', 0.1), row('here too. Three.', 0.13)]), a = wordAt(s, 0.15, 0.11)!, b = wordAt(s, 0.12, 0.14)!, got = between(s, a, b, 4000);
    expect(got.text).toBe('stands here. Two stands here'); expect(between(s, b, a, 4000)).toEqual(got); expect(got).toMatchObject({ from: 0, a: 1, to: 1, b: 2 });
    expect(got.boxes).toHaveLength(2); expect(got.boxes[0][0]).toBeGreaterThan(0.12); expect(got.boxes[1][2]).toBeLessThan(0.15);
    expect(wordAt(s, 0.95, 0.11)).toEqual({ s: 1, w: 1 });
  });
  it('leaves the rest of a line marked beside the source', () => {
    const left = outside([[0.1, 0.1, 0.9, 0.12]], [[0.3, 0.1, 0.5, 0.12]]);
    expect(left).toEqual([[0.1, 0.1, 0.3, 0.12], [0.5, 0.1, 0.9, 0.12]]);
  });
  it('takes any piece of a transcript, with whole words', () => {
    const l = [{ text: 'Horses were strong.', start: 0, end: 10 }, { text: 'But steam is stronger.', start: 10, end: 28 }, { text: 'So engines won.', start: 28, end: 40 }];
    expect(spoken(l, 0, 9, 1, 6, 4000)).toMatchObject({ from: 0, a: 7, to: 1, b: 9, text: 'were strong. But steam', time: 0, until: 28 });
    expect(spoken(l, 1, 6, 1, 7, 4000)).toMatchObject({ text: 'steam', time: 10 });
    expect(spoken(l, 0, 19, 2, 0, 4000)).toMatchObject({ from: 1, to: 1, text: 'But steam is stronger.' });
    expect(spoken(l, 0, 19, 0, 19, 4000)).toBeNull(); expect(spoken(l, 0, 0, 2, 15, 30)!.text).toBe('Horses were strong. But steam');
  });
  it('picks names and long words to listen for', () => {
    const t = terms('The law of Snell is about refraction. Because refraction bends light, Snell measured it.');
    expect(t).toContain('Snell'); expect(t).toContain('refraction'); expect(t).not.toContain('Because');
  });
});
