import type { Block, Box } from '../../shared/types.ts';

/** A piece of text as the PDF gives it, in shares of the page: `y` is the top of the letters. */
export interface Bit { text: string; x: number; y: number; w: number; h: number }
/** One sentence that can be chosen. It lies on one or more lines, so it has a box for each. */
export interface Sentence { text: string; boxes: Box[] }

interface Row { bits: Bit[]; x1: number; x2: number; y: number; h: number }
/** Pieces that follow each other at the same height are one line. The order of the file is kept, so columns don't get mixed. */
function rows(bits: Bit[], ratio: number): Row[] {
  const out: Row[] = [];
  for (const b of bits) {
    if (!b.text.trim() && !out.length) continue;
    const r = out.at(-1), h = r && Math.max(r.h, b.h);
    // Raised and lowered letters belong to their line.
    if (r && h && Math.abs(b.y + b.h / 2 - r.y - r.h / 2) < h * 0.6 && b.x > r.x2 - h * ratio && b.x - r.x2 < h * ratio * 2.5) { r.bits.push(b); r.x2 = Math.max(r.x2, b.x + b.w); if (b.h > r.h * 1.05) { r.h = b.h; r.y = b.y; } } else if (b.text.trim()) out.push({ bits: [b], x1: b.x, x2: b.x + b.w, y: b.y, h: b.h });
  }
  return out;
}
const SHORT = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|viz|cf|fig|figs|eq|no|vol|pp?|dr|mr|mrs|ms|prof|st|ch|sec|approx|[A-Z])\.$/i, LIST = /^\s*(?:\(?[a-z0-9]{1,3}[.)]|[ivx]+[.)]|[•▪●–—-])$/i;
/** Where one sentence ends and the next begins. A dot in "Fig. 2" or "3.5" ends nothing. */
export function cut(text: string): [number, number][] {
  const out: [number, number][] = [];
  let from = 0;
  for (const m of text.matchAll(/[.?!।॥]+["”’')\]]*(?=\s)|[।॥]/gu)) {
    const to = m.index + m[0].length, before = text.slice(from, to), next = text.slice(to).trimStart()[0];
    if (to <= from || (/^\./.test(m[0]) && (SHORT.test(before) || LIST.test(before))) || (next && /[\p{Ll}]/u.test(next))) continue;
    out.push([from, to]); from = to;
  }
  if (text.slice(from).trim()) out.push([from, text.length]);
  return out;
}

const breadth = (c: string) => (/[iljtfI.,;:'’|!()\[\]\s-]/.test(c) ? 0.55 : /[mwMW@%—]/.test(c) ? 1.6 : /[A-Z0-9]/.test(c) ? 1.2 : /\p{M}/u.test(c) ? 0.3 : 1);
/** `ratio`: how much taller than wide the page is, because the boxes are shares of each. */
export function sentences(bits: Bit[], ratio = 1.414): Sentence[] {
  const out: Sentence[] = [];
  let group: Row[] = [];
  const flush = () => {
    const chars: { row: number; x1: number; x2: number }[] = [];
    let text = '';
    group.forEach((r, i) => {
      if (text) { if (/\p{L}-$/u.test(text) && /^\p{Ll}/u.test(r.bits[0].text)) { text = text.slice(0, -1); chars.pop(); } else if (!/\s$/.test(text)) { text += ' '; chars.push({ row: -1, x1: 0, x2: 0 }); } }
      let end = r.bits[0].x;
      for (const b of r.bits) {
        if (b.x - end > r.h * ratio * 0.15 && text && !/\s$/.test(text) && !/^\s/.test(b.text)) { text += ' '; chars.push({ row: -1, x1: 0, x2: 0 }); }
        // Only the width of the whole piece is known, so an "i" is taken as narrow and an "m" as wide.
        const wide = [...Array(b.text.length)].map((_, k) => breadth(b.text[k])), all = wide.reduce((x, y) => x + y, 0) || 1;
        for (let k = 0, x = b.x; k < b.text.length; k++) chars.push({ row: i, x1: x, x2: (x += (b.w * wide[k]) / all) });
        text += b.text; end = b.x + b.w;
      }
    });
    for (const [from, to] of cut(text)) {
      const words = text.slice(from, to).replace(/\s+/g, ' ').trim(), boxes = new Map<number, Box>();
      if (!/[\p{L}\p{N}]/u.test(words)) continue;
      for (let k = from; k < to; k++) {
        const c = chars[k];
        if (c.row < 0 || /\s/.test(text[k])) continue;
        const r = group[c.row], had = boxes.get(c.row);
        boxes.set(c.row, had ? [Math.min(had[0], c.x1), had[1], Math.max(had[2], c.x2), had[3]] : [c.x1, r.y, c.x2, r.y + r.h]);
      }
      out.push({ text: words, boxes: [...boxes.values()] });
    }
    group = [];
  };
  for (const r of rows(bits, ratio)) {
    const p = group.at(-1), down = p ? r.y - p.y : 0;
    // A new paragraph: another size of letters, a gap, another column, or a line that ended early.
    if (p && (Math.abs(p.h - r.h) > Math.max(p.h, r.h) * 0.18 || down <= 0 || down > Math.max(p.h, r.h) * 1.95 || r.x1 > p.x2 || r.x2 < p.x1 || LIST.test(r.bits[0].text.trim().split(/\s/)[0]))) flush();
    group.push(r);
  }
  if (group.length) flush();
  return out;
}

/** A scanned page has no text in the file. There the boxes that Sarvam's reading found are used, a paragraph at a time. */
export const fromBlocks = (blocks: Block[]): Sentence[] => blocks.filter((b) => b.text.trim()).map((b) => ({ text: b.text.replace(/\s+/g, ' ').trim(), boxes: [b.box] }));

/** The sentence under a point, or the nearest one within a finger's width. */
export function at(list: Sentence[], x: number, y: number, ratio = 1.414): number {
  let best = -1, near = 0.018;
  list.forEach((s, i) => s.boxes.forEach(([x1, y1, x2, y2]) => { const dx = Math.max(x1 - x, 0, x - x2), dy = Math.max(y1 - y, 0, y - y2) * ratio, d = Math.hypot(dx, dy); if (d < near) { near = d; best = i; } }));
  return best;
}

const PLAIN = new Set('about above after again against because before being below between could during every first further having however itself might never other should since still their there these thing things those through under until using where which while whose would example figure chapter section answer question following called different another'.split(' '));
/** Words worth telling the speech recogniser: names, and the long words this page keeps using. */
export function terms(text: string, most = 50): string[] {
  const n = new Map<string, { word: string; n: number }>();
  for (const m of text.matchAll(/(^|[.?!]\s+)?([\p{L}][\p{L}\p{M}’'-]{2,})/gu)) {
    const w = m[2].replace(/[’']s$/, ''), name = m[1] === undefined && /^\p{Lu}/u.test(w), key = w.toLowerCase();
    if (PLAIN.has(key) || (!name && w.length < 7)) continue;
    const had = n.get(key); n.set(key, { word: had?.word ?? w, n: (had?.n ?? 0) + (name ? 2 : 1) });
  }
  return [...n.values()].sort((a, b) => b.n - a.n).slice(0, most).map((x) => x.word);
}
/** Some files have letters that no program can read, often in Hindi: they look right but come out with holes. */
export const broken = (bits: Bit[]) => { const all = bits.map((b) => b.text).join(''), bad = all.match(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\ufffd\ue000-\uf8ff]/g)?.length ?? 0; return bad > Math.max(2, all.length * 0.01); };
const letters = (s: string) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
/** The sentences from one to another, as many as fit in `most` letters, counted from where they began to pull. */
export function between(list: Sentence[], a: number, b: number, most: number): { from: number; to: number; text: string; boxes: Box[] } {
  const by = b < a ? -1 : 1;
  let end = a, n = list[a].text.length;
  while (end !== b && n + 1 + list[end + by].text.length <= most) { end += by; n += 1 + list[end].text.length; }
  const from = Math.min(a, end), to = Math.max(a, end), some = list.slice(from, to + 1);
  return { from, to, text: some.map((x) => x.text).join(' ').slice(0, most), boxes: some.flatMap((x) => x.boxes) };
}
/** What is left of the boxes they chose when some of it is marked in another colour. Two colours on one line would make a third. */
export const outside = (boxes: Box[], marked: Box[]) => boxes.filter((b) => { const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; return !marked.some((m) => x > m[0] && x < m[2] && y > m[1] && y < m[3]); });
/** The boxes of the sentences that a quote is from, or null when it isn't in them. */
export function quoted(list: Sentence[], quote: string): Box[] | null {
  const q = letters(quote);
  if (q.length < 6) return null;
  let all = '';
  const ends = list.map((s) => (all += letters(s.text)).length), i = all.indexOf(q);
  if (i < 0) return null;
  return list.filter((_, k) => (ends[k - 1] ?? 0) < i + q.length && ends[k] > i).flatMap((s) => s.boxes);
}
