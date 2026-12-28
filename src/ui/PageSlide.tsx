import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { paint, type Files } from '../lib/pdf.ts';
import { fill, words } from '../lib/words.ts';
import type { Block, Box, Cite, Lesson, Page } from '../../shared/types.ts';

export function useSize() {
  const ref = useRef<HTMLDivElement>(null), [size, set] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current!, see = () => set({ w: el.clientWidth, h: el.clientHeight });
    see();
    const o = new ResizeObserver(see);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, size] as const;
}
const FIG = /^(image|chart|diagram|photograph|table|formula)/;
export const pageOf = (l: Lesson, c: Cite): Page | undefined => l.sources.find((s) => s.id === c.sourceId)?.pages.find((p) => p.num === c.page);

/** A picture and its caption stay one piece. */
function pieces(blocks: Block[]) {
  const out: { ids: string[]; box: Box; fig: boolean }[] = [];
  for (const b of blocks) {
    const last = out.at(-1);
    if (last?.fig && /caption/.test(b.tag)) { last.ids.push(b.id); last.box = join(last.box, b.box); } else out.push({ ids: [b.id], box: b.box, fig: FIG.test(b.tag) });
  }
  return out;
}
const join = (a: Box, b: Box): Box => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
const pad = ([a, b, c, d]: Box): Box => [Math.max(0, a - 0.012), Math.max(0, b - 0.006), Math.min(1, c + 0.012), Math.min(1, d + 0.006)];

/** The real page, cut to the parts being taught, with the part being talked about lit up. */
export function PageSlide({ lesson, cite, focus, files }: { lesson: Lesson; cite: Cite; focus: string[]; files: Files }) {
  const [ref, { w, h }] = useSize(), page = pageOf(lesson, cite);
  if (!page) return <div ref={ref} />;
  const all = pieces(page.blocks.filter((b) => cite.blocks.includes(b.id))), words = all.filter((p) => !p.fig), figs = all.filter((p) => p.fig);
  const big = figs.filter((f) => f.box[3] - f.box[1] > 0.06), side = words.length > 0 && big.length > 0 && w > 760;
  const ways = side ? [[all], [all.filter((p) => !big.includes(p)), big]] : [[all]];
  // Lines in one column share a left edge and a width, so the text keeps its real shape.
  const lay = (cols: typeof ways[0]) => cols.map((c) => { const x: [number, number] = [Math.min(...c.map((p) => p.box[0])), Math.max(...c.map((p) => p.box[2]))]; const rows = c.map((p) => ({ ...p, box: pad([x[0], p.box[1], x[1], p.box[3]]) })); return { rows, wide: rows[0].box[2] - rows[0].box[0], tall: rows.reduce((n, r) => n + (r.box[3] - r.box[1]) * page.ratio, 0) }; });
  const gap = 22;
  // Of the possible layouts, the one that makes the words largest wins.
  const { laid, widths } = ways.map((cols) => {
    const laid = lay(cols), room = cols.length > 1 ? (w - Math.min(64, Math.max(24, w * 0.04))) / 2 : w;
    const widths = laid.map((c) => Math.max(0, Math.min(room, ((h - gap * (c.rows.length - 1) - 8) * c.wide) / c.tall, c.wide * 2100)));
    return { laid, widths, scale: Math.min(...laid.map((c, k) => widths[k] / c.wide)) };
  }).reduce((a, b) => (b.scale > a.scale ? b : a));
  return (
    <div ref={ref} className={focus.length ? 'pageslide some' : 'pageslide'}>
      {w > 0 && laid.map((c, k) => (
        <div className="col" key={k} style={{ width: widths[k], gap }}>
          {c.rows.map((p) => <Crop key={p.ids[0]} files={files} cite={cite} box={p.box} width={widths[k]} ratio={page.ratio} fig={p.fig} lit={p.ids.some((i) => focus.includes(i))} label={page.blocks.filter((b) => p.ids.includes(b.id)).map((b) => b.text).join(' ')} />)}
        </div>
      ))}
    </div>
  );
}

function Crop({ files, cite, box, width, ratio, fig, lit, label }: { files: Files; cite: Cite; box: Box; width: number; ratio: number; fig: boolean; lit: boolean; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null), key = box.join();
  useEffect(() => { let on = true; files.sheet(cite.sourceId, cite.page!).then((s) => { if (on && ref.current && width > 0) paint(ref.current, s, box, width); }, () => {}); return () => { on = false; }; }, [files, cite.sourceId, cite.page, key, width]);
  return <div className={`crop${lit ? ' lit' : ''}${fig ? ' fig' : ''}`} style={{ width, height: (width * (box[3] - box[1]) * ratio) / (box[2] - box[0]) }}><i /><canvas ref={ref} role="img" aria-label={label} /></div>;
}

/** The whole page, as it is in the file. */
export function WholePage({ lesson, cite, files }: { lesson: Lesson; cite: Cite; files: Files }) {
  const [ref, { w, h }] = useSize(), page = pageOf(lesson, cite), canvas = useRef<HTMLCanvasElement>(null), scroller = useRef<HTMLDivElement>(null);
  const boxes = page?.blocks.filter((b) => cite.blocks.includes(b.id)).map((b) => pad(b.box)) ?? [];
  // Wide enough to read; it scrolls to the marked lines when it doesn't fit.
  // On a phone one column fills the screen, because a whole page would be too small to read.
  const first = boxes[0], fit = Math.min(w, Math.max(900, h / (page?.ratio ?? 1.4))), width = w < 600 && first ? Math.max(w, Math.min(w * 2.4, w / (first[2] - first[0] + 0.02))) : fit;
  useEffect(() => { let on = true; if (page && width) files.sheet(cite.sourceId, page.num).then((s) => { if (on && canvas.current) { paint(canvas.current, s, [0, 0, 1, 1], width); canvas.current.style.width = width + 'px'; } }, () => {}); return () => { on = false; }; }, [files, page, width]);
  useEffect(() => { if (boxes.length && scroller.current && page) scroller.current.scrollTop = ((boxes[0][1] + boxes[0][3]) / 2) * width * page.ratio - h / 2; if (first && scroller.current) scroller.current.scrollLeft = (first[0] - 0.01) * width; }, [width, h, cite]);
  return <div ref={ref}><div ref={scroller} style={{ height: h, overflow: 'auto' }}><div className="whole"><div style={{ width, height: width * (page?.ratio ?? 1.4) }}>{boxes.map((b, i) => <i key={i} style={{ left: `${b[0] * 100}%`, top: `${b[1] * 100}%`, width: `${(b[2] - b[0]) * 100}%`, height: `${(b[3] - b[1]) * 100}%` }} />)}<canvas ref={canvas} role="img" aria-label={fill(words(lesson.lang).pageOf, { n: cite.label, name: cite.name })} /></div></div></div></div>;
}

/** The pages themselves are shown while they are being read. */
export function Sheets({ files, count }: { files: Files; count: number }) {
  const list = count > 1 ? Array.from({ length: Math.min(count, 4) }, (_, i) => [`s${i + 1}`, 1] as const) : [['s1', 1], ['s1', 2], ['s1', 3]] as const;
  return <div className="sheets" aria-hidden>{list.map(([s, p], i) => <Sheet key={i} files={files} source={s} page={p} turn={(i - (list.length - 1) / 2) * 4} wait={i * 0.12} />)}</div>;
}
function Sheet({ files, source, page, turn, wait }: { files: Files; source: string; page: number; turn: number; wait: number }) {
  const ref = useRef<HTMLCanvasElement>(null), [ok, set] = useState(false);
  useEffect(() => { let on = true; files.sheet(source, page, 700).then((s) => { if (on && ref.current) { paint(ref.current, s, [0, 0, 1, 1], 320); set(true); } }, () => {}); return () => { on = false; }; }, []);
  return <canvas ref={ref} style={{ '--turn': `${turn}deg`, animationDelay: `${wait}s`, ...(ok ? {} : { display: 'none' }) } as React.CSSProperties} />;
}
