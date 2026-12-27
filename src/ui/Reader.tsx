import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { Box, Cite, Lesson } from '../../shared/types.ts';
import { sameChoice, type Chosen, type PageRef, type Study, type StudyState } from '../lib/study.ts';
import { paint, type Files } from '../lib/pdf.ts';
import { LONGEST } from '../../shared/study.ts';
import { at, between, broken, fromBlocks, outside, quoted, sentences, whole, wordAt, type Sentence, type Spot } from '../lib/sentences.ts';
import { BlankPage, Ghost } from './Waiting.tsx';
import { Next, Prev } from './icons.tsx';

interface Shape extends PageRef { ratio: number }
const px = (b: Box) => ({ left: `${b[0] * 100}%`, top: `${b[1] * 100}%`, width: `${(b[2] - b[0]) * 100}%`, height: `${(b[3] - b[1]) * 100}%` });
const one = (page: number, list: Sentence[], i: number): Chosen => ({ page, ...whole(list, i, LONGEST) });

/** One page. It is drawn when it comes near, and forgotten when it is far away again, so a long book stays light. */
const Sheet = memo(({ p, n, near, files, lesson, study, line, cite, width, tell }: { p: Shape; n: number; near: boolean; files: Files; lesson: Lesson | null; study: Study; line: Chosen | null; cite: Cite | null; width: number; tell: (n: number, s: Sentence[]) => void }) => {
  const canvas = useRef<HTMLCanvasElement>(null), [own, setOwn] = useState<Sentence[] | null>(null), [over, setOver] = useState(-1), [bad, setBad] = useState(false), [drawn, setDrawn] = useState(false), from = useRef<{ x: number; y: number; at: Spot } | null>(null), last = useRef({ t: 0, x: 0, y: 0 }), [drag, setDrag] = useState<Chosen | null>(null);
  const read = lesson?.sources.find((s) => s.id === p.source)?.pages.find((x) => x.num === p.page);
  const list = own?.length ? own : read ? fromBlocks(read.blocks) : own ?? [];
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    if (!near) { c.width = c.height = 0; setDrawn(false); return; }
    let on = true;
    files.sheet(p.source, p.page, Math.min(2400, Math.round(width * Math.min(devicePixelRatio || 1, 2)))).then((s) => { if (on) { paint(c, s, [0, 0, 1, 1], width); setBad(false); setDrawn(true); } }, () => on && setBad(true));
    return () => { on = false; };
  }, [near, width, p, files]);
  useEffect(() => {
    if (!near || own) return;
    let on = true;
    files.bits(p.source, p.page).then((b) => on && setOwn(broken(b) ? [] : sentences(b, p.ratio)), () => on && setOwn([]));
    return () => { on = false; };
  }, [near, own, p, files]);
  const told = useRef<Sentence[] | null>(null);
  useEffect(() => { if (list.length && told.current?.[0] !== list[0]) { told.current = list; tell(n, list); } });

  const where = (e: PointerEvent): [Sentence[], number, number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [list, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, p.ratio]; };
  const pick = (c: Chosen) => study.choose(sameChoice(line, c) ? null : c);
  const lit = cite ? quoted(list, cite.quote ?? '') ?? (read ? read.blocks.filter((b) => cite.blocks.includes(b.id)).map((b) => b.box) : []) : [];
  const shown = drag ?? line;
  return (
    <div className={`sheet${over >= 0 ? ' on' : ''}`} style={{ aspectRatio: `1 / ${p.ratio}` }} data-page={n}
      onPointerMove={(e) => {
        if (e.pointerType === 'touch') return;
        setOver(at(...where(e)));
        const f = from.current;
        if (f && (drag || Math.hypot(e.clientX - f.x, e.clientY - f.y) > 4)) { const to = wordAt(...where(e)); if (to) setDrag({ page: n, ...between(list, f.at, to, LONGEST) }); }
      }}
      onPointerLeave={() => setOver(-1)}
      onPointerDown={(e) => { if (e.button || e.pointerType === 'touch') return; const w = wordAt(...where(e)); if (w) { from.current = { x: e.clientX, y: e.clientY, at: w }; e.currentTarget.setPointerCapture(e.pointerId); } }}
      onPointerCancel={() => { from.current = null; setDrag(null); }}
      onPointerUp={(e) => {
        if (e.pointerType === 'touch' || e.button) return;
        const d = drag, f = from.current, i = at(...where(e)), l = last.current, twice = e.timeStamp - l.t < 400 && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 5;
        from.current = null; setDrag(null); last.current = { t: d ? 0 : e.timeStamp, x: e.clientX, y: e.clientY };
        // Pulling takes exactly the words they pulled over, a click the sentence, two quick clicks the word.
        if (d) study.choose(d); else if (i < 0 || !f) { if (line) study.choose(null); } else if (twice) study.choose({ page: n, ...between(list, f.at, f.at, LONGEST) }); else pick(one(n, list, i));
      }}
      onClick={(e) => { if ((e.nativeEvent as unknown as { pointerType?: string }).pointerType !== 'touch') return; const i = at(...where(e as unknown as PointerEvent)); if (i >= 0) pick(one(n, list, i)); else if (line) study.choose(null); }}>
      <canvas ref={canvas} aria-hidden />
      {near && !drawn && !bad && <Ghost />}
      {bad && <p className="bad">This page could not be shown.</p>}
      {lit.map((b, i) => <i key={`c${i}`} className="lit" style={px(b)} />)}
      {shown && (drag ? shown.boxes : outside(shown.boxes, lit)).map((b, i) => <i key={`l${i}`} className="mark" style={{ ...px(b), animationDelay: `${i * 0.11}s` }} />)}
      <div className="hidden">{list.map((s) => s.text).join(' ')}</div>
    </div>
  );
});

/** All pages one below the other, with what they chose and what the answer comes from marked on them. */
export function Reader({ study, s, files, count }: { study: Study; s: StudyState; files: Files; count: number }) {
  const area = useRef<HTMLDivElement>(null), [tall, setTall] = useState(0), [shapes, setShapes] = useState<Shape[] | null>(null), [bad, setBad] = useState(false), [width, setWidth] = useState(0), texts = useRef(new Map<number, Sentence[]>()), aim = useRef(0), known = !!s.lesson;
  useEffect(() => {
    if (shapes || (!count && !known)) return;
    let on = true;
    const sources = s.lesson ? s.lesson.sources.filter((x) => x.kind === 'pdf').map((x) => x.id) : Array.from({ length: count }, (_, i) => `s${i + 1}`);
    Promise.all(sources.map(async (source) => (await files.shapes(source)).map((ratio, i): Shape => ({ source, page: i + 1, ratio })))).then((x) => { if (!on) return; const all = x.flat(); setBad(false); setShapes(all); study.setPages(all.map(({ source, page }) => ({ source, page }))); }, () => on && setBad(true));
    return () => { on = false; };
  }, [files, count, known, shapes, study]);
  useLayoutEffect(() => { const o = new ResizeObserver(([e]) => { setWidth(Math.round(e.contentRect.width)); setTall(Math.round(e.contentRect.height)); }); o.observe(area.current!); return () => o.disconnect(); }, []);
  const tell = useCallback((n: number, list: Sentence[]) => { texts.current.set(n, list); }, []);
  useEffect(() => { study.textOf = (n) => (texts.current.get(n) ?? []).map((x) => x.text).join(' '); }, [study]);
  const top = (n: number) => { const e = area.current?.querySelector<HTMLElement>(`[data-page="${n}"]`); return e ? e.offsetTop : 0; };
  // Moving to a page, and staying on it when the window changes its size.
  const to = (n: number) => { const a = area.current; if (!a) return; aim.current = n; a.scrollTop = top(n); };
  useLayoutEffect(() => { if (shapes && width && s.go.n) to(s.go.page); }, [s.go.n, shapes]);
  useLayoutEffect(() => { if (shapes && width) to(study.state.page); }, [width]);
  const scrolled = () => {
    const a = area.current!;
    if (!shapes?.length) return;
    // The last pages may be too short to reach the top.
    if (aim.current) { if (Math.abs(a.scrollTop - Math.min(top(aim.current), a.scrollHeight - a.clientHeight)) < 3) return study.sees(aim.current); aim.current = 0; }
    const line = a.scrollTop + a.clientHeight / 3;
    let n = 1;
    for (const e of a.querySelectorAll<HTMLElement>('[data-page]')) if (e.offsetTop <= line) n = Number(e.dataset.page);
    if (a.scrollTop + a.clientHeight >= a.scrollHeight - 2 && a.scrollTop > 0) n = shapes.length;
    study.sees(n);
  };
  /** The next or the previous line, for somebody who doesn't use a mouse. */
  const step = (by: number) => {
    const n = s.line?.page || s.page, list = texts.current.get(n) ?? [];
    if (!list.length) return;
    const i = s.line ? (by > 0 ? s.line.to + 1 : s.line.from - 1) : 0;
    if (i < 0 || i >= list.length) return;
    study.choose(one(n, list, i));
    const a = area.current!, y = top(n) + list[i].boxes[0][1] * a.querySelector<HTMLElement>(`[data-page="${n}"]`)!.offsetHeight;
    if (y < a.scrollTop + 40 || y > a.scrollTop + a.clientHeight - 140) a.scrollTop = y - a.clientHeight / 3;
  };
  const cite = s.answer?.cite ?? null, total = s.pages.length, here = cite && !s.practice ? study.pageOf(cite) : 0;
  // What the answer comes from is brought into view when it is on the page they are reading. On a phone the answer
  // makes the page shorter, and so does the keyboard, so it is looked at again then, for the chosen line too.
  const keep = (what: string) => { const a = area.current, e = a?.querySelector<HTMLElement>(what); if (!a || !e) return; const r = e.getBoundingClientRect(), b = a.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom - Math.min(90, b.height / 4)) a.scrollBy({ top: r.top - b.top - b.height / 3 }); };
  const mine = !!here && here === s.page;
  useEffect(() => { if (!mine) return; const id = setTimeout(() => keep('.lit'), 60); return () => clearTimeout(id); }, [cite, mine]);
  const before = useRef(0);
  useEffect(() => { const less = tall < before.current; before.current = tall; if (!less || !(cite || s.line)) return; const id = setTimeout(() => keep(cite ? '.lit' : '.mark'), 80); return () => clearTimeout(id); }, [tall]);
  return (
    <section className="reader" aria-label="Your PDF" inert={!!s.practice}>
      <div className="pages" ref={area} tabIndex={0} role="group" aria-label="Pages. Press Enter to choose a line, then the up and down arrows to change it." onScroll={scrolled}
        onKeyDown={(e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Enter' && !s.line) { e.preventDefault(); step(1); } else if (s.line && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); } }}>
        {shapes?.map((p, i) => <Sheet key={`${p.source}/${p.page}`} p={p} n={i + 1} near={!!width && Math.abs(i + 1 - s.page) <= 2} files={files} lesson={s.lesson} study={study} line={s.line?.page === i + 1 ? s.line : null} cite={here === i + 1 ? cite : null} width={width} tell={tell} />)}
        {!shapes && !bad && <BlankPage />}
        {bad && <div className="sheet empty" style={{ aspectRatio: '1 / 1.414' }} role="alert"><span>This PDF could not be opened. It may be damaged or locked with a password.</span></div>}
      </div>
      {total > 0 && <nav className="turner" aria-label="Pages"><button aria-label="Previous page" disabled={s.page <= 1} onClick={() => study.act({ act: 'back' })}><Prev /></button><span aria-live="polite">Page {s.page} of {total}</span><button aria-label="Next page" disabled={s.page >= total} onClick={() => study.act({ act: 'next' })}><Next /></button></nav>}
    </section>
  );
}
