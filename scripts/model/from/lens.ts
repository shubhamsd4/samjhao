/** Glasses, lenses, a mirror and a camera, with rays that follow the lens formula and the law of reflection. Five things in one file, and one movement, "Go", that works in all of them. */
import * as THREE from 'three';
import { gather } from './record.ts';
import { ball, group, mesh, paint, V } from './shapes.ts';
import { arrow, bright, capsule, child, clear, drawn, ease, film, flat, lay, light, PI, rod, slab, turned, type P2 } from './bench.ts';

const S = 8, F = 96, RAY = '#ffd34d';
/** Half the thickness of a lens at height y: thick in the middle for `mid` > `rim`, thin for the other. */
const half = (y: number, a: number, mid: number, rim: number) => rim + (mid - rim) * (1 - (y / a) ** 2);
/** A glass lens cut in half, so that its shape can be seen, in a thin ring. */
function glass(name: string, a: number, mid: number, rim: number, ring = '#c8a24a'): THREE.Group {
  const ys = Array.from({ length: 17 }, (_, i) => (i / 16) * a), left: P2[] = ys.map((y) => [-half(y, a, mid, rim), y]), right: P2[] = [...ys].reverse().map((y) => [half(y, a, mid, rim), y]), line = [...left, ...right];
  const all: P2[] = [...left.map(([x, y]) => [x, -y] as P2).reverse(), ...line.slice(1), ...right.map(([x, y]) => [x, -y] as P2).reverse().slice(1)];
  const edge = mesh(`${name}_edge`, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(all.map(([x, y]) => V(x, y, 0.002)), true, 'catmullrom', 0.1), 160, 0.009, 8, true), paint('#eaf8ff', 0.2));
  const hoop = mesh(`${name}_ring`, new THREE.TorusGeometry(a + 0.012, 0.022, 10, 48, PI), paint(ring, 0.3, { metalness: 0.4 })); hoop.rotation.set(0, PI / 2, PI / 2); hoop.rotation.order = 'YXZ'; hoop.rotation.set(-PI / 2, 0, 0); hoop.rotation.set(0, PI / 2, -PI / 2, 'YZX');
  return group(name, turned(`${name}_body`, line, clear('#8fd3f0', 0.4)), flat(`${name}_face`, all, clear('#bfeaff', 0.55), V(0, 0, -0.003)), edge, hoop);
}
/** The far tree and the near page, as the eye sees them: sharp, or blurred. */
const scene2 = (what: 'tree' | 'page', blur: number) => drawn(256, 256, (g) => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const d = c.getContext('2d')!;
  if (what === 'tree') {
    d.fillStyle = '#9ed8f5'; d.fillRect(0, 0, 256, 256); d.fillStyle = '#ffd34d'; d.beginPath(); d.arc(200, 58, 22, 0, 7); d.fill(); d.fillStyle = '#7ab648'; d.beginPath(); d.ellipse(128, 262, 220, 82, 0, 0, 7); d.fill(); d.fillStyle = '#7b4a26'; d.fillRect(112, 120, 26, 90); d.fillStyle = '#2f8f46'; for (const [x, y, r] of [[125, 92, 48], [88, 112, 34], [162, 112, 34]]) { d.beginPath(); d.arc(x, y, r, 0, 7); d.fill(); } d.fillStyle = '#d8372c'; for (const [x, y] of [[104, 84], [142, 74], [166, 114], [90, 122], [128, 112]]) { d.beginPath(); d.arc(x, y, 8, 0, 7); d.fill(); }
  } else { d.fillStyle = '#c8955e'; d.fillRect(0, 0, 256, 256); d.fillStyle = '#fffdf4'; d.fillRect(34, 20, 188, 216); d.fillStyle = '#1d2740'; d.font = '700 58px sans-serif'; d.textAlign = 'center'; d.fillText('1 2 3', 128, 92); d.fillText('4 5 6', 128, 154); d.fillText('7 8 9', 128, 216); }
  if (blur) g.filter = `blur(${blur}px)`; g.drawImage(c, blur ? -12 : 0, blur ? -12 : 0, blur ? 280 : 256, blur ? 280 : 256);
});
const disc = (name: string, map: THREE.Texture, at: THREE.Vector3) => mesh(name, new THREE.CircleGeometry(0.37, 48), new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0 }), at);
const hoop = (name: string, r: number, at: THREE.Vector3) => mesh(name, new THREE.TorusGeometry(r, 0.022, 10, 64), paint('#f4ead2', 0.5), at);

/** An eye cut in half. Its lens stands at x = 0, the back wall at x = DEEP. */
const DEEP = 1.1;
function eye(k: string): THREE.Object3D[] {
  const c = 0.38, R = 0.77, r = 0.72, arc = (rad: number, from: number, to: number, n = 28): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [c - rad * Math.cos(a), rad * Math.sin(a)]; }), open = 0.55, ring = (a: P2[], b: P2[]) => [...a, ...[...b].reverse()], under = (p: P2[]) => p.map(([x, y]) => [x, -y] as P2);
  const white = paint('#f6efe4', 0.5), wall = paint('#a8483f', 0.75), cut = paint('#f7d9c8', 0.7), outer = arc(R, open, PI), inner = arc(r, open, PI), lip = Math.sin(open) * R, front = c - Math.cos(open) * R;
  // The clear front, more curved than the ball behind it.
  const bulge: P2[] = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI * 0.5; return [front - 0.19 * Math.cos(a), lip * Math.sin(a)]; });
  const lens: P2[] = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * PI; return [-0.085 * Math.cos(a), 0.235 * Math.sin(a)]; }), whole = [...lens, ...under(lens).reverse()], net = arc(r - 0.012, 1.25, PI);
  const iris = [1, -1].map((s) => slab(`${k}_iris${s}`, 0.035, lip - 0.2, 0.03, 0.012, paint('#5b3a1e', 0.6), V(front + 0.05, s * (0.2 + (lip - 0.2) / 2), 0), 0.006)), back = turned(`${k}_irisback`, [[front + 0.05, 0.2], [front + 0.05, lip]], paint('#7d5230', 0.6));
  const nerve = capsule(`${k}_nerve`, V(c + R * 0.95, -0.1, -0.3), V(c + R + 0.14, -0.17, -0.36), 0.075, paint('#e9c65b', 0.6));
  return [
    group(`${k}_eye`, turned(`${k}_white`, outer, white), turned(`${k}_wall`, inner, wall), flat(`${k}_cut1`, ring(outer, inner), cut), flat(`${k}_cut2`, under(ring(outer, inner)), cut), turned(`${k}_cornea`, bulge, clear('#d9f3ff', 0.35)), mesh(`${k}_corneaedge`, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...under(bulge).reverse(), ...bulge.slice(1)].map(([x, y]) => V(x, y, 0))), 48, 0.012, 8), paint('#e6f7ff', 0.2)), ...iris, back, nerve),
    group(`${k}_eyelens`, turned(`${k}_lensbody`, lens, clear('#cfeefb', 0.6)), flat(`${k}_lensface`, whole, clear('#dff6ff', 0.75), V(0, 0, -0.004)), mesh(`${k}_lensedge`, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(whole.filter((_, i) => i !== 25).map(([x, y]) => V(x, y, 0.002)), true), 96, 0.009, 8, true), paint('#ffffff', 0.2))),
    group(`${k}_retina`, turned(`${k}_net`, net, paint('#ef8f6b', 0.7)), mesh(`${k}_netedge1`, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(net.map(([x, y]) => V(x - 0.012 * Math.sign(x - c), y, 0.004))), 60, 0.018, 8), paint('#ff9d73', 0.6)), mesh(`${k}_netedge2`, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(under(net).map(([x, y]) => V(x - 0.012 * Math.sign(x - c), y, 0.004))), 60, 0.018, 8), paint('#ff9d73', 0.6))),
  ];
}
/** A tree, 0.95 high, whose middle is at 0. */
function tree(name: string): THREE.Group {
  const green = paint('#2f9a4b', 0.7), g = new THREE.Group(); g.add(mesh('t', new THREE.CylinderGeometry(0.045, 0.07, 0.48, 16), paint('#8a5530', 0.8), V(0, -0.235, 0)), ball('a', 0.21, green, V(0, 0.265, 0), 24), ...[0, 1, 2, 3, 4].map((i) => ball('b', 0.15, green, V(Math.cos(i * 1.257) * 0.17, 0.12, Math.sin(i * 1.257) * 0.17), 20)), ...[0, 1, 2, 3, 4, 5, 6].map((i) => ball('c', 0.036, paint('#e23b2e', 0.4), V(Math.cos(i * 0.9 + 0.4) * 0.27, 0.05 + 0.055 * i, Math.sin(i * 0.9 + 0.4) * 0.27).multiply(V(1 - 0.05 * i, 1, 1 - 0.05 * i)), 12))); g.updateMatrixWorld(true);
  return group(name, ...gather([g]).map((m, i) => { m.name = `${name}_${i}`; return m; }));
}

export default () => {
  const scene = new THREE.Group(), tracks: THREE.KeyframeTrack[] = [], yellow = bright(RAY, 0.75), sharp = bright('#ff4b36', 0.35), thin = bright('#c9b27a', 0.4), wave = (t: number) => 0.5 - 0.5 * Math.cos(2 * PI * t);

  // One dark wall behind them all, so that light can be seen. It belongs to no kind, so the view is fitted to what stands before it.
  scene.add(slab('wall', 4.1, 2.72, 0.09, 0.16, paint('#22324f', 0.9), V(0.03, 0.03, -1.12), 0.03));

  // 1 and 2: an eye that is too long or too short for its lens. Everything the eye bends is drawn at its lens, and thin lenses are counted from there.
  const X = 0.35, GAP = 0.55, heights = [-1, -0.5, 0, 0.5, 1];
  const eyes = (k: string, near: number, v: number, high: number, map: 'tree' | 'page') => {
    // near: how far the thing is from the eye's lens. v: where this eye brings its light together without glasses.
    const f = 1 / (1 / near + 1 / v), seem = 1 / (1 / f - 1 / DEEP), fg = 1 / (1 / (near - GAP) - 1 / (seem - GAP)), rays = light(`${k}_rays`, 5, 4, { color: () => yellow, drops: 4 }), far = -1.6;
    const path = (worn: boolean) => heights.map((n) => {
      const start = Number.isFinite(near) ? V(X - near, 0) : V(far, n * high), rise = Number.isFinite(near) ? (n * high) / near : 0, g = V(X - GAP, Number.isFinite(near) ? rise * (near - GAP) : n * high), at = worn ? g.y + (g.y / (seem - GAP)) * GAP : g.y + rise * GAP, e = V(X, at), to = worn ? DEEP : v, end = (x: number) => V(X + x, at * (1 - x / to));
      return worn || v > DEEP ? [start, g, e, end(DEEP), end(DEEP)] : [start, g, e, end(v), end(DEEP)];
    });
    const spec = glass(`${k}_glasses`, 0.31, fg < 0 ? 0.022 : 0.085, fg < 0 ? 0.085 : 0.02, '#d0453a'), focus = ball(`${k}_focus`, 0.058, sharp, V(X + v, 0, 0), 20), spot = ball(`${k}_spot`, 1, bright('#fff0b8', 0.8), V(X + DEEP - 0.012, 0, 0), 24), wide = Math.abs(high * (1 - DEEP / v));
    const blurred = disc(`${k}_blurred`, scene2(map, 11), V(-1.15, 0.6, -0.66)), good = disc(`${k}_good`, scene2(map, 0), V(-1.15, 0.6, -0.66)), behind = v > DEEP ? [-1, 0, 1].map((n) => rod(`${k}_behind${n}`, 0.009, thin, true)) : [];
    const inside = eye(k); inside.forEach((o) => { o.position.x = X; });
    const book = Number.isFinite(near) ? [slab(`${k}_book`, 0.05, 0.44, 0.36, 0.02, paint('#3f7fc4', 0.7), V(X - near - 0.035, 0, 0), 0.01), slab(`${k}_page`, 0.012, 0.38, 0.31, 0.004, paint('#fffdf4', 0.8), V(X - near - 0.006, 0, 0), 0.002)] : [];
    scene.add(group(k, ...inside, spec, rays.o, group(`${k}_point`, focus, spot, ...behind), group(`${k}_sight`, blurred, good, hoop(`${k}_hoop`, 0.375, V(-1.15, 0.6, -0.64))), ...(book.length ? [group(`${k}_thing`, ...book)] : [])));
    const set = (worn: boolean, t?: number) => { rays.set(path(worn), t, 2, 1 / F); spec.position.set(...(worn ? [X - GAP, 0, 0] : [X - GAP - 0.55, -0.7, 0]) as [number, number, number]); focus.position.x = X + (worn ? DEEP - 0.02 : v); spot.scale.set(0.022, worn ? 0.03 : wide + 0.02, worn ? 0.03 : wide + 0.02); blurred.scale.setScalar(worn ? 0.001 : 1); good.scale.setScalar(worn ? 1 : 0.001); behind.forEach((o, i) => { const y = (i - 1) * high * (1 - DEEP / v); if (worn) lay(o, V(X + DEEP - 0.02, 0), V(X + DEEP + 0.001, 0)); else lay(o, V(X + DEEP, y), V(X + v, 0)); }); };
    tracks.push(...film(S, F, [...rays.moving, spec, focus, spot, blurred, good, ...behind], () => set(false), (t) => set(true, t)));
  };
  eyes('shortsight', Infinity, 0.7, 0.155, 'tree'); eyes('longsight', 1.95, 1.4, 0.19, 'page');

  // 3: a convex and a concave lens. The light bends where it goes in and where it comes out.
  { const k = 'lenses', x0 = -1.6, x1 = 1.6, at = -0.35, A = 0.36, up = 0.56, down = -0.54, f = 1.15, g = -1.2;
    const bend = (y: number, h: number, focus: number, mid: number, rim: number, on: boolean) => { const s = half(h, A, mid, rim), slope = -h / focus, out = h + slope * 0.5 * 2 * s, e = half(out, A, mid, rim), line = (x: number) => (focus > 0 ? out * (1 - (x - e) / (focus - e)) : out + (out / (-focus + e)) * (x - e)); return [V(x0, y + h), V(at - s, y + h), V(at + e, y + out), ...(on ? [V(at + focus, y)] : []), V(x1, y + line(x1 - at))]; };
    const a = light(`${k}_raysa`, 5, 4, { color: () => yellow, drops: 4 }), b = light(`${k}_raysb`, 5, 3, { color: () => yellow, drops: 4 }), pa = heights.map((n) => bend(up, n * 0.27, f, 0.115, 0.02, true)), pb = heights.map((n) => bend(down, n * 0.17, g, 0.025, 0.105, false)), more = [-1, -0.5, 0.5, 1].map((n, i) => { const p = pb[heights.indexOf(n)]; return lay(rod(`${k}_seem${i}`, 0.008, thin, true), V(at + g, down), p[2]); });
    const convex = glass(`${k}_convex`, A, 0.115, 0.02), concave = glass(`${k}_concave`, A, 0.025, 0.105); convex.position.set(at, up, 0); concave.position.set(at, down, 0);
    scene.add(group(k, convex, concave, a.o, b.o, group(`${k}_point`, ball(`${k}_focus`, 0.06, sharp, V(at + f, up, 0), 20), ball(`${k}_focus2`, 0.034, thin, V(at + g, down, 0), 20), ...more)));
    tracks.push(...film(S, F, [...a.moving, ...b.moving], () => { a.set(pa); b.set(pb); }, (t) => { a.set(pa, t, 2, 1 / F); b.set(pb, t, 2, 1 / F); })); }

  // 4: a child before a flat mirror. The mirror stands at x = 0; everything behind it is as far away as what is before it.
  { const k = 'mirror', size = 1.32, floor = -0.92, high = V(-0.24, 0.5, 0.2), kid = (n: string) => { const c = child(`${n}_kid`, { shirt: '#f0a92e', legs: '#2f5fa8', girl: true, right: high }), toy = ball(`${n}_toy`, 0.062, paint('#2b9fe0', 0.35), high.clone().add(V(0, 0.085, 0)), 20); return group(n, c, toy); };
    const place = (o: THREE.Object3D) => { o.rotation.y = PI / 2; o.scale.setScalar(size); return o; }, before = group(`${k}_before`, place(kid(`${k}_child`))), after = group(`${k}_after`, place(kid(`${k}_twin`))); after.scale.x = -1;
    const pointers = (n: string, to: THREE.Object3D) => { const f = arrow(`${n}_front`, 0.024, paint('#ff5a3c', 0.5)), s = arrow(`${n}_side`, 0.024, paint('#3ecf74', 0.5)); f.set(V(0.16, 0.03, 0), V(0.56, 0.03, 0)); s.set(V(0, 0.03, 0.2), V(0, 0.03, 0.72)); to.add(f.o, s.o); }; pointers(`${k}_a`, before); pointers(`${k}_b`, after);
    const frame = paint('#8a5a34', 0.6), D = 1.15, H = 1.78, pane = slab(`${k}_pane`, 0.02, H, D, 0.004, clear('#a9dcef', 0.3, { roughness: 0.02 }), V(0, floor + H / 2 + 0.05, 0), 0.004), rim = [...[-1, 1].map((s) => slab(`${k}_post${s}`, 0.07, H + 0.14, 0.07, 0.02, frame, V(0, floor + H / 2 + 0.05, s * (D / 2 + 0.03)))), ...[0, 1].map((s) => slab(`${k}_bar${s}`, 0.07, 0.07, D + 0.12, 0.02, frame, V(0, floor + 0.05 + s * H, 0)))];
    const rays = light(`${k}_rays`, 1, 2, { color: () => yellow, r: 0.017, drops: 5 }), seem = rod(`${k}_seem`, 0.012, thin, true), P = V(high.z, high.y + 0.085, -high.x).multiplyScalar(size), E = V(0.16, 0.835, 0.06).multiplyScalar(size);
    const set = (t?: number) => { const x = -1.0 + 0.32 * (t === undefined ? 0 : wave(t)), p = V(x + P.x, floor + P.y, P.z), e = V(x + E.x, floor + E.y, E.z), q = V(-p.x, p.y, p.z), m = q.clone().lerp(e, q.x / (q.x - e.x)); before.position.set(x, floor, 0); after.position.set(-x, floor, 0); rays.set([[p, m, e]], t, 2, 1 / F); lay(seem, m, q); };
    const all = group(`${k}_all`, before, after, group(`${k}_glass`, pane, ...rim), rays.o, seem); all.rotation.y = 0.56; all.position.z = 0.05; scene.add(group(k, slab(`${k}_floor`, 3.1, 0.08, 1.95, 0.03, paint('#33507c', 0.9), V(0.03, floor - 0.045, -0.02)), all));
    tracks.push(...film(S, F, [before, after, ...rays.moving, seem], () => set(), set)); }

  // 5: a camera. The thing comes closer, and the lens moves so that u and v still fit its focal length.
  { const k = 'camera', back = 1.02, f = 0.5, A = 0.3, floor = -0.8, body = paint('#3c4350', 0.6), trim = paint('#59626f', 0.6);
    const thing = tree(`${k}_tree`), copy = tree(`${k}_copy`), lens = group(`${k}_lensat`, glass(`${k}_convex`, A, 0.11, 0.02, '#aeb8c4')), a = light(`${k}_raysa`, 3, 2, { color: () => yellow, drops: 3 }), b = light(`${k}_raysb`, 3, 2, { color: () => bright('#7fd8ff', 0.7), drops: 3 });
    const set = (t?: number) => { const x = -1.32 + 0.28 * (t === undefined ? 0 : wave(t)), T = back - x, v = (T - Math.sqrt(T * T - 4 * T * f)) / 2, m = v / (T - v), l = back - v; thing.position.set(x, 0, 0); lens.position.x = l; copy.position.set(back - 0.02, 0, 0); copy.scale.set(0.05, -m, m); [[a, 0.46], [b, -0.46]].forEach(([r, h]) => (r as typeof a).set([-0.2, 0, 0.2].map((y) => [V(x, h as number), V(l, y), V(back - 0.02, -(h as number) * m)]), t, 2, 1 / F)); };
    const from = 0.2, to = back + 0.16, long = to - from, box = group(`${k}_box`, slab(`${k}_side`, long, 0.98, 0.05, 0.05, body, V((from + to) / 2, 0, -0.42)), slab(`${k}_top`, long, 0.05, 0.84, 0.02, body, V((from + to) / 2, 0.49, 0)), slab(`${k}_low`, long, 0.05, 0.84, 0.02, body, V((from + to) / 2, -0.49, 0)), slab(`${k}_rear`, 0.05, 0.98, 0.84, 0.02, body, V(to, 0, 0)), ...[1, -1].map((s) => slab(`${k}_lip${s}`, 0.05, 0.15, 0.84, 0.02, body, V(from, s * 0.42, 0))), slab(`${k}_button`, 0.14, 0.07, 0.14, 0.03, paint('#e2483c', 0.5), V(0.9, 0.54, 0)), slab(`${k}_bump`, 0.4, 0.14, 0.4, 0.04, trim, V(0.5, 0.57, -0.05)));
    const stand = slab(`${k}_stand`, long * 0.7, -floor - 0.52, 0.4, 0.02, trim, V((from + to) / 2, (floor - 0.52) / 2, -0.1)), ground = slab(`${k}_ground`, 3.1, 0.08, 1.8, 0.03, paint('#33507c', 0.9), V(0.03, floor - 0.045, -0.12)), hill = mesh(`${k}_hill`, new THREE.CylinderGeometry(0.34, 0.42, 0.33, 32), paint('#6fae4e', 0.9), V(0, -0.635, 0)); thing.add(hill);
    const all = group(`${k}_all`, group(`${k}_thing`, thing), group(`${k}_image`, copy), lens, a.o, b.o, box, stand, slab(`${k}_sensor`, 0.05, 0.86, 0.72, 0.02, paint('#3fb6a8', 0.4), V(back + 0.03, 0, 0), 0.01)); all.rotation.y = 0.5; all.position.set(0.12, 0.04, 0); scene.add(group(k, ground, all));
    tracks.push(...film(S, F, [thing, copy, lens, ...a.moving, ...b.moving], () => set(), set)); }
  return { scene, animations: [new THREE.AnimationClip('Go', S, tracks)] };
};
