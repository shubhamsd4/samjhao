import type { Block, Box } from '../../shared/types.ts';

/** A piece of text as the PDF gives it, in shares of the page: `y` is the top of the letters. */
export interface Bit { text: string; x: number; y: number; w: number; h: number }
/** One sentence that can be chosen. It lies on one or more lines, so it has a box for each. */
export interface Sentence { text: string; boxes: Box[]; /** Its words, each with its own place. A scanned page has none. */ words?: Word[] }
export interface Word { text: string; boxes: Box[] }
/** A word on a page: which sentence, and which word of it. */
export interface Spot { s: number; w: number }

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
      const whole = text.slice(from, to).replace(/\s+/g, ' ').trim();
      if (!/[\p{L}\p{N}]/u.test(whole)) continue;
      const boxed = (a: number, b: number): Box[] => {
        const boxes = new Map<number, Box>();
        for (let k = a; k < b; k++) {
          const c = chars[k];
          if (c.row < 0 || /\s/.test(text[k])) continue;
          const r = group[c.row], had = boxes.get(c.row);
          boxes.set(c.row, had ? [Math.min(had[0], c.x1), had[1], Math.max(had[2], c.x2), had[3]] : [c.x1, r.y, c.x2, r.y + r.h]);
        }
        return [...boxes.values()];
      };
      out.push({ text: whole, boxes: boxed(from, to), words: [...text.slice(from, to).matchAll(/\S+/g)].map((m) => ({ text: m[0], boxes: boxed(from + m.index, from + m.index + m[0].length) })) });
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
const wordsOf = (s: Sentence): Word[] => (s.words?.length ? s.words : [s]);
/** The word nearest to a point, however far away: somebody who pulls past the end of a line means its last word. */
export function wordAt(list: Sentence[], x: number, y: number, ratio = 1.414): Spot | null {
  let best: Spot | null = null, near = Infinity;
  // The line counts for more than the place on it, so the space beside a short line belongs to that line.
  list.forEach((s, i) => wordsOf(s).forEach((o, w) => o.boxes.forEach(([x1, y1, x2, y2]) => { const dx = Math.max(x1 - x, 0, x - x2), dy = Math.max(y1 - y, 0, y - y2) * ratio, d = dx + dy * 4; if (d < near) { near = d; best = { s: i, w }; } })));
  return best;
}
/** Words that follow each other on a line get one box, so that the spaces between them are marked too. */
const joined = (boxes: Box[]) => boxes.reduce<Box[]>((all, b) => { const p = all.at(-1); if (p && p[1] === b[1] && p[3] === b[3] && b[0] >= p[0] && b[0] - p[2] < (b[3] - b[1]) * 3) all[all.length - 1] = [p[0], p[1], Math.max(p[2], b[2]), p[3]]; else all.push(b); return all; }, []);
export interface Span { from: number; to: number; /** The first word in the first sentence, and the last in the last. */ a: number; b: number; text: string; boxes: Box[] }
/** Everything from one word to another, as much as fits in `most` letters, counted from where they began to pull. */
export function between(list: Sentence[], start: Spot, end: Spot, most: number): Span {
  const all = list.flatMap((x, s) => wordsOf(x).map((o, w) => ({ ...o, s, w }))), find = (p: Spot) => all.findIndex((o) => o.s === p.s && o.w === p.w), i = find(start), j = find(end), by = j < i ? -1 : 1;
  let k = i, n = all[i].text.length;
  while (k !== j && n + 1 + all[k + by].text.length <= most) { k += by; n += 1 + all[k].text.length; }
  const some = all.slice(Math.min(i, k), Math.max(i, k) + 1), first = some[0], last = some.at(-1)!;
  return { from: first.s, to: last.s, a: first.w, b: last.w, text: some.map((o) => o.text).join(' ').slice(0, most), boxes: joined(some.flatMap((o) => o.boxes)) };
}
/** One whole sentence. */
export const whole = (list: Sentence[], i: number, most: number) => between(list, { s: i, w: 0 }, { s: i, w: wordsOf(list[i]).length - 1 }, most);

/** What they pulled over in a transcript: from letter `a` of line `from` to letter `b` of line `to`. Half words are made whole. */
export function spoken(lines: { text: string; start: number; end: number }[], from: number, a: number, to: number, b: number, most: number) {
  const got: { i: number; a: number; b: number; text: string }[] = [];
  let left = most;
  for (let i = from; i <= to && left > 0; i++) {
    const t = lines[i].text;
    let x = i === from ? a : 0, y = i === to ? b : t.length;
    while (x < y && /\s/.test(t[x])) x++;
    while (y > x && /\s/.test(t[y - 1])) y--;
    if (x >= y) continue;
    while (x > 0 && !/\s/.test(t[x - 1])) x--;
    while (y < t.length && !/\s/.test(t[y])) y++;
    if (y - x > left) { y = x + left; while (y > x && y < t.length && !/\s/.test(t[y])) y--; }
    if (y <= x) break;
    got.push({ i, a: x, b: y, text: t.slice(x, y).trim() }); left -= y - x + 1;
  }
  const first = got[0], last = got.at(-1);
  return first && last ? { page: 0, time: lines[first.i].start, until: lines[last.i].end, from: first.i, to: last.i, a: first.a, b: last.b, text: got.map((g) => g.text).join(' '), boxes: [] as Box[] } : null;
}
/** What is left of the boxes they chose when some of it is marked in another colour. Two colours on one place would make a third. */
export const outside = (boxes: Box[], marked: Box[]) => marked.reduce<Box[]>((left, m) => left.flatMap((b): Box[] => {
  const y = (b[1] + b[3]) / 2;
  if (y <= m[1] || y >= m[3] || m[2] <= b[0] || m[0] >= b[2]) return [b];
  return ([[b[0], b[1], m[0], b[3]], [m[2], b[1], b[2], b[3]]] as Box[]).filter((x) => x[2] - x[0] > 0.004);
}), boxes);
/** The boxes of the sentences that a quote is from, or null when it isn't in them. */
export function quoted(list: Sentence[], quote: string): Box[] | null {
  const q = letters(quote);
  if (q.length < 6) return null;
  let all = '';
  const ends = list.map((s) => (all += letters(s.text)).length), i = all.indexOf(q);
  if (i < 0) return null;
  return list.filter((_, k) => (ends[k - 1] ?? 0) < i + q.length && ends[k] > i).flatMap((s) => s.boxes);
}
