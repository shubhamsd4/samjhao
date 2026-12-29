/** A living, film-like scene on a slide. It has no controls: it moves with what the teacher says. */
import { useEffect, useRef } from 'react';
import { keyOf, Model, sceneRows, type Row } from '../../shared/play/scene.ts';
import { View } from '../play/view.ts';
import './film.css';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
type Try = Extract<Row, { k: 'try' }>;

export default function Film({ rows, line, title }: { /** The scene as far as it is written, one row on each line. */ rows: string; line: number; title: string }) {
  const svg = useRef<SVGSVGElement>(null), live = useRef<{ m: Model; v: View; had: Map<string, string>; to: string; go: () => void } | null>(null);
  useEffect(() => {
    const el = svg.current!; let frame = 0, was = performance.now();
    const run = (now: number) => { frame = requestAnimationFrame(run); const s = live.current; if (s) { s.m.step(Math.min(0.05, (now - was) / 1000)); s.v.frame(now); } was = now; };
    frame = requestAnimationFrame(run);
    return () => { cancelAnimationFrame(frame); live.current?.go(); live.current = null; el.replaceChildren(); };
  }, []);
  useEffect(() => {
    const all = sceneRows(rows).map((r, n) => [keyOf(r, n), r] as const), keys = new Set(all.map((x) => x[0]));
    // Another scene, or one that something was taken out of, begins on an empty stage.
    if (!live.current || [...live.current.had.keys()].some((k) => !keys.has(k))) {
      live.current?.go(); svg.current!.replaceChildren(); const m = new Model();
      live.current = { m, v: new View(svg.current!, m, (id, x) => m.set(id, x)), had: new Map(), to: '', go: () => {} };
    }
    const s = live.current, { m, v } = s; v.line = line;
    all.forEach(([k, r]) => { const t = JSON.stringify(r); if (s.had.get(k) !== t) { s.had.set(k, t); m.add(r); v.add(r); } });
    // Everything the sentences so far have changed holds until one changes it again.
    const tries = m.rows.filter((r): r is Try => r.k === 'try' && Number(r.label) <= line).sort((a, b) => Number(a.label) - Number(b.label)), now = tries.at(-1);
    if (!now || Number(now.label) !== line) return;
    const want = Object.assign({}, ...tries.map((r) => r.set ?? {})) as Record<string, string | number>, key = `${line} ${JSON.stringify(want)}`;
    if (key === s.to) return;
    s.to = key; s.go();
    const go = !m.live && now.go !== false, act = m.rows.find((r) => r.k === 'act'), ends = Object.entries(want).map(([id, x]) => [id, m.get(id), m.value(x)] as const);
    let frame = 0; const t0 = performance.now(), long = calm() || line === 1 ? 1 : 1600;
    if (!m.live) m.reset();
    const move = (t: number) => {
      const k = Math.min(1, Math.max(0, t - t0) / long), e = k * k * (3 - 2 * k);
      ends.forEach(([id, a, b]) => m.set(id, a + (b - a) * e));
      if (!m.live && !m.running) m.reset();
      if (k < 1) { frame = requestAnimationFrame(move); return; }
      if (go) { m.go(act?.k === 'act' ? act.set : undefined); ends.forEach(([id, , b]) => m.set(id, b)); }
    };
    frame = requestAnimationFrame(move); s.go = () => cancelAnimationFrame(frame);
  }, [rows, line]);
  return <div className="film"><svg ref={svg} role="img" aria-label={title} /></div>;
}
