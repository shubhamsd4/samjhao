import { again } from '../lib/again.ts';
import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { lazy, Suspense } from 'react';
import { isFilm } from '../../shared/play/scene.ts';
import type { Lang } from '../../shared/languages.ts';
import { realColours } from '../../shared/colours.ts';
import type { MadeSlide as Made, Photo, Visual } from '../../shared/types.ts';

const Film = lazy(() => again(() => import('./Film.tsx')).catch((e) => { console.error('scene:', e); return { default: () => <></> }; }));
const Model = lazy(() => again(() => import('./Model.tsx')).catch((e) => { console.error('model:', e); return { default: () => <></> }; }));

/** A slide the tutor made. Its picture builds up as each sentence is spoken. */
export function MadeSlide({ slide, focus, reached, svg, photo, head, note, over, wait, book, lang }: { lang: Lang; /** Shown while the picture is being drawn. */ wait: string; slide: Made; focus: string[]; reached: number; svg?: string; photo?: Photo; /** Shown instead of the title. */ head?: string; note?: ReactNode; /** Lies over the picture. */ over?: ReactNode; /** Where it comes from, shown quietly beside it. */ book?: ReactNode }) {
  const title = <h1>{head ?? slide.title}</h1>;
  return <div className={book ? 'made-slide sourced' : 'made-slide'}>{note ? <div className="side-note">{title}{note}</div> : title}<div className="pic"><Picture visual={slide.visual} focus={focus} reached={reached} svg={svg} photo={photo} title={slide.title} wait={wait} lang={lang} fit={!!book && !slide.guess && slide.lines.length} />{over}</div>{book}</div>;
}

export function Picture({ visual: v, focus, reached, svg, photo, title, wait, fit, lang = 'en' }: { /** What a 3D model calls its parts in. */ lang?: Lang; wait: string; visual: Visual; focus: string[]; reached: number; svg?: string; photo?: Photo; title: string; /** Parts the finished drawing has, to cut away the empty edges around it. */ fit?: number | false }) {
  const look = (i: number) => `${i < Math.max(reached, 1) ? 'in' : ''}${focus.includes(String(i + 1)) ? ' lit' : ''}`;
  if (v.type === 'points' || v.type === 'steps') return <ol className="list">{v.items.map((x, i) => <li key={i} className={look(i)}>{v.type === 'steps' && <em>{i + 1}</em>}{x}</li>)}</ol>;
  if (v.type === 'compare') { const top = Math.max(...v.items.map((x) => x.value)); return <ul className="bars">{v.items.map((x, i) => <li key={i} className={look(i)}><b>{x.display}</b><span>{v.unit} {x.label}</span><i style={{ width: `${Math.max(1, (x.value / top) * 100)}%` }} /></li>)}</ul>; }
  if (v.type === 'formula') return <><div className="formula">{formula(v.formula)}</div><ul className="list">{v.parts.map((x, i) => <li key={i} className={look(i)}>{x}</li>)}</ul></>;
  if (v.type === 'chart') return <Chart v={v} title={title} />;
  if (v.type === 'model') return <Suspense fallback={<Sketching text={wait} />}><Model body={v.body} show={v.shows[Math.min(v.shows.length, Math.max(1, Number(focus[0]) || reached)) - 1]} title={title} lang={lang} /></Suspense>;
  const real = photo ?? (v.type === 'photo' ? v.photo : undefined);
  if (real) return <Real photo={real} />;
  const art = svg || (v.type === 'diagram' ? v.svg : ''), failed = v.type === 'diagram' && v.failed;
  if (!art && !failed && svg !== '') return <Sketching text={wait} />;
  if (isFilm(art)) return <Suspense fallback={<Sketching text={wait} />}><Film rows={art!} line={Number(focus[0]) || Math.max(1, reached)} title={title} /></Suspense>;
  if (art) return <Art svg={art} reached={reached} title={title} fit={fit} />;
  return <ul className={failed ? 'list' : 'list waiting'}>{v.labels.map((x, i) => <li key={i} className={look(i)}>{x}</li>)}</ul>;
}

/** An empty sheet with a pencil at work, in the size of the drawing that is coming, so nothing moves when it arrives. */
function Sketching({ text }: { text: string }) {
  return (
    <div className="sketching" role="status">
      <svg viewBox="0 0 860 640" preserveAspectRatio="xMidYMax meet" aria-hidden>
        <rect className="sheet" x="6" y="6" width="848" height="628" rx="28" />
        {SKETCH.map((d, i) => <path key={i} className="line" d={d} pathLength={1} style={{ '--i': i } as CSSProperties} />)}
        {SKETCH.map((d, i) => <g key={i} className="pencil" style={{ '--i': i, offsetPath: `path("${d}")` } as CSSProperties}><path d="M0 0 9 -27 62 -80 80 -62 27 -9Z" /><path d="M9 -27 27 -9" /></g>)}
      </svg>
      <span>{text}</span>
    </div>
  );
}
/** Two shapes and a line under them: a drawing of nothing in particular. */
const SKETCH = ['M150 400C190 210 330 170 400 290S330 480 230 440', 'M470 400 590 200 710 400 480 402', 'M140 500C300 480 420 520 720 494'];

/** A photo with its maker, licence and page, which is what its licence asks for. */
function Real({ photo: p }: { photo: Photo }) {
  return (
    <figure className="photo">
      <img src={`/api/photos/${p.file}`} alt={p.alt} width={p.w} height={p.h} />
      <figcaption><a href={p.page} target="_blank" rel="noopener noreferrer">{p.title}</a>{p.by && ` by ${p.by}`}, {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer">{p.license}</a> : p.license}, Wikimedia Commons</figcaption>
    </figure>
  );
}

/** The server lets only plain drawing tags through, so this markup can't run anything. */
function Art({ svg: drawn, reached, title, fit }: { svg: string; reached: number; title: string; fit?: number | false }) {
  const ref = useRef<HTMLDivElement>(null), svg = realColours(drawn);
  useEffect(() => {
    // While it is still being drawn, only the new groups are added, so what's already there doesn't start over.
    const box = ref.current!, fresh = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, old = box.querySelector('svg');
    if (fresh.nodeName !== 'svg') return;
    const was = box.dataset.svg ?? '';
    if (old && was && svg.startsWith(was)) [...fresh.children].slice(old.children.length).forEach((g) => old.append(g)); else box.replaceChildren(fresh);
    // Only a drawing that is complete from the start, so it never jumps while it's being explained.
    if (fit && !old && fresh.querySelectorAll('[data-part]').length >= fit) trim(fresh as unknown as SVGSVGElement);
    box.dataset.svg = svg.replace(/<\/svg>\s*$/, '');
    const s = box.querySelector('svg')!;
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', title);
    s.querySelectorAll<SVGElement>('[data-move]').forEach((x) => { const [dx, dy] = x.dataset.move!.split(' '); x.style.setProperty('--dx', `${dx}px`); x.style.setProperty('--dy', `${dy}px`); });
    s.querySelectorAll<SVGElement>('[data-turn]').forEach((x) => x.style.setProperty('--by', `${x.dataset.turn}deg`));
    s.querySelectorAll('[data-draw]').forEach((x) => { if (!x.getAttribute('stroke-dasharray')) x.setAttribute('pathLength', '1'); else x.removeAttribute('data-draw'); });
  }, [svg]);
  useEffect(() => { ref.current!.querySelectorAll('[data-part]').forEach((g) => g.classList.toggle('in', Number(g.getAttribute('data-part')) <= Math.max(reached, 1))); }, [svg, reached]);
  return <div className="art" ref={ref} />;
}

/** Cuts away the empty edges, leaving room for lines and for whatever travels. */
function trim(s: SVGSVGElement) {
  const [, , W, H] = (s.getAttribute('viewBox') ?? '').split(/[ ,]+/).map(Number), b = s.getBBox();
  if (!W || !H || !b.width || !b.height) return;
  let [x1, y1, x2, y2] = [b.x, b.y, b.x + b.width, b.y + b.height];
  s.querySelectorAll<SVGGraphicsElement>('[data-move]').forEach((m) => { const r = m.getBBox(), [dx, dy] = m.dataset.move!.split(' ').map(Number); x1 = Math.min(x1, r.x + dx); y1 = Math.min(y1, r.y + dy); x2 = Math.max(x2, r.x + r.width + dx); y2 = Math.max(y2, r.y + r.height + dy); });
  x1 = Math.max(0, x1 - 18); y1 = Math.max(0, y1 - 18); x2 = Math.min(W, x2 + 18); y2 = Math.min(H, y2 + 18);
  if (x2 > x1 && y2 > y1) s.setAttribute('viewBox', [x1, y1, x2 - x1, y2 - y1].map(Math.round).join(' '));
}

/** "A = P (1 + r)^t" and "n_1" with real raised and lowered characters. */
function formula(s: string): ReactNode {
  return s.replace(/\*/g, '×').split(/(\^\{[^}]*\}|\^\([^)]*\)|\^-?[\w.]+|_\{[^}]*\}|_\w)/g).map((p, i) => {
    const body = p.slice(1).replace(/^[{(]|[})]$/g, '');
    return /^\^./.test(p) ? <sup key={i}>{body}</sup> : /^_./.test(p) ? <sub key={i}>{body}</sub> : <Fragment key={i}>{p}</Fragment>;
  });
}

const short = (n: number) => (Math.abs(n) >= 1e7 ? `${+(n / 1e7).toFixed(1)} Cr` : Math.abs(n) >= 1e5 ? `${+(n / 1e5).toFixed(1)} L` : n.toLocaleString('en-IN'));
function Chart({ v, title }: { v: Extract<Visual, { type: 'chart' }>; title: string }) {
  const W = 860, H = 560, l = 90, r = 40, t = 60, b = 64, all = v.series.flatMap((s) => s.values), top = Math.max(...all, 0), low = Math.min(...all, 0);
  const x = (n: number) => l + ((n - v.x[0]) / (v.x.at(-1)! - v.x[0])) * (W - l - r), y = (n: number) => H - b - ((n - low) / (top - low || 1)) * (H - t - b);
  const ink = ['#2f22c9', '#17132e'], ends = v.series.map((s) => y(s.values.at(-1)!)), clash = ends.length > 1 && Math.abs(ends[0] - ends[1]) < 40;
  return (
    <svg className="art" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. ${v.series.map((s) => `${s.name}: ${s.values.join(', ')}`).join('. ')}`}>
      <g fontSize="24" fill="#17132e">
        {v.yLabel && <text x={l} y={30}>{v.yLabel}</text>}
        {[low, (low + top) / 2, top].map((n) => <g key={n}><path d={`M${l} ${y(n)}H${W - r}`} stroke="#17132e" strokeOpacity=".18" strokeWidth="2" /><text x={l - 12} y={y(n) + 8} textAnchor="end">{short(n)}</text></g>)}
        {v.x.filter((_, i) => v.x.length <= 7 || i % Math.ceil(v.x.length / 6) === 0 || i === v.x.length - 1).map((n) => <text key={n} x={x(n)} y={H - 24} textAnchor="middle">{n}</text>)}
      </g>
      {v.series.map((s, k) => <g key={k}><path data-draw pathLength={1} style={{ strokeDasharray: 1, animation: `draw 2.2s ${k * 0.5}s ease-out both` }} d={s.values.map((n, i) => `${i ? 'L' : 'M'}${x(v.x[i])} ${y(n)}`).join('')} fill="none" stroke={ink[k]} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />{s.name && <text x={W - r} y={ends[k] + (clash && ends[k] >= ends[1 - k] ? 40 : -20)} textAnchor="end" fontSize="28" fontWeight="700" fill={ink[k]}>{s.name}</text>}</g>)}
    </svg>
  );
}
