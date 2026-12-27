/** Draws a scene and keeps it in step with its numbers. Every kind of thing is made once, with care, and then only moved. */
import { boxOf, FLOOR, H, LOOKS, W, type Box, type Model, type Row, type Thing } from '../../shared/play/scene.ts';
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

/** A picture with the empty space around it taken off, so that it stands where the thing stands. */
export interface Cut { url: string; w: number; h: number }
const ours = (src?: string) => (src && /^\/(api\/play\/picture|made)\/[\w.-]+$/.test(src) ? src : undefined);
const cuts = new Map<string, Promise<Cut>>();
/** Pictures that were loaded before are shown at once the next time. */
const had = new Set<string>();
const load = async (src: string) => { const i = new Image(); i.src = src; await new Promise((ok, no) => { i.onload = ok; i.onerror = no; }); had.add(src); return i; };
export function cut(src: string): Promise<Cut> {
  let c = cuts.get(src);
  if (!c) {
    cuts.set(src, (c = (async () => {
      const i = await load(src), k = Math.min(1, 256 / i.naturalWidth), w = Math.round(i.naturalWidth * k), h = Math.round(i.naturalHeight * k), small = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
      small.drawImage(i, 0, 0, w, h);
      const px = small.getImageData(0, 0, w, h).data; let l = w, r = 0, t = h, b = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 60) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
      if (r <= l || b <= t) return { url: src, w: i.naturalWidth, h: i.naturalHeight };
      const [x, y, W2, H2] = [l / k, t / k, (r - l) / k, (b - t) / k], fit = Math.min(1, 900 / Math.max(W2, H2)), out = new OffscreenCanvas(Math.round(W2 * fit), Math.round(H2 * fit));
      out.getContext('2d')!.drawImage(i, x, y, W2, H2, 0, 0, out.width, out.height);
      return { url: URL.createObjectURL(await out.convertToBlob({ type: 'image/webp', quality: 0.9 })), w: W2, h: H2 };
    })()));
    c.catch(() => cuts.delete(src));
  }
  return c;
}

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
  private back; private photo; private after: SVGElement | null = null; private wide: SVGElement[] = []; /** The sentence that is spoken now: names of places in the picture come with theirs. */
  line = Infinity;
  private low; private mid; private front; private air; private pan = 0; private shot = { x: 0, y: 0, w: W * S, h: H * S }; private room = { x: 0, w: W * S, y: 0, h: H * S }; private top; private names; private parts = new Map<string, Part>(); private look = ''; private trace: { t: number; y: number[] }[] = []; private held: string | null = null;
  constructor(readonly svg: SVGSVGElement, readonly m: Model, private changed: (id: string, x: number) => void) {
    put(svg, { viewBox: `0 0 ${W * S} ${H * S}`, preserveAspectRatio: 'xMidYMax meet' });
    const defs = el('defs', {}, svg), grad = (id: string, stops: string[], o: Attrs = { x1: 0, y1: 0, x2: 0, y2: 1 }, tag = 'linearGradient') => { const g = el(tag, { id, ...o }, defs); stops.forEach((c, i) => el('stop', { offset: i / (stops.length - 1), 'stop-color': c }, g)); };
    for (const [n, [a, b, c]] of Object.entries(COLOURS)) { grad(`ball-${n}`, [a, b, c], { cx: 0.35, cy: 0.3, r: 0.8 }, 'radialGradient'); grad(`face-${n}`, [a, b, c]); }
    grad('s-sea', ['#8fd8f0', '#2f8fc0', '#0d4f7d']); grad('s-mud', ['#c79a6b', '#96683c', '#5f3f22']);
    grad('s-day', ['#8fcdfb', '#dff3ff']); grad('s-space', ['#0d0b26', '#2a2360']); grad('s-water', ['#7cc9f5', '#1f6fb8']); grad('s-grass', ['#6fbf73', '#3f8f52']); grad('s-road', ['#7d7b92', '#55536b']);
    grad('s-room', ['#ffe9c9', '#fbd9a0']); grad('s-lab', ['#f3f5ff', '#dfe4fd']); grad('s-plain', ['#fdf6e4', '#f7e3b0']); grad('s-wood', ['#c98d5a', '#8f5a30']); grad('s-bench', ['#c9cdea', '#9ea4cf']); grad('s-sand', ['#eccb80', '#dcb562']);
    const soft = el('filter', { id: 'soft', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); el('feGaussianBlur', { stdDeviation: 5 }, soft);
    this.back = el('g', {}, svg); this.photo = el('g', {}, svg); this.low = el('g', {}, svg); this.mid = el('g', {}, svg); this.front = el('g', {}, svg); this.air = el('g', {}, svg); this.top = el('g', {}, svg); this.names = el('g', {}, svg);
  }
  /** Takes in a row that has just been written. */
  add(r: Row) {
    if (r.k === 'scene' && r.look !== this.look) backdrop(this.back, (this.look = r.look ?? 'plain'));
    if (r.k === 'scene') this.place(r);
    if (r.k !== 'thing') return;
    const old = this.parts.get(r.id); old?.g.remove(); old?.tag.remove();
    const g = el('g', { class: 'thing' }, ['arrow', 'flow'].includes(r.kind) ? this.top : r.kind === 'rod' ? this.low : r.kind === 'water' ? this.front : r.kind === 'rain' || r.kind === 'smoke' ? this.air : this.mid), tag = el('g', { class: 'tag' }, this.names);
    el('rect', { rx: 11, fill: '#0b1a26', opacity: 0.74 }, tag); el('text', { 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 620, fill: '#fff' }, tag);
    this.parts.set(r.id, { r, g, tag, box: { x: 0, y: 0, w: 0, h: 0 }, move: this.make(r, g) });
    if (r.drag) { g.classList.add('drag'); g.addEventListener('pointerdown', (e) => this.hold(e as PointerEvent, r)); }
  }
  /** The painted place takes the drawn one's room as soon as it is there. */
  private place(r: Extract<Row, { k: 'scene' }>) {
    const src = ours(r.src), src2 = ours(r.src2);
    this.photo.replaceChildren(); this.wide = []; this.after = null;
    const show = async (from: string, change?: Thing['change']) => {
      const i = await load(from).catch(() => null);
      if (!i) return;
      const g = el('g', { class: 'come' }, this.photo);
      this.wide.push(el('image', { href: from, preserveAspectRatio: 'xMidYMax slice' }, g));
      if (change !== undefined) this.after = g;
    };
    // A place of that kind is there at once. The one made for this idea comes over it.
    void (src && had.has(src) ? Promise.resolve() : show(`/play/${LOOKS.includes(r.look ?? '') ? r.look : 'plain'}.webp`)).then(() => (src ? show(src) : undefined)).then(() => (src2 ? show(src2, r.change ?? 0) : undefined));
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
    if (r.kind === 'real') {
      const s = shadow(), body = el('g', {}, g), ghost = el('ellipse', { class: 'ghost', fill: '#fff', filter: 'url(#soft)' }, body), src = ours(r.src), src2 = ours(r.src2);
      const pics: { e: SVGElement; c: Cut }[] = [];
      const lost = () => { ghost.remove(); const e = el('image', { href: icon(r.icon ?? r.id) }, body); e.addEventListener('error', () => { e.remove(); }); pics[0] = { e, c: { url: '', w: 1, h: 1 } }; };
      const come = (c: Cut) => { ghost.remove(); return { e: el('image', { href: c.url, preserveAspectRatio: 'none' }, el('g', { class: 'come' }, body)), c }; };
      if (src) void cut(src).then(async (c) => { pics[0] = come(c); if (src2) { const d = await cut(src2).catch(() => null); if (d) pics[1] = come(d); } }, lost); else lost();
      return (b, now) => {
        const c = pics[0]?.c, k = c ? Math.min(b.w / c.w, b.h / c.h) : 0, x = b.x * S, y = b.y * S;
        if (c) { b.w = c.w * k; b.h = c.h * k; }
        const w = b.w * S, h = b.h * S, up = Math.max(0, FLOOR * S - y), wet = this.wet(b), sway = r.bob ? Math.sin(now / 620 + x) : 0, change = Math.min(1, Math.max(0, v(r.change)));
        // A soft shadow where it stands. In the air or in water there is none.
        put(s, { cx: x, cy: y - 2, rx: w * 0.44, ry: Math.max(4, Math.min(16, w * 0.045)), opacity: !wet && up < 20 && this.look !== 'space' ? 0.42 : 0 });
        put(body, { transform: `translate(${x.toFixed(2)} ${(y - h / 2 + (wet ? sway * 2.5 : 0)).toFixed(2)}) rotate(${(v(r.turn) + (wet ? sway * 0.6 : 0)).toFixed(2)}) translate(0 ${(h / 2).toFixed(2)})${wet || !r.bob ? '' : ` skewX(${(sway * 0.5).toFixed(2)})`}` });
        put(ghost, { cy: -h / 2, rx: w * 0.36, ry: h * 0.36 });
        pics.forEach((p, n) => { const q = n ? Math.min((b.w / p.c.w) * 1.1, b.h / p.c.h) : k, pw = p.c.w * q * S, ph = p.c.h * q * S; put(p.e, { x: -pw / 2, y: -ph, width: pw, height: ph, opacity: n ? change : pics.length > 1 ? 1 - Math.max(0, change * 2 - 1) : 1 }); });
      };
    }
    if (r.kind === 'water') {
      const mud = r.color === 'brown', body = el('path', { fill: `url(#${mud ? 's-mud' : 's-sea'})`, opacity: mud ? 0.86 : 0.62 }, g), glow = [0, 1, 2, 3, 4, 5].map((i) => el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 3 - i * 0.3, opacity: 0.16 - i * 0.015, 'stroke-linecap': 'round' }, g)), back = el('path', { fill: '#fff', opacity: 0.2 }, g), line = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.75 }, g);
      return (b, now) => {
        const wide = b.w >= 96, x = wide ? -900 : (b.x - b.w / 2) * S, w = wide ? 2800 : b.w * S, y = (b.y - b.h) * S, low = wide ? H * S + 600 : b.y * S, n = Math.max(12, Math.round(w / 22));
        const wave = (at: number, k: number, up: number) => Array.from({ length: n + 1 }, (_, i) => { const px = x + (w * i) / n; return `${(px).toFixed(1)} ${(at + Math.sin(px / 62 + now / 700 + k) * up + Math.sin(px / 27 - now / 480 + k * 2) * up * 0.45).toFixed(1)}`; }).join('L');
        const on = b.h > 0.3 ? 'visible' : 'hidden'; put(g, { visibility: on });
        put(body, { d: `M${wave(y, 0, 3)}L${x + w} ${low}L${x} ${low}z` }); put(line, { d: `M${wave(y, 0, 3)}` });
        put(back, { d: `M${wave(y, 0, 3)}L${wave(y - Math.min(14, b.h * 3), 1.4, 2).split('L').reverse().join('L')}z` });
        glow.forEach((e, i) => { const at = y + 26 + i * 34; put(e, { d: `M${wave(at, i * 1.9, 7)}`, 'stroke-dasharray': `${90 + i * 26} ${70 + i * 40}`, 'stroke-dashoffset': ((now / 50) * (i % 2 ? 1 : -1)).toFixed(1), visibility: at < Math.min(low, (H + 6) * S) - 6 ? on : 'hidden' }); });
      };
    }
    if (r.kind === 'spot') {
      const ring = el('circle', { fill: 'none', stroke: '#fff', 'stroke-width': 3, class: 'ring' }, g), dot = el('circle', { r: 7, fill: '#fff', stroke: '#0b1a26', 'stroke-width': 3 }, g);
      return (b, now) => {
        const lit = r.line === this.line, k = (now / 1600) % 1, x = this.shot.x + (this.shot.w * v(r.x, 50)) / 100, y = this.shot.y + (this.shot.h * v(r.y, 50)) / 100;
        b.x = x / S; b.y = y / S + 1; b.w = b.h = 2;
        put(g, { visibility: this.hides(r) ? 'hidden' : 'visible' }); put(dot, { cx: x, cy: y }); put(ring, { cx: x, cy: y, r: 9 + k * 26, opacity: lit ? 1 - k : 0 });
      };
    }
    if (r.kind === 'rain') {
      // Three layers, the near one large and fast. The sky darkens with it.
      const dark = el('rect', { fill: '#1b2836' }, g), far = [0, 1, 2].map((i) => el('path', { fill: 'none', stroke: '#e6f1ff', 'stroke-width': 1.2 + i * 0.9, 'stroke-linecap': 'round', opacity: 0.3 + i * 0.14 }, g)), drops = Array.from({ length: 420 }, (_, i) => ({ x: Math.random(), y: Math.random(), z: i % 3 }));
      let was = 0;
      return (_b, now) => {
        const { x, y, w, h } = this.room, rate = Math.min(10, Math.max(0, v(r.rate, 5))), n = Math.round(rate * 42), dt = Math.min(0.05, (now - was) / 1000); was = now;
        put(dark, { x, y, width: w, height: h, opacity: rate * 0.032 });
        const d = ['', '', ''];
        for (let i = 0; i < n; i++) { const p = drops[i], long = 14 + p.z * 11; p.y += dt * (1.1 + p.z * 0.5); if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); } const px = x + p.x * w * 1.1 - p.y * 40, py = y + p.y * h; d[p.z] += `M${px.toFixed(1)} ${py.toFixed(1)}l${(-long * 0.13).toFixed(1)} ${long}`; }
        far.forEach((e, i) => put(e, { d: d[i] || 'M0 0' }));
      };
    }
    if (r.kind === 'smoke') {
      const puffs = Array.from({ length: 16 }, (_, i) => ({ e: el('circle', { fill: COLOURS[c === 'blue' ? 'white' : c][1], filter: 'url(#soft)' }, g), k: i / 16, side: Math.sin(i * 12.9) }));
      let was = 0;
      return (b, now) => {
        const rate = Math.min(10, Math.max(0, v(r.rate, 5))), dt = Math.min(0.05, (now - was) / 1000), tall = Math.max(b.h, 14) * S; was = now;
        if (r.find && r.x !== undefined) { b.x = (this.shot.x + (this.shot.w * Number(r.x)) / 100) / S; b.y = (this.shot.y + (this.shot.h * Number(r.y)) / 100) / S; }
        for (const p of puffs) { p.k = (p.k + dt * 0.28) % 1; put(p.e, { cx: b.x * S + (p.side * b.w * S) / 2 * (0.5 + p.k * 0.7) + Math.sin(now / 900 + p.side * 9) * 8, cy: b.y * S - p.k * tall, r: 8 + p.k * 26, opacity: Math.sin(p.k * Math.PI) * 0.055 * rate }); }
      };
    }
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
      const s = shadow(), each: SVGElement[] = [], body = el('g', {}, g), src = ours(r.src); let href = src ? '' : icon(r.icon ?? 'coin');
      if (src) void cut(src).then((c) => c.url, () => icon(r.icon ?? r.id)).then((u) => { href = u; each.forEach((e) => put(e, { href })); });
      return (b) => {
        const n = Math.min(60, Math.max(0, v(r.count, 5))), full = Math.ceil(n), cols = Math.max(1, Math.round(b.w / 5)), size = (b.w / cols) * S * 1.12;
        put(s, { cx: b.x * S, cy: b.y * S + 2, rx: (b.w * S) / 2, ry: 6, opacity: n > 0.1 ? 0.24 : 0 });
        while (each.length < full) each.push(el('image', { href }, body));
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
    const pictured = !!ours(r.src) || !!r.icon, size = r.src ? 54 : 34;
    const path = el('path', { fill: 'none', stroke: COLOURS[c][1], 'stroke-width': 3, 'stroke-dasharray': '2 12', 'stroke-linecap': 'round', opacity: 0.55 }, g), bits: { e: SVGElement; k: number }[] = [];
    for (let i = 0; i < 16; i++) bits.push({ e: pictured ? el('image', { href: r.src ? '' : icon(r.icon!), width: size, height: size }, g) : el('circle', { r: 8, fill: `url(#ball-${c})`, stroke: '#fff', 'stroke-width': 1.5 }, g), k: -1 });
    if (ours(r.src)) void cut(r.src!).then((c) => c.url, () => icon(r.icon ?? r.id)).then((href) => bits.forEach((b) => put(b.e, { href })));
    let due = 0, was = 0;
    return (_b, now) => {
      const [x, y, x2, y2] = ends(), d = Math.hypot(x2 - x, y2 - y) || 1, lift = Math.min(60, d * 0.18), slow = pictured ? Math.min(1, d / (size * 5)) : 1, cx = (x + x2) / 2, cy = (y + y2) / 2 - lift, dt = Math.min(0.1, (now - was) / 1000), rate = Math.min(10, Math.max(0, v(r.rate, 3))) * (pictured ? Math.max(0.35, slow) : 1);
      was = now; put(path, { d: `M${x.toFixed(1)} ${y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, opacity: rate > 0.05 ? 0.5 : 0.15 });
      due += dt * rate; if (due >= 1) { due %= 1; const f = bits.find((b) => b.k < 0); if (f) f.k = 0; }
      for (const b of bits) {
        if (b.k >= 0) b.k += dt / 1.5; if (b.k > 1) b.k = -1;
        const k = Math.max(0, b.k), u = 1 - k, px = u * u * x + 2 * u * k * cx + k * k * x2, py = u * u * y + 2 * u * k * cy + k * k * y2;
        put(b.e, { opacity: b.k < 0 ? 0 : Math.min(1, k * 8, (1 - k) * 8), transform: `translate(${(px - (pictured ? size / 2 : 0)).toFixed(1)} ${(py - (pictured ? size / 2 : 0)).toFixed(1)})` });
      }
    };
  }
  /** A name whose sentence has not come, or whose spot in the picture is not found yet or lies outside of what is seen. */
  private hides(r: Thing) { const x = this.shot.x + (this.shot.w * Number(r.x)) / 100; return r.x === undefined || !this.wide.length || this.line < (r.line ?? 1) || x < this.room.x + 10 || x > this.room.x + this.room.w - 10; }
  /** Whether something stands in water just now. */
  private wet(b: Box) { for (const p of this.parts.values()) if (p.r.kind === 'water') { const q = p.box; if (q.h > 0.5 && b.y > q.y - q.h + 0.3 && Math.abs(b.x - q.x) < q.w / 2) return true; } return false; }
  private middle(id: string) { const p = this.parts.get(id); if (!p) return null; const b = p.box.w > 0 ? p.box : boxOf(this.m, p.r); return { x: b.x * S, y: (b.y - b.h / 2) * S, r: Math.min(b.w, b.h) * 0.55 * S }; }
  frame(now: number) {
    // The place fills the whole room, however wide it is, and its ground stays at the bottom.
    const cw = this.svg.clientWidth || 1, ch = this.svg.clientHeight || 1, k = Math.min(cw / (W * S), ch / (H * S)), pw = Math.max(cw / k, (ch / k) * (16 / 9));
    // Where the picture is wider than the room, it glides to what is being named.
    const lit = [...this.parts.values()].find((p) => p.r.kind === 'spot' && p.r.line === this.line && p.r.x !== undefined), spare = Math.max(0, (pw - cw / k) / 2), to = lit && spare > 1 ? Math.max(-spare, Math.min(spare, pw * (0.5 - Number(lit.r.x) / 100))) : this.pan;
    this.pan += (to - this.pan) * 0.05; this.pan = Math.max(-spare, Math.min(spare, this.pan));
    this.shot = { x: (W * S - pw) / 2 + this.pan, y: H * S - (pw * 9) / 16, w: pw, h: (pw * 9) / 16 };
    for (const e of this.wide) put(e, { x: this.shot.x, y: this.shot.y, width: pw, height: (pw * 9) / 16 });
    this.room = { x: (W * S - cw / k) / 2, w: cw / k, y: H * S - ch / k, h: ch / k };
    if (this.after) put(this.after, { style: `opacity:${Math.min(1, Math.max(0, this.m.value(this.m.scene?.change, 0))).toFixed(3)}` });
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
    const left = Math.min(0, this.room.x), right = Math.max(W * S, this.room.x + this.room.w);
    const taken: Box[] = [], hit = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const solid = [...this.parts.values()].filter((p) => !['arrow', 'flow', 'rod', 'water', 'rain', 'smoke', 'spot'].includes(p.r.kind)).map((p) => ({ p, b: { x: (p.box.x - p.box.w / 2) * S, y: (p.box.y - p.box.h) * S, w: p.box.w * S, h: p.box.h * S } }));
    for (const p of this.parts.values()) {
      const say = p.r.label ? this.m.text(p.r.label) : '', seen = !!say && this.m.value(p.r.fade, 1) > 0.15 && !(p.r.kind === 'spot' && this.hides(p.r)) && !(p.r.kind === 'arrow' && (p.g.getAttribute('visibility') === 'hidden' || this.m.value(p.r.y, 20) > H + 1));
      put(p.tag, { visibility: seen ? 'visible' : 'hidden' }); if (!seen) continue;
      const [rect, text] = p.tag.children as unknown as [SVGElement, SVGTextElement];
      if (text.textContent !== say) text.textContent = say;
      put(text, { 'font-size': 22 * big });
      const w = text.getComputedTextLength() + 20 * big, h = 31 * big, flat = p.r.kind === 'arrow' || p.r.kind === 'flow' || p.r.kind === 'rod', b = p.box, mid = flat ? (() => { const g = (p.g as SVGGraphicsElement).getBBox(); return { x: g.x + g.width / 2, top: g.y, low: g.y + g.height, l: g.x, r: g.x + g.width }; })() : { x: b.x * S, top: (b.y - b.h) * S, low: b.y * S, l: (b.x - b.w / 2) * S, r: (b.x + b.w / 2) * S };
      const at: Record<string, [number, number]> = { under: [mid.x, mid.low + 8], over: [mid.x, mid.top - h - 8], right: [mid.r + w / 2 + 8, (mid.top + mid.low - h) / 2], left: [mid.l - w / 2 - 8, (mid.top + mid.low - h) / 2] };
      const spot = (s: string): Box => ({ x: Math.min(right - w - 8, Math.max(left + 8, at[s][0] - w / 2)), y: Math.min(H * S - h - 4, Math.max(Math.min(0, this.room.y) + 6, at[s][1])), w, h });
      const cost = (s: string) => { const q = spot(s); return taken.reduce((n, t) => n + hit(q, t) * 3, 0) + solid.reduce((n, t) => n + (t.p === p ? 0 : hit(q, t.b)), 0); };
      // It stays on its side as long as that is good enough, so that it doesn't jump about.
      const order = flat || p.r.kind === 'spot' ? ['over', 'under', 'right', 'left'] : ['under', 'over', 'right', 'left'];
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
    let s = [0, 0.5, 1].map((k) => { const y = low + (top - low) * k; return `<path d="M${X} ${py(y)}H${X + PW}" stroke="#fff" opacity=".16"/><text x="${X - 8}" y="${py(y) + 5}" text-anchor="end" font-size="14" fill="#b9c7d3">${short(y)}</text>`; }).join('');
    s += `<text x="${X}" y="${Y + PH + 20}" font-size="14" fill="#b9c7d3">${short(start)}</text><text x="${X + PW}" y="${Y + PH + 20}" text-anchor="end" font-size="14" fill="#b9c7d3">${short(end)}</text>`;
    r.lines.forEach((l, i) => {
      const c = COLOURS[shade(l.color ?? ['blue', 'red', 'green'][i])], pts = series[i].filter((p) => p[0] >= start), at = moving ? pts.at(-1) : ([now, m.as(l.be, { [r.over]: now })] as [number, number]);
      if (pts.length > 1) s += `<path d="M${pts.map((p) => `${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join('L')}" fill="none" stroke="${c[1]}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (at && at[0] >= start && at[0] <= end) s += `<circle cx="${px(at[0])}" cy="${py(at[1])}" r="8" fill="${c[1]}" stroke="#fff" stroke-width="3"/>`;
      s += `<rect x="${X + i * 118}" y="${Y + PH + 34}" width="14" height="14" rx="4" fill="${c[1]}"/><text x="${X + 20 + i * 118}" y="${Y + PH + 46}" font-size="14" font-weight="600" fill="#fff">${safe(l.name).slice(0, 40)}</text>`;
    });
    this.svg.innerHTML = s;
  }
}
const short = (n: number) => (Math.abs(n) >= 1e7 ? `${tidy(n / 1e7)} Cr` : Math.abs(n) >= 1e5 ? `${tidy(n / 1e5)} L` : Math.abs(n) >= 1e4 ? `${tidy(n / 1e3)}k` : tidy(n));
const safe = (s: string) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
