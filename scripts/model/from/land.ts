/** Helpers for our own models of nature: blocks of land that are cut at the sides, clouds, trees, arrows, and small things that travel along a line. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { dice, group, mesh, paint, V } from './shapes.ts';

type G = THREE.BufferGeometry;
export const TINY = 0.001;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** From 0 at a to 1 at b, softly. */
export const soft = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const tint = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k));
/** Soft hills, the same every time, from -1 to 1. */
export const hills = (x: number, z: number) => (Math.sin(x * 2.1 + 1.3 * Math.sin(z * 1.7)) + Math.sin(z * 2.7 + 1.1 * Math.sin(x * 1.3 + 2)) + 0.5 * Math.sin(x * 5.3 + z * 4.1) + 0.35 * Math.sin(x * 9.1 - z * 7.7 + 1)) / 2.85;

/** Colours for every point, stored small. */
export function colour(g: G, at: (i: number, p: THREE.Vector3) => THREE.Color) {
  const P = g.attributes.position, C = new Uint16Array(P.count * 3), p = V(); for (let i = 0; i < P.count; i++) { const c = at(i, p.fromBufferAttribute(P, i)); C.set([c.r, c.g, c.b].map((x) => Math.round(clamp(x) * 65535)), i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); return g;
}
export const painted = (roughness = 0.85, more: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, ...more });
/** Several shapes as one, each with its colour. */
export const joined = (list: [G, string][]) => mergeGeometries(list.map(([g, c]) => { const o = g.index ? g.clone() : mergeVertices(g); o.deleteAttribute('uv'); const k = new THREE.Color(c); return colour(o, () => k); }))!;
export const moved = (g: G, x: number, y: number, z: number, s: number | [number, number, number] = 1, turn: [number, number, number] = [0, 0, 0]) => g.clone().applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), typeof s === 'number' ? V(s, s, s) : V(...s)));
/** A round shape with few, evenly spread points. */
export const bead = (detail = 2): G => { const g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g); m.setAttribute('normal', m.attributes.position.clone()); return m; };
/** A living cell: a box with very round corners. */
export function cell(x: number, y: number, z: number, square = 0.55, fine = 20): G { const g = new THREE.SphereGeometry(1, fine, Math.round(fine * 0.7)), P = g.attributes.position, f = (v: number) => Math.sign(v) * Math.abs(v) ** square; for (let i = 0; i < P.count; i++) P.setXYZ(i, f(P.getX(i)) * x, f(P.getY(i)) * y, f(P.getZ(i)) * z); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m; }

export interface Block { w: number; d: number; nx: number; nz: number; h: (x: number, z: number) => number }
/** The top of a block of land. */
export function top(b: Block, color?: (x: number, z: number, y: number, steep: number) => THREE.Color): G {
  const { w, d, nx, nz, h } = b, P: number[] = [], N: number[] = [], I: number[] = [], C: THREE.Color[] = [], e = 0.012;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * w, z = (j / nz - 0.5) * d, y = h(x, z), n = V(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize(); P.push(x, y, z); N.push(n.x, n.y, n.z); if (color) C.push(color(x, z, y, 1 - n.y)); if (i < nx && j < nz) { const a = j * (nx + 1) + i, c = a + nx + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return color ? colour(g, (i) => C[i]) : g;
}
/** One layer of the ground, as it shows on the four sides of the block. */
export function band(b: Block, from: (x: number, z: number) => number, to: (x: number, z: number) => number, color: string, out = 0, color2 = color): G {
  const P: number[] = [], N: number[] = [], I: number[] = [], C: THREE.Color[] = [], hi = new THREE.Color(color), lo = new THREE.Color(color2), W = b.w / 2 + out, D = b.d / 2 + out;
  for (const [ax, az, bx, bz, nx, nz, n] of [[-W, D, W, D, 0, 1, b.nx], [W, D, W, -D, 1, 0, b.nz], [W, -D, -W, -D, 0, -1, b.nx], [-W, -D, -W, D, -1, 0, b.nz]]) { const at = P.length / 3; for (let i = 0; i <= n; i++) { const x = mix(ax, bx, i / n), z = mix(az, bz, i / n), qx = clamp(x, -b.w / 2, b.w / 2), qz = clamp(z, -b.d / 2, b.d / 2), y1 = from(qx, qz), y0 = Math.min(y1, to(qx, qz)); P.push(x, y1, z, x, y0, z); N.push(nx, 0, nz, nx, 0, nz); C.push(hi, lo); if (i < n) { const a = at + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return colour(g, (i) => C[i]);
}
/** The flat underside of a block. */
export const under = (b: Block, y: number, color: string) => { const m = mesh('under', new THREE.PlaneGeometry(b.w, b.d), paint(color, 1), V(0, y, 0)); m.rotation.x = Math.PI / 2; return m; };

/** A cloud of round puffs with a flat, darker underside. */
export function cloud(puffs: number[][], white = '#ffffff', grey = '#b9c6d6', flat = -Infinity, detail = 3): G {
  const one = bead(detail), g = mergeGeometries(puffs.map(([x, y, z, r]) => moved(one, x, y, z, r)))!, P = g.attributes.position, N = g.attributes.normal; g.computeBoundingBox(); const lo = Math.max(flat, g.boundingBox!.min.y), hi = g.boundingBox!.max.y;
  for (let i = 0; i < P.count; i++) if (P.getY(i) < flat) { P.setY(i, flat); N.setXYZ(i, 0, -1, 0); }
  return colour(g, (i, p) => tint(grey, white, soft(0, 0.55, (p.y - lo) / (hi - lo)) * 0.6 + 0.4 * soft(-0.5, 0.6, N.getY(i))));
}
/** Puffs spread in a long flat heap. */
export const heap = (n: number, x: number, y: number, z: number, r: number, seed = 5) => { const roll = dice(seed); return Array.from({ length: n }, (_, i) => { const a = i * 2.4, k = Math.sqrt((i + 0.3) / n), s = 1 - 0.55 * k; return [Math.cos(a) * k * x, s * y * (0.5 + 0.5 * roll()), Math.sin(a) * k * z, r * s * (0.85 + 0.3 * roll())]; }); };
/** A round tree or a fir tree. */
export const tree = (x: number, y: number, z: number, s: number, fir = false, leaf = fir ? '#3f7f46' : '#5a9e3c'): [G, string][] => [[moved(new THREE.CylinderGeometry(0.12, 0.17, 0.7, 7), x, y + 0.3 * s, z, s), '#7a5233'], ...(fir ? [0, 1, 2].map((i): [G, string] => [moved(new THREE.ConeGeometry(0.62 - i * 0.14, 0.85, 9), x, y + (0.85 + i * 0.45) * s, z, s), leaf]) : [[0, 1.0, 0, 0.55], [0.34, 0.85, 0.12, 0.38], [-0.32, 0.88, -0.1, 0.4]].map(([a, b, c, r]): [G, string] => [moved(bead(1), x + a * s, y + b * s, z + c * s, r * s), leaf]))];
/** A drop of water that falls with its round side first. */
export const drop = (r = 1): G => new THREE.LatheGeometry(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return new THREE.Vector2(Math.max(1e-4, r * Math.sin(a) * (i < 5 ? 1 : 0.35 + 0.65 * Math.sin(a) ** 1.2)), -r * Math.cos(a) * (i < 5 ? 1 : 1.75)); }), 14);
/** An arrow of length 1 that points up. */
export const arrow = (thick = 0.12): G => { const g = mergeGeometries([new THREE.CylinderGeometry(thick, thick * 0.75, 0.6, 12).translate(0, -0.2, 0), new THREE.ConeGeometry(thick * 2.3, 0.42, 18).translate(0, 0.29, 0)])!; g.deleteAttribute('uv'); return g; };

/** A ribbon along a line, such as a river: how wide it is at each place, from 0 to 1. */
export function ribbon(line: THREE.Vector3[], wide: (s: number) => number, lift = 0, across = 4): G {
  const P: number[] = [], I: number[] = [], n = line.length - 1; line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n, i + 1)], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1, w = wide(i / n); for (let k = 0; k <= across; k++) { const q = (k / across - 0.5) * 2 * w; P.push(p.x - (z / l) * q, p.y + lift, p.z + (x / l) * q); if (i < n && k < across) { const u = i * (across + 1) + k, v = u + across + 1; I.push(u, u + 1, v, u + 1, v + 1, v); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const line = (points: THREE.Vector3[], n = 60) => new THREE.CatmullRomCurve3(points, false, 'centripetal').getSpacedPoints(n);
/** The nearest place on a line, seen from above: how far it is, how high the line is there, and how far along it is, from 0 to 1. */
export function near(l: THREE.Vector3[], x: number, z: number) { let d = Infinity, y = 0, s = 0; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], ux = b.x - a.x, uz = b.z - a.z, k = clamp(((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz || 1)), q = Math.hypot(a.x + ux * k - x, a.z + uz * k - z); if (q < d) { d = q; y = mix(a.y, b.y, k); s = (i + k) / (l.length - 1); } } return { d, y, s }; }

/** One shape that changes into others. The first is how it is at rest. */
export function changing(name: string, list: G[], m: THREE.Material) { const g = list[0].clone(); g.morphAttributes.position = list.slice(1).map((x) => x.attributes.position.clone()); g.morphAttributes.normal = list.slice(1).map((x) => x.attributes.normal.clone()); const o = new THREE.Mesh(g, m); o.name = name; o.updateMorphTargets(); return o; }
/** Its change over time: at each moment, from 0 to 1, how much there is of each of the others. */
export const change = (o: THREE.Mesh, seconds: number, keys: [number, number[]][]) => new THREE.NumberKeyframeTrack(`${o.name}.morphTargetInfluences`, keys.map(([t]) => t * seconds), keys.flatMap(([, w]) => w));
/** Which of the shapes shows at u, from 0 to 1, when they follow each other in even steps and the first is at 0. */
export const steps = (u: number, n: number) => { const x = clamp(u) * n; return Array.from({ length: n }, (_, i) => Math.max(0, 1 - Math.abs(x - i - 1))); };
export const sizes = (o: THREE.Object3D, seconds: number, keys: [number, number | [number, number, number]][]) => new THREE.VectorKeyframeTrack(`${o.name}.scale`, keys.map(([t]) => t * seconds), keys.flatMap(([, s]) => (typeof s === 'number' ? [s, s, s] : s).map((x) => Math.max(TINY, x))));
export const places = (o: THREE.Object3D, seconds: number, keys: [number, THREE.Vector3][]) => new THREE.VectorKeyframeTrack(`${o.name}.position`, keys.map(([t]) => t * seconds), keys.flatMap(([, p]) => p.toArray()));

export interface Trip { o: THREE.Object3D; path: THREE.Vector3[]; /** Where on its way it begins, from 0 to 1. */ from: number; aim: boolean; size: number }
/** Small things spread along a line. At rest they are too small to see. */
export function crowd(name: string, n: number, g: G, m: THREE.Material, path: THREE.Vector3[], size = 1, aim = false, shift = 0): { o: THREE.Group; trips: Trip[] } {
  const trips = Array.from({ length: n }, (_, i): Trip => { const o = mesh(`${name}_${i}`, g, m), from = ((i + 0.5) / n + shift) % 1; put({ o, path, from, aim, size }, from); o.scale.setScalar(TINY); return { o, path, from, aim, size }; }); return { o: group(name, ...trips.map((t) => t.o)), trips };
}
const UP = V(0, 1, 0);
const spot = (p: THREE.Vector3[], u: number) => { const x = clamp(u) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x)); return p[i].clone().lerp(p[i + 1], x - i); };
const way = (p: THREE.Vector3[], u: number) => new THREE.Quaternion().setFromUnitVectors(UP, spot(p, u + 0.04).sub(spot(p, u - 0.04)).normalize());
const put = (t: Trip, u: number) => { t.o.position.copy(spot(t.path, u)); if (t.aim) t.o.quaternion.copy(way(t.path, u)); };
/** Films them going along their line `rounds` times. `gate` says how much of them there is at each moment, from 0 to 1. */
export function travel(list: Trip[], seconds: number, rounds = 1, gate?: (t: number) => number, edge = 0.1): THREE.KeyframeTrack[] {
  return list.flatMap((t) => {
    const keys = (us: number[]) => { const out: [number, number][] = [[0, t.from]]; for (let r = 0; r <= rounds; r++) for (const u of us) { const at = (r + u - t.from) / rounds + (u === 0 ? 2e-4 : 0); if (at > 1e-3 && at < 1 - 1e-3) out.push([at, u]); } out.push([1, t.from || 1]); return out.sort((a, b) => a[0] - b[0]).filter((k, i, a) => !i || k[0] - a[i - 1][0] > 1e-5); };
    const n = t.path.length - 1, where = keys(Array.from({ length: n + 1 }, (_, i) => i / n)), big = (u: number) => clamp(Math.min(u, 1 - u) / edge) * t.size;
    const turns = keys([0, edge, 1 - edge, 1]).map(([x, u]): [number, number] => [x, big(u) * (gate?.(x) ?? 1)]), size = !gate ? turns : [...turns, ...Array.from({ length: 48 }, (_, i): [number, number] => { const x = (i + 0.5) / 48; return [x, big((x * rounds + t.from) % 1) * gate(x)]; })].sort((a, b) => a[0] - b[0]).filter((k, i, a) => !i || k[0] - a[i - 1][0] > 1e-5);
    const tracks: THREE.KeyframeTrack[] = [new THREE.VectorKeyframeTrack(`${t.o.name}.position`, where.map(([x]) => x * seconds), where.flatMap(([, u]) => spot(t.path, u).toArray())), sizes(t.o, seconds, size)];
    if (t.aim) tracks.push(new THREE.QuaternionKeyframeTrack(`${t.o.name}.quaternion`, where.map(([x]) => x * seconds), where.flatMap(([, u]) => way(t.path, u).toArray()))); return tracks;
  });
}
