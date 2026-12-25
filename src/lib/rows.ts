import type { Block, Box } from '../../shared/types.ts';

/** Text lines of a block, top and bottom as a share of the page. `ink[i]` says whether row i of the block has anything dark in it. */
export function linesIn(ink: boolean[], [, top, , bottom]: Box): [number, number][] {
  const out: [number, number][] = [], at = (i: number) => top + (i / ink.length) * (bottom - top);
  for (let i = 0; i < ink.length; i++) {
    if (!ink[i]) continue;
    const from = i;
    while (i < ink.length && ink[i]) i++;
    const last = out.at(-1);
    // A lowered or raised letter just off its line belongs to it.
    if (last && at(from) - last[1] < 0.0012) last[1] = at(i); else out.push([at(from), at(i)]);
  }
  // A sliver of the line above or below isn't a line.
  const mid = out.map(([a, b]) => b - a).sort((a, b) => a - b)[out.length >> 1] ?? 0;
  return out.filter(([a, b]) => b - a >= mid * 0.5);
}

export const isText = (b: Block) => !/^(image|chart|diagram|photograph|table)|caption|title|head|foot|page/.test(b.tag);
/** The most of a page that is enlarged beside a slide, about four lines. */
const TALL = 0.075;

/** What to show of the page: `lens` is a few whole lines to enlarge, `line` is one line for a narrow screen. */
export function quote(blocks: { box: Box; lines: [number, number][] }[]): { lens: Box; line: Box } | null {
  const all = blocks.filter((b) => b.lines.length);
  if (!all.length) return null;
  const cut = (b: Box, from: number, to: number): Box => [b[0], from, b[2], to], tall = (x: (typeof all)[0]) => x.lines.at(-1)![1] - x.lines[0][0];
  // Something that can be shown whole says more than the start of a long paragraph.
  const a = all.find((x) => tall(x) <= TALL) ?? all[0], one = all.find((x) => x.lines.length === 1) ?? a, top = a.lines[0][0];
  const last = a.lines.filter(([, y]) => y - top <= TALL).at(-1) ?? a.lines[0];
  return { lens: cut(a.box, top, last[1]), line: cut(one.box, ...one.lines[0]) };
}
