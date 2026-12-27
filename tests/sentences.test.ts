import { describe, expect, it } from 'vitest';
import { at, between, cut, outside, quoted, sentences, terms, type Bit } from '../src/lib/sentences.ts';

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
    const s = sentences([row('One stands here.', 0.1), row('Two stands here.', 0.125), row('Three stands here.', 0.15)]), all = between(s, 0, 2, 4000), lit = quoted(s, 'Two stands here.')!;
    expect(all.boxes).toHaveLength(3); expect(outside(all.boxes, lit)).toEqual([...s[0].boxes, ...s[2].boxes]); expect(outside(all.boxes, [])).toEqual(all.boxes);
  });
  it('marks no more than is sent, from where they began', () => {
    const s = sentences([row('One stands here.', 0.1), row('Two stands here.', 0.2), row('Three stands here.', 0.3)]);
    expect(between(s, 0, 2, 35)).toMatchObject({ from: 0, to: 1, text: 'One stands here. Two stands here.' }); expect(between(s, 2, 0, 36)).toMatchObject({ from: 1, to: 2 }); expect(between(s, 1, 1, 5)).toMatchObject({ from: 1, to: 1, text: 'Two s' });
  });
  it('picks names and long words to listen for', () => {
    const t = terms('The law of Snell is about refraction. Because refraction bends light, Snell measured it.');
    expect(t).toContain('Snell'); expect(t).toContain('refraction'); expect(t).not.toContain('Because');
  });
});
