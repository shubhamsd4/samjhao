/** Round, grown-looking shapes for models of our own: a shape is said as a function that tells how far a point is from its skin (below 0 is inside), and `solid` puts a net over it.
 * What comes out is closed, so `halve` in human-atlas.ts can cut it open with a clean face. */
import * as THREE from 'three';

export type Skin = (x: number, y: number, z: number) => number;
type P3 = [number, number, number];
/** The net over a shape between two corners, with this much between its threads. */
export function solid(f: Skin, from: P3, to: P3, step: number): THREE.BufferGeometry {
  const n = [0, 1, 2].map((c) => Math.ceil((to[c] - from[c]) / step) + 1), [X, Y, Z] = n, at = (i: number, j: number, k: number) => i + X * (j + Y * k), val = new Float32Array(X * Y * Z), own = new Int32Array(X * Y * Z).fill(-1), pos: number[] = [], idx: number[] = [], e = step * 0.25;
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) val[at(i, j, k)] = f(from[0] + i * step, from[1] + j * step, from[2] + k * step) || 1e-9;
  const slope = (x: number, y: number, z: number): P3 => [(f(x + e, y, z) - f(x - e, y, z)) / (2 * e), (f(x, y + e, z) - f(x, y - e, z)) / (2 * e), (f(x, y, z + e) - f(x, y, z - e)) / (2 * e)];
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let x = 0, y = 0, z = 0, m = 0; const edge = (a: P3, b: P3) => { const p = val[at(i + a[0], j + a[1], k + a[2])], q = val[at(i + b[0], j + b[1], k + b[2])]; if (p < 0 === q < 0) return; const t = p / (p - q); x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; m++; };
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { edge([0, u, v], [1, u, v]); edge([u, 0, v], [u, 1, v]); edge([u, v, 0], [u, v, 1]); } if (!m) continue;
    let q: P3 = [from[0] + (i + x / m) * step, from[1] + (j + y / m) * step, from[2] + (k + z / m) * step];
    for (let r = 0; r < 2; r++) { const g = slope(...q), l = g[0] ** 2 + g[1] ** 2 + g[2] ** 2; if (l < 0.05) break; const d = Math.max(-step * 0.5, Math.min(step * 0.5, f(...q) / l)); q = [q[0] - g[0] * d, q[1] - g[1] * d, q[2] - g[2] * d]; }
    own[at(i, j, k)] = pos.length / 3; pos.push(...q);
  }
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
    const a = val[at(i, j, k)] < 0, quad = (p: number, q: number, r: number, s: number) => { if (Math.min(p, q, r, s) < 0) return; if (a) idx.push(p, q, r, p, r, s); else idx.push(p, r, q, p, s, r); };
    if (a !== val[at(i + 1, j, k)] < 0) quad(own[at(i, j - 1, k - 1)], own[at(i, j, k - 1)], own[at(i, j, k)], own[at(i, j - 1, k)]);
    if (a !== val[at(i, j + 1, k)] < 0) quad(own[at(i - 1, j, k - 1)], own[at(i - 1, j, k)], own[at(i, j, k)], own[at(i, j, k - 1)]);
    if (a !== val[at(i, j, k + 1)] < 0) quad(own[at(i - 1, j - 1, k)], own[at(i, j - 1, k)], own[at(i, j, k)], own[at(i - 1, j, k)]);
  }
  const nor: number[] = []; for (let i = 0; i < pos.length; i += 3) { const g = slope(pos[i], pos[i + 1], pos[i + 2]), l = Math.hypot(...g) || 1; nor.push(g[0] / l, g[1] / l, g[2] / l); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g.setIndex(idx);
}
/** Joins shapes, rounded over by `k` where they meet. */
export const melt = (k: number, ...list: Skin[]): Skin => (x, y, z) => { let d = list[0](x, y, z); for (let i = 1; i < list.length; i++) { const b = list[i](x, y, z), h = Math.max(k - Math.abs(d - b), 0) / k; d = Math.min(d, b) - h * h * k * 0.25; } return d; };
/** The first without the others, with an edge rounded by `k`. */
export const less = (k: number, a: Skin, ...list: Skin[]): Skin => (x, y, z) => { let d = a(x, y, z); for (const l of list) { const b = -l(x, y, z), h = Math.max(k - Math.abs(d - b), 0) / k; d = Math.max(d, b) + h * h * k * 0.25; } return d; };
export const both = (k: number, a: Skin, b: Skin): Skin => (x, y, z) => { const p = a(x, y, z), q = b(x, y, z), h = Math.max(k - Math.abs(p - q), 0) / k; return Math.max(p, q) + h * h * k * 0.25; };
export const grow = (a: Skin, by: number): Skin => (x, y, z) => a(x, y, z) - by;
export const orb = (cx: number, cy: number, cz: number, r: number): Skin => (x, y, z) => Math.hypot(x - cx, y - cy, z - cz) - r;
/** A ball that is longer one way than another. */
export const egg = (c: P3, r: P3): Skin => { const s = Math.min(...r); return (x, y, z) => { const a = Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]), b = Math.hypot((x - c[0]) / r[0] ** 2, (y - c[1]) / r[1] ** 2, (z - c[2]) / r[2] ** 2); return b < 1e-6 ? -s : (a * (a - 1)) / b; }; };
export const brick = (c: P3, half: P3, round: number): Skin => (x, y, z) => { const a = Math.abs(x - c[0]) - half[0] + round, b = Math.abs(y - c[1]) - half[1] + round, d = Math.abs(z - c[2]) - half[2] + round; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - round; };
/** A pipe through these points. The fourth number of a point is how thick it is there. */
export const pipe = (...p: [number, number, number, number][]): Skin => (x, y, z) => { let d = 1e9; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz || 1))); d = Math.min(d, Math.hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - a[3] - (b[3] - a[3]) * t); } return d; };
/** The same points as a soft curve, for `pipe`. */
export const curve = (p: [number, number, number, number][], n = 24): [number, number, number, number][] => { const c = new THREE.CatmullRomCurve3(p.map((a) => new THREE.Vector3(a[0], a[1], a[2]))); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = c.getPoint(t), at = t * (p.length - 1), k = Math.min(p.length - 2, Math.floor(at)); return [q.x, q.y, q.z, p[k][3] + (p[k + 1][3] - p[k][3]) * (at - k)]; }); };

/** A tube whose thickness and colour may change along its way. */
export function hose(points: THREE.Vector3[], r: (t: number) => number, m: THREE.MeshStandardMaterial, color?: (t: number) => string, steps = 64, sides = 14, closed = false): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(points, closed), g = new THREE.TubeGeometry(c, steps, 1, sides, closed), p = g.attributes.position, C: number[] = [], k = new THREE.Color(), mid = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) { const t = i / steps; c.getPointAt(closed ? t % 1 : t, mid); if (color) k.set(color(t)); for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; v.fromBufferAttribute(p, n).sub(mid).multiplyScalar(r(t)).add(mid); p.setXYZ(n, v.x, v.y, v.z); C.push(k.r, k.g, k.b); } }
  if (color) { g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); m.vertexColors = true; } g.deleteAttribute('uv'); return g;
}
/** 0 before a, 1 after b, softly in between. */
export const ease = (a: number, b: number, t: number) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
/** A colour between two. */
export const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))).getHexString()}`;
