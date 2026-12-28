import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { paint, type Files } from '../lib/pdf.ts';
import { isText, linesIn, quote } from '../lib/rows.ts';
import { fill, type words } from '../lib/words.ts';
import type { Box, Cite, Lesson, Page } from '../../shared/types.ts';
import { Close, Grow, Paper } from './icons.tsx';
import { pageOf, useSize, WholePage } from './PageSlide.tsx';

type T = ReturnType<typeof words>;
const narrow = matchMedia('(max-width: 1180px)');
const useNarrow = () => useSyncExternalStore((f) => { narrow.addEventListener('change', f); return () => narrow.removeEventListener('change', f); }, () => narrow.matches);

/** Which rows of a block have dark ink in them. Pale marks printed across a page don't count. */
function inkOf(sheet: HTMLCanvasElement, [x1, y1, x2, y2]: Box): boolean[] {
  const c = document.createElement('canvas'), w = (c.width = 500), h = (c.height = Math.max(1, Math.round((y2 - y1) * sheet.height * 0.5))), x = c.getContext('2d', { willReadFrequently: true })!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  x.drawImage(sheet, x1 * sheet.width, y1 * sheet.height, (x2 - x1) * sheet.width, (y2 - y1) * sheet.height, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  return Array.from({ length: h }, (_, r) => { for (let i = r * w * 4; i < (r + 1) * w * 4; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 400) return true; return false; });
}

function useQuote(files: Files, page: Page, cite: Cite) {
  const [q, set] = useState<ReturnType<typeof quote>>(null);
  useEffect(() => {
    let on = true;
    set(null);
    files.sheet(cite.sourceId, page.num).then((s) => { if (on) set(quote(page.blocks.filter((b) => cite.blocks.includes(b.id) && isText(b)).map((b) => ({ box: b.box, lines: linesIn(inkOf(s, b.box), b.box) })))); }, () => {});
    return () => { on = false; };
  }, [files, page, cite]);
  return q;
}

const PAD = 0.008;
/** A few lines of the page, marked. */
function Lines({ files, cite, ratio, box: b, width }: { files: Files; cite: Cite; ratio: number; box: Box; width: number }) {
  const ref = useRef<HTMLCanvasElement>(null), box: Box = [Math.max(0, b[0] - PAD), Math.max(0, b[1] - 0.003), Math.min(1, b[2] + PAD), Math.min(1, b[3] + 0.003)];
  useEffect(() => { let on = true; files.sheet(cite.sourceId, cite.page!).then((s) => { if (on && ref.current) paint(ref.current, s, box, width); }, () => {}); return () => { on = false; }; }, [files, cite, box.join(), width]);
  return <span className="mark"><canvas ref={ref} aria-hidden style={{ width, height: ((box[3] - box[1]) * ratio * width) / (box[2] - box[0]) }} /></span>;
}

/** Where a slide comes from in the learner's own file. The slide leads: on a wide screen the page stands faded beside it, on a smaller one it is one line under the picture. */
export function Book({ lesson, cite, files, t, hidden, open }: { lesson: Lesson; cite: Cite; files: Files; t: T; /** It would give a guess away. */ hidden: boolean; open: () => void }) {
  const page = pageOf(lesson, cite)!, q = useQuote(files, page, cite), [ref, { w, h }] = useSize(), small = useNarrow(), all = useRef<HTMLCanvasElement>(null);
  const name = `${t.openPage}. ${fill(t.onPage, { n: cite.label })}`, style = hidden ? { visibility: 'hidden' as const } : undefined;
  const width = Math.max(0, Math.min(w, (h - 56) / page.ratio)), tall = width * page.ratio;
  useEffect(() => { let on = true; if (!small && width) files.sheet(cite.sourceId, page.num, 1000).then((s) => { if (on && all.current) paint(all.current, s, [0, 0, 1, 1], width); }, () => {}); return () => { on = false; }; }, [files, cite.sourceId, page, width, small]);
  if (small) {
    const wide = q ? q.line[2] - q.line[0] + 2 * PAD : 1, high = q ? (q.line[3] - q.line[1] + 0.006) * page.ratio : 1;
    return <div ref={ref} className="book line" style={style}><button onClick={open} aria-label={name}><Paper />{q && w > 0 ? <span><Lines files={files} cite={cite} ratio={page.ratio} box={q.line} width={Math.min(w - 96, (30 / high) * wide)} /></span> : <span>{t.openPage}</span>}<Grow /></button></div>;
  }
  const lens = width + 28, lensTall = q ? ((q.lens[3] - q.lens[1] + 0.006) * page.ratio * lens) / (q.lens[2] - q.lens[0] + 2 * PAD) + 12 : 0;
  return (
    <div ref={ref} className="book" style={style}>
      {width > 0 && <button onClick={open} aria-label={name} style={{ width }}>
        <span className="faded" style={{ height: tall }}><canvas ref={all} aria-hidden /></span>
        {q && <span className="lens" style={{ width: lens, top: Math.max(0, Math.min(tall - lensTall, ((q.lens[1] + q.lens[3]) / 2) * tall - lensTall / 2)) }}><Lines files={files} cite={cite} ratio={page.ratio} box={q.lens} width={lens} /></span>}
        <span className="more">{t.openPage}<Grow /></span>
      </button>}
    </div>
  );
}

/** The page itself, in place of the slide, until the learner goes back. The teacher keeps talking. */
export function OpenPage({ lesson, cite, files, t, close }: { lesson: Lesson; cite: Cite; files: Files; t: T; close: () => void }) {
  return <div className="open-page"><div className="bar"><b>{fill(t.onPage, { n: cite.label })}</b><button onClick={close} aria-label={t.closePage} title={t.closePage}><Close /></button></div><WholePage lesson={lesson} cite={cite} files={files} /></div>;
}
