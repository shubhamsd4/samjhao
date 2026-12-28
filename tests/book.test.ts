/** The book beside a slide: which lines are shown, and drawings with a colour name where its code belongs. */
import { describe, expect, it } from 'vitest';
import { cleanSvg } from '../server/svg.ts';
import { linesIn, quote } from '../src/lib/rows.ts';
import type { Box } from '../shared/types.ts';

const ink = (s: string) => [...s].map((c) => c === '#');
const block = (top: number, n: number) => ({ box: [0.1, top, 0.5, top + n * 0.017] as Box, lines: Array.from({ length: n }, (_, i) => [top + i * 0.017, top + i * 0.017 + 0.012] as [number, number]) });

describe('lines of a page', () => {
  it('finds each line and leaves out a sliver of its neighbour', () => {
    expect(linesIn(ink('#....########....########....'), [0, 0, 1, 0.29])).toHaveLength(2);
  });
  it('keeps a lowered letter with its line', () => { expect(linesIn(ink('########.###'), [0, 0, 1, 0.012])).toHaveLength(1); });
  it('shows something whole before the start of a long paragraph', () => {
    const q = quote([block(0.1, 9), block(0.4, 2), block(0.5, 1)])!;
    expect(q.lens[1]).toBeCloseTo(0.4); expect(q.lens[3]).toBeCloseTo(0.429); expect(q.line[1]).toBeCloseTo(0.5);
  });
  it('cuts a long paragraph between lines', () => {
    const q = quote([block(0.1, 9)])!;
    expect(q.lens[3]).toBeCloseTo(0.1 + 3 * 0.017 + 0.012); expect(q.line[3]).toBeCloseTo(0.112);
  });
  it('has nothing to quote from a page of pictures', () => { expect(quote([])).toBeNull(); });
});

it('paints a colour that was written as a name', () => {
  const s = cleanSvg('<svg viewBox="0 0 860 640"><circle r="4" fill="#marigold" stroke="#17132e"/><rect fill="none" stroke="coral"/></svg>')!;
  expect(s).toContain('fill="#ffc21a"'); expect(s).toContain('stroke="#f2643d"'); expect(s).toContain('fill="none"'); expect(s).toContain('stroke="#17132e"');
});
