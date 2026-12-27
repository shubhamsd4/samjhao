/** Draws a scene and keeps it in step with its numbers. Every kind of thing is made once, with care, and then only moved. */
import { boxOf, FLOOR, H, W, type Box, type Model, type Row, type Thing } from '../../shared/play/scene.ts';
import { tidy } from '../../shared/play/expr.ts';

const NS = 'http://www.w3.org/2000/svg', S = 10;
export const COLOURS: Record<string, [string, string, string]> = {
  ink: ['#4a4472', '#17132e', '#0d0a1d'], blue: ['#6f63f2', '#2f22c9', '#1d148c'], sky: ['#cfe9ff', '#7cc0fb', '#4a92d6'], red: ['#ff9b7d', '#ee5533', '#b4341a'], gold: ['#ffe07a', '#ffc21a', '#d99400'],
  green: ['#7fd7a4', '#2f9e6a', '#1d6f49'], brown: ['#c98d5a', '#a5683a', '#6f4220'], purple: ['#c3a2f5', '#8b5cd6', '#5d359c'], white: ['#ffffff', '#f3f1fa', '#c9c5dc'], grey: ['#d3d2de', '#9a98ac', '#66647a'],
};
const shade = (c?: string) => (c && COLOURS[c] ? c : 'blue');
type Attrs = Record<string, string | number>;
function el(tag: string, a: Attrs = {}, into?: Element): SVGElement { const e = document.createElementNS(NS, tag) as SVGElement; for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); into?.append(e); return e; }
const put = (e: Element, a: Attrs) => { for (const [k, v] of Object.entries(a)) { const s = typeof v === 'number' ? String(Math.round(v * 100) / 100) : v; if (e.getAttribute(k) !== s) e.setAttribute(k, s); } };
const icon = (name: string) => `/api/play/icon/${encodeURIComponent(name)}`;

/** The world behind the things: what is far, and the floor. */
function backdrop(g: Element, look = 'plain') {
  g.replaceChildren();
  const F = FLOOR * S, w = W * S, h = H * S, rect = (y: number, hh: number, fill: string, o: Attrs = {}) => el('rect', { x: -600, y, width: w + 1200, height: hh, fill, ...o }, g);
  const sky = (a: string) => rect(-400, F + 400, `url(#${a})`), hill = (d: string, fill: string, o = 1) => el('path', { d, fill, opacity: o }, g);
  if (look === 'space') { rect(-400, h + 800, 'url(#s-space)'); for (let i = 0; i < 90; i++) el('circle', { cx: (i * 137.5) % w, cy: (i * 83.7) % h, r: 0.6 + (i % 5) * 0.4, fill: '#fff', opacity: 0.25 + (i % 4) * 0.18 }, g); return; }
  if (look === 'water') { sky('s-day'); rect(150, h + 300, 'url(#s-water)'); for (let i = 0; i < 9; i++) el('path', { d: `M${(i * 211) % w - 60} ${190 + ((i * 67) % 320)}q15 -9 30 0t30 0t30 0`, stroke: '#fff', 'stroke-width': 3, fill: 'none', opacity: 0.35, 'stroke-linecap': 'round' }, g); return; }
  if (look === 'grass' || look === 'city') {
    sky('s-day');
    for (const [x, y, k] of [[130, 80, 1], [620, 55, 0.8], [880, 120, 0.6]]) el('path', { d: 'M0 30c-22 0-22-28 0-28c4-24 42-24 48-4c18-10 38 4 32 18c18 0 16 14 2 14z', transform: `translate(${x} ${y}) scale(${k})`, fill: '#fff', opacity: 0.75 }, g);
    if (look === 'grass') { hill(`M-600 ${F}V380Q-200 300 160 370T620 350T1600 360V${F}z`, '#bfe3b4', 0.8); hill(`M-600 ${F}V430Q0 370 380 425T1600 410V${F}z`, '#9ed39a'); }
    else for (let i = 0; i < 26; i++) { const hh = 70 + ((i * 53) % 130), x = -320 + i * 64; el('rect', { x, y: F - hh, width: 54, height: hh, rx: 4, fill: i % 2 ? '#c5cdf0' : '#d5dbf6' }, g); for (let q = 0; q < Math.floor(hh / 28); q++) el('rect', { x: x + 10 + (q % 2) * 20, y: F - hh + 12 + q * 24, width: 12, height: 11, rx: 2, fill: '#fff', opacity: 0.7 }, g); }
    rect(F, h, look === 'grass' ? 'url(#s-grass)' : 'url(#s-road)'); if (look === 'city') rect(F + 38, 5, '#fff', { opacity: 0.55 });
    return;
  }
  sky(look === 'lab' ? 's-lab' : look === 'plain' ? 's-plain' : 's-room');
  if (look === 'room' || look === 'table') for (let i = -5; i < 16; i++) el('path', { d: `M${i * 100} -400V${F}`, stroke: '#fff', 'stroke-width': 34, opacity: 0.16 }, g);
  if (look === 'lab') for (let i = 1; i < 12; i++) el('path', { d: `M-600 ${i * 40}H1600`, stroke: '#2f22c9', opacity: 0.06, 'stroke-width': 2 }, g);
  rect(F, h, look === 'plain' ? 'url(#s-sand)' : look === 'lab' ? 'url(#s-bench)' : 'url(#s-wood)');
  if (look === 'table' || look === 'room') for (let i = 0; i < 7; i++) el('path', { d: `M${-300 + i * 230} ${F + 16 + (i % 3) * 22}h${120 + (i % 3) * 50}`, stroke: '#6f4220', 'stroke-width': 2, opacity: 0.25, 'stroke-linecap': 'round' }, g);
  rect(F, 5, '#fff', { opacity: 0.35 });
}

interface Part { r: Thing; g: SVGElement; tag: SVGElement; box: Box; side?: string; move: (b: Box, now: number) => void }
export class View {
  private back; private low; private mid; private top; private names; private parts = new Map<string, Part>(); private look = ''; private trace: { t: number; y: number[] }[] = []; private held: string | null = null;
  constructor(readonly svg: SVGSVGElement, readonly m: Model, private changed: (id: string, x: number) => void) {
    put(svg, { viewBox: `0 0 ${W * S} ${H * S}`, preserveAspectRatio: 'xMidYMid meet' });
    const defs = el('defs', {}, svg), grad = (id: string, stops: string[], o: Attrs = { x1: 0, y1: 0, x2: 0, y2: 1 }, tag = 'linearGradient') => { const g = el(tag, { id, ...o }, defs); stops.forEach((c, i) => el('stop', { offset: i / (stops.length - 1), 'stop-color': c }, g)); };
    for (const [n, [a, b, c]] of Object.entries(COLOURS)) { grad(`ball-${n}`, [a, b, c], { cx: 0.35, cy: 0.3, r: 0.8 }, 'radialGradient'); grad(`face-${n}`, [a, b, c]); }
    grad('s-day', ['#8fcdfb', '#dff3ff']); grad('s-space', ['#0d0b26', '#2a2360']); grad('s-water', ['#7cc9f5', '#1f6fb8']); grad('s-grass', ['#6fbf73', '#3f8f52']); grad('s-road', ['#7d7b92', '#55536b']);
    grad('s-room', ['#ffe9c9', '#fbd9a0']); grad('s-lab', ['#f3f5ff', '#dfe4fd']); grad('s-plain', ['#fdf6e4', '#f7e3b0']); grad('s-wood', ['#c98d5a', '#8f5a30']); grad('s-bench', ['#c9cdea', '#9ea4cf']); grad('s-sand', ['#eccb80', '#dcb562']);
    const soft = el('filter', { id: 'soft', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); el('feGaussianBlur', { stdDeviation: 5 }, soft);
    this.back = el('g', {}, svg); this.low = el('g', {}, svg); this.mid = el('g', {}, svg); this.top = el('g', {}, svg); this.names = el('g', {}, svg);
  }
  /** Takes in a row that has just been written. */
  add(r: Row) {
    if (r.k === 'scene' && r.look !== this.look) backdrop(this.back, (this.look = r.look ?? 'plain'));
    if (r.k !== 'thing') return;
    const old = this.parts.get(r.id); old?.g.remove(); old?.tag.remove();
    const g = el('g', { class: 'thing' }, ['arrow', 'flow'].includes(r.kind) ? this.top : r.kind === 'rod' ? this.low : this.mid), tag = el('g', { class: 'tag' }, this.names);
    el('rect', { rx: 11, fill: '#fff', opacity: 0.88 }, tag); el('text', { 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 650, fill: '#17132e' }, tag);
    this.parts.set(r.id, { r, g, tag, box: { x: 0, y: 0, w: 0, h: 0 }, move: this.make(r, g) });
    if (r.drag) { g.classList.add('drag'); g.addEventListener('pointerdown', (e) => this.hold(e as PointerEvent, r)); }
  }
  private hold(e: PointerEvent, r: Thing) {
    e.preventDefault(); this.held = r.id; this.svg.setPointerCapture(e.pointerId);
    const m = this.m, v = m.rows.find((x) => x.k === 'var' && x.id === r.drag) as Extract<Row, { k: 'var' }> | undefined;
    if (!v) return;
    // How the thing goes when the number goes from one end to the other, so that the way back can be found.
    const spot = (x: number) => ({ x: r.x === undefined ? 0 : m.as(r.x, { [v.id]: x }), y: r.y === undefined ? 0 : m.as(r.y, { [v.id]: x }) }), a = spot(v.min), b = spot(v.max), dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
    if (len < 0.5) return;
    const at = (p: PointerEvent) => { const q = new DOMPoint(p.clientX, p.clientY).matrixTransform((this.svg.getScreenCTM() as DOMMatrix).inverse()); return { x: q.x / S, y: q.y / S }; }, from = at(e), was = m.get(v.id), k0 = (was - v.min) / (v.max - v.min);
    const move = (p: PointerEvent) => { const q = at(p); this.changed(v.id, v.min + (v.max - v.min) * (k0 + ((q.x - from.x) * dx + (q.y - from.y) * dy) / len)); };
    const up = () => { this.held = null; this.svg.removeEventListener('pointermove', move); this.svg.removeEventListener('pointerup', up); this.svg.removeEventListener('pointercancel', up); };
    this.svg.addEventListener('pointermove', move); this.svg.addEventListener('pointerup', up); this.svg.addEventListener('pointercancel', up);
  }
  private make(r: Thing, g: SVGElement): Part['move'] {
    const m = this.m, c = shade(r.color), v = (x: Thing['x'], or = 0) => m.value(x, or), shadow = () => el('ellipse', { fill: '#17132e', opacity: 0.22, filter: 'url(#soft)' }, g);
    if (r.kind === 'icon' || r.kind === 'disc' || r.kind === 'box') {
      const s = shadow(), body = el('g', {}, g), round = r.kind === 'disc';
      const pic = r.kind === 'icon' ? el('image', { href: icon(r.icon ?? r.id) }, body) : round ? el('ellipse', { fill: `url(#ball-${c})` }, body) : el('rect', { fill: `url(#face-${c})`, rx: 10 }, body);
      if (r.kind === 'icon') pic.addEventListener('error', () => { pic.remove(); el('circle', { r: 30, cy: -30, fill: `url(#ball-${c})` }, body); });
      const shine = r.kind === 'icon' ? null : el(round ? 'ellipse' : 'rect', { fill: '#fff', opacity: 0.35, rx: 5 }, body);
      return (b, now) => {
        const w = b.w * S, h = b.h * S, x = b.x * S, y = b.y * S, up = Math.max(0, FLOOR * S - y), on = !['space', 'water'].includes(this.look) && up < 260;
        put(s, { cx: x, cy: FLOOR * S + 3, rx: w * 0.42 * (1 - up / 600), ry: Math.max(3, w * 0.05), opacity: on && b.w < 50 ? 0.24 * (1 - up / 260) : 0 });
        const sway = r.bob ? 1 + Math.sin(now / 420 + x) * 0.018 : 1, turn = v(r.turn);
        // Round things turn about their middle, others about where they stand.
        put(body, { transform: `translate(${x.toFixed(2)} ${(y - h / 2).toFixed(2)}) rotate(${turn.toFixed(2)}) translate(0 ${(h / 2).toFixed(2)}) scale(1 ${sway.toFixed(4)})` });
        if (round) { put(pic, { rx: w / 2, ry: h / 2, cy: -h / 2 }); put(shine!, { rx: w * 0.16, ry: h * 0.1, cx: -w * 0.16, cy: -h * 0.78 }); } else put(pic, { x: -w / 2, y: -h, width: w, height: h });
        if (shine && !round) put(shine, { x: -w / 2 + 5, y: -h + 4, width: Math.max(0, w - 10), height: Math.max(0, Math.min(8, h * 0.18)) });
      };
    }
    if (r.kind === 'tank') {
      const s = shadow(), back = el('rect', { fill: '#fff', opacity: 0.45, rx: 14 }, g), id = `clip-${r.id}`, clip = el('rect', { rx: 11 }, el('clipPath', { id }, g)), fill = el('path', { fill: `url(#face-${c})`, 'clip-path': `url(#${id})`, opacity: 0.92 }, g), rim = el('rect', { fill: 'none', stroke: '#fff', 'stroke-width': 6, rx: 14 }, g), edge = el('rect', { fill: 'none', stroke: '#17132e', 'stroke-width': 2.5, opacity: 0.5, rx: 16 }, g);
      return (b, now) => {
        const x = (b.x - b.w / 2) * S, y = (b.y - b.h) * S, w = b.w * S, h = b.h * S, q = Math.min(1, Math.max(0, v(r.level, 0.5))), top = y + h - 6 - (h - 12) * q, a = q > 0.01 && q < 0.99 ? 4 : 0;
        put(s, { cx: b.x * S, cy: b.y * S + 3, rx: w * 0.5, ry: 7 }); for (const e of [back, rim]) put(e, { x, y, width: w, height: h }); put(edge, { x: x - 4, y: y - 4, width: w + 8, height: h + 8 }); put(clip, { x: x + 4, y: y + 4, width: Math.max(0, w - 8), height: Math.max(0, h - 8) });
        let d = `M${x} ${y + h}`; for (let i = 0; i <= 12; i++) d += `L${(x + (w * i) / 12).toFixed(1)} ${(top + Math.sin(now / 260 + i * 0.9) * a).toFixed(1)}`; put(fill, { d: `${d}L${x + w} ${y + h}z` });
      };
    }
    if (r.kind === 'pile') {
      const s = shadow(), each: SVGElement[] = [], body = el('g', {}, g);
      return (b) => {
        const n = Math.min(60, Math.max(0, v(r.count, 5))), full = Math.ceil(n), cols = Math.max(1, Math.round(b.w / 5)), size = (b.w / cols) * S * 1.12;
        put(s, { cx: b.x * S, cy: b.y * S + 2, rx: (b.w * S) / 2, ry: 6, opacity: n > 0.1 ? 0.24 : 0 });
        while (each.length < full) each.push(el('image', { href: icon(r.icon ?? 'coin') }, body));
        each.forEach((e, i) => {
          const on = i < n, row = Math.floor(i / cols), step = Math.min(size * 0.42, ((b.y - 6) * S) / Math.max(1, Math.ceil(full / cols)));
          put(e, { width: size, height: size, x: (b.x - b.w / 2) * S + ((i % cols) + 0.5) * ((b.w * S) / cols) - size / 2 + ((row * 7) % 5) - 2, y: b.y * S - size - row * step, opacity: on ? (i === full - 1 ? Math.min(1, n - i + 0.001) : 1) : 0 });
        });
      };
    }
    const ends = (): [number, number, number, number] => {
      const p = r.from ? this.middle(r.from) : null, q = r.to ? this.middle(r.to) : null;
      let x = p ? p.x : v(r.x) * S, y = p ? p.y : v(r.y, 20) * S, x2 = q ? q.x : v(r.x2, 60) * S, y2 = q ? q.y : v(r.y2, 20) * S;
      const d = Math.hypot(x2 - x, y2 - y) || 1, ux = (x2 - x) / d, uy = (y2 - y) / d;
      // Out of the middle of a thing as far as its edge.
      if (p) { const k = Math.min(d * 0.4, p.r); x += ux * k; y += uy * k; } if (q) { const k = Math.min(d * 0.4, q.r); x2 -= ux * k; y2 -= uy * k; }
      return [x, y, x2, y2];
    };
    if (r.kind === 'rod') {
      const s = el('path', { stroke: COLOURS[c][2], 'stroke-width': 16, 'stroke-linecap': 'round' }, g), l = el('path', { stroke: COLOURS[c][1], 'stroke-width': 11, 'stroke-linecap': 'round' }, g), hi = el('path', { stroke: '#fff', 'stroke-width': 3, opacity: 0.4, 'stroke-linecap': 'round' }, g);
      return () => { const [x, y, x2, y2] = ends(), d = `M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`; put(s, { d }); put(l, { d }); put(hi, { d, transform: 'translate(0 -2)' }); };
    }
    if (r.kind === 'arrow') {
      const halo = el('path', { fill: '#fff', stroke: '#fff', 'stroke-width': 7, 'stroke-linejoin': 'round', opacity: 0.85 }, g), a = el('path', { fill: `url(#face-${c})`, 'stroke-linejoin': 'round' }, g);
      return () => {
        const [x, y, x2, y2] = ends(), d = Math.hypot(x2 - x, y2 - y), head = Math.min(30, d * 0.5), t = Math.min(8, 3 + d / 30), turn = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
        const p = `M0 ${-t}H${(d - head).toFixed(1)}V${-t * 2.3}L${d.toFixed(1)} 0L${(d - head).toFixed(1)} ${t * 2.3}V${t}H0z`; for (const e of [halo, a]) put(e, { d: p, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})` }); put(g, { visibility: d < 6 ? 'hidden' : 'visible' });
      };
    }
    // flow: they travel all the time, more of them when there is more of it
    const path = el('path', { fill: 'none', stroke: COLOURS[c][1], 'stroke-width': 3, 'stroke-dasharray': '2 12', 'stroke-linecap': 'round', opacity: 0.55 }, g), bits: { e: SVGElement; k: number }[] = [];
    for (let i = 0; i < 16; i++) bits.push({ e: r.icon ? el('image', { href: icon(r.icon), width: 34, height: 34 }, g) : el('circle', { r: 8, fill: `url(#ball-${c})`, stroke: '#fff', 'stroke-width': 1.5 }, g), k: -1 });
    let due = 0, was = 0;
    return (_b, now) => {
      const [x, y, x2, y2] = ends(), d = Math.hypot(x2 - x, y2 - y) || 1, lift = Math.min(60, d * 0.18), cx = (x + x2) / 2, cy = (y + y2) / 2 - lift, dt = Math.min(0.1, (now - was) / 1000), rate = Math.min(10, Math.max(0, v(r.rate, 3)));
      was = now; put(path, { d: `M${x.toFixed(1)} ${y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, opacity: rate > 0.05 ? 0.5 : 0.15 });
      due += dt * rate; if (due >= 1) { due %= 1; const f = bits.find((b) => b.k < 0); if (f) f.k = 0; }
      for (const b of bits) {
        if (b.k >= 0) b.k += dt / 1.5; if (b.k > 1) b.k = -1;
        const k = Math.max(0, b.k), u = 1 - k, px = u * u * x + 2 * u * k * cx + k * k * x2, py = u * u * y + 2 * u * k * cy + k * k * y2;
        put(b.e, { opacity: b.k < 0 ? 0 : Math.min(1, k * 8, (1 - k) * 8), transform: `translate(${(px - (r.icon ? 17 : 0)).toFixed(1)} ${(py - (r.icon ? 17 : 0)).toFixed(1)})` });
      }
    };
  }
  private middle(id: string) { const r = this.parts.get(id)?.r; if (!r) return null; const b = boxOf(this.m, r); return { x: b.x * S, y: (b.y - b.h / 2) * S, r: Math.min(b.w, b.h) * 0.55 * S }; }
  frame(now: number) {
    for (const p of this.parts.values()) {
      p.box = boxOf(this.m, p.r); p.move(p.box, now);
      const fade = this.m.value(p.r.fade, 1); put(p.g, { opacity: Math.min(1, Math.max(0, fade)) });
    }
    this.tags();
  }
  forget() { for (const p of this.parts.values()) p.side = undefined; }
  /** Labels go under their things, or to the first other side where nothing is in the way. */
  private tags() {
    // On a small screen the words stay as large as they have to be.
    const big = Math.min(1.9, Math.max(1, 13 / (22 * Math.min(this.svg.clientWidth / (W * S), this.svg.clientHeight / (H * S)) || 1)));
    const taken: Box[] = [], hit = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const solid = [...this.parts.values()].filter((p) => !['arrow', 'flow', 'rod'].includes(p.r.kind)).map((p) => ({ p, b: { x: (p.box.x - p.box.w / 2) * S, y: (p.box.y - p.box.h) * S, w: p.box.w * S, h: p.box.h * S } }));
    for (const p of this.parts.values()) {
      const say = p.r.label ? this.m.text(p.r.label) : '';
      put(p.tag, { visibility: say && this.m.value(p.r.fade, 1) > 0.15 ? 'visible' : 'hidden' }); if (!say) continue;
      const [rect, text] = p.tag.children as unknown as [SVGElement, SVGTextElement];
      if (text.textContent !== say) text.textContent = say;
      put(text, { 'font-size': 22 * big });
      const w = text.getComputedTextLength() + 20 * big, h = 31 * big, flat = p.r.kind === 'arrow' || p.r.kind === 'flow' || p.r.kind === 'rod', b = p.box, mid = flat ? (() => { const g = (p.g as SVGGraphicsElement).getBBox(); return { x: g.x + g.width / 2, top: g.y, low: g.y + g.height, l: g.x, r: g.x + g.width }; })() : { x: b.x * S, top: (b.y - b.h) * S, low: b.y * S, l: (b.x - b.w / 2) * S, r: (b.x + b.w / 2) * S };
      const at: Record<string, [number, number]> = { under: [mid.x, mid.low + 8], over: [mid.x, mid.top - h - 8], right: [mid.r + w / 2 + 8, (mid.top + mid.low - h) / 2], left: [mid.l - w / 2 - 8, (mid.top + mid.low - h) / 2] };
      const spot = (s: string): Box => ({ x: Math.min(W * S - w - 6, Math.max(6, at[s][0] - w / 2)), y: Math.min(H * S - h - 4, Math.max(6, at[s][1])), w, h });
      const cost = (s: string) => { const q = spot(s); return taken.reduce((n, t) => n + hit(q, t) * 3, 0) + solid.reduce((n, t) => n + (t.p === p ? 0 : hit(q, t.b)), 0); };
      // It stays on its side as long as that is good enough, so that it doesn't jump about.
      const order = flat ? ['over', 'under', 'right', 'left'] : ['under', 'over', 'right', 'left'];
      if (!p.side || cost(p.side) > 500) p.side = order.map((s, i) => [s, cost(s) + i * 40] as const).sort((x, y) => x[1] - y[1])[0][0];
      const q = spot(p.side); taken.push(q);
      put(rect, { x: q.x, y: q.y, width: w, height: h }); put(text, { x: q.x + w / 2, y: q.y + 23 * big });
    }
  }
}

/** One curve or a few, with a mark for where things are now. */
export class Graph {
  private trace: { t: number; y: number[] }[] = [];
  constructor(readonly svg: SVGSVGElement, readonly m: Model, readonly r: Extract<Row, { k: 'graph' }>) { put(svg, { viewBox: '0 0 420 300' }); }
  frame() {
    const { m, r } = this, X = 62, Y = 14, PW = 340, PH = 228, now = r.over === 't' ? m.t : m.get(r.over), own = m.rows.find((x) => x.k === 'var' && x.id === r.over) as Extract<Row, { k: 'var' }> | undefined;
    const from = m.value(r.from, own?.min ?? 0), to = Math.max(from + 1e-6, m.value(r.to, own?.max ?? 10)), moving = r.over === 't' && m.rows.some((x) => x.k === 'state');
    let series: [number, number][][];
    if (moving) {
      // What has happened is drawn as it happens.
      if (!m.t || !this.trace.length || m.t < this.trace.at(-1)!.t) this.trace = [];
      if (!this.trace.length || m.t - this.trace.at(-1)!.t > 0.03) this.trace.push({ t: m.t, y: r.lines.map((l) => m.value(l.be)) });
      if (this.trace.length > 900) this.trace.shift();
      series = r.lines.map((_, i) => this.trace.map((p) => [p.t, p.y[i]]));
    } else series = r.lines.map((l) => Array.from({ length: 61 }, (_, i) => { const x = from + ((to - from) * i) / 60; return [x, m.as(l.be, { [r.over]: x })]; }));
    const end = moving ? Math.max(to, m.t) : to, start = moving ? Math.max(from, end - (to - from)) : from, ys = series.flat().map((p) => p[1]), low = Math.min(0, ...ys), raw = Math.max(low + 1e-6, ...ys), mag = 10 ** Math.floor(Math.log10(raw - low)), top = low + Math.ceil(((raw - low) / mag) * 2 - 1e-9) / 2 * mag;
    const px = (x: number) => X + (PW * (x - start)) / (end - start), py = (y: number) => Y + PH - (PH * (y - low)) / (top - low);
    let s = [0, 0.5, 1].map((k) => { const y = low + (top - low) * k; return `<path d="M${X} ${py(y)}H${X + PW}" stroke="#17132e" opacity=".12"/><text x="${X - 8}" y="${py(y) + 5}" text-anchor="end" font-size="14" fill="#4f4b68">${short(y)}</text>`; }).join('');
    s += `<text x="${X}" y="${Y + PH + 20}" font-size="14" fill="#4f4b68">${short(start)}</text><text x="${X + PW}" y="${Y + PH + 20}" text-anchor="end" font-size="14" fill="#4f4b68">${short(end)}</text>`;
    r.lines.forEach((l, i) => {
      const c = COLOURS[shade(l.color ?? ['blue', 'red', 'green'][i])], pts = series[i].filter((p) => p[0] >= start), at = moving ? pts.at(-1) : ([now, m.as(l.be, { [r.over]: now })] as [number, number]);
      if (pts.length > 1) s += `<path d="M${pts.map((p) => `${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join('L')}" fill="none" stroke="${c[1]}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (at && at[0] >= start && at[0] <= end) s += `<circle cx="${px(at[0])}" cy="${py(at[1])}" r="8" fill="${c[1]}" stroke="#fff" stroke-width="3"/>`;
      s += `<rect x="${X + i * 118}" y="${Y + PH + 34}" width="14" height="14" rx="4" fill="${c[1]}"/><text x="${X + 20 + i * 118}" y="${Y + PH + 46}" font-size="14" font-weight="600" fill="#17132e">${safe(l.name).slice(0, 40)}</text>`;
    });
    this.svg.innerHTML = s;
  }
}
const short = (n: number) => (Math.abs(n) >= 1e7 ? `${tidy(n / 1e7)} Cr` : Math.abs(n) >= 1e5 ? `${tidy(n / 1e5)} L` : Math.abs(n) >= 1e4 ? `${tidy(n / 1e3)}k` : tidy(n));
const safe = (s: string) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
