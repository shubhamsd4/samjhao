/** Shared by the cells of https://github.com/bexonia/learn-biology (MIT, commit 8515199). --source is the folder with its src/pages.
 *  Its pages draw millions of molecules with shaders of their own, which no file can hold. We take the functions that build its shapes,
 *  and lay the shapes out on one open face, the way a school book draws a cell. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type G = THREE.BufferGeometry; type XY = [number, number];

/** The same numbers every time. */
export function dice(seed: number) {
  let s = seed; const rand = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { rand, rr: (a: number, b: number) => a + (b - a) * rand() };
}

/** Runs only the named pieces of one of its pages, each from one text up to another, and gives back what they define. */
export async function theirs(page: string, pieces: [string, string][], give: Record<string, unknown>, want: string): Promise<any> {
  const r = await fetch(`/given/src/pages/${page}.ts`), text = await r.text(); if (!r.ok) throw new Error(`src/pages/${page}.ts is not in the --source folder.`);
  const code = pieces.map(([a, b]) => { const i = text.indexOf(a), j = text.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error(`${page} has changed: "${a}" is not there.`); return text.slice(i, j); }).join('\n');
  return new Function(...Object.keys(give), `${code}\nreturn ${want};`)(...Object.values(give));
}
/** Its geometry helpers: noise, tubes along a curve, lumpy balls. */
export const helpers = (page: string, rand: () => number) => theirs(page, [['const rand = random.rand;', '// a tileable bump texture']], { THREE, mergeVertices, random: { rand } }, '{ rand, rr, randDir, fbm, ptFrames, sweepGeo, smoothSeams, blobGeo, cylM, atS }');

export const wet = (color: string, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3, ...o });
export const glass = (color: string, opacity = 0.26) => wet(color, { transparent: true, opacity, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12, depthWrite: false });

/** Only place, direction and colour, so that everything can be joined. */
export function plain(g: G, color?: THREE.Color): G {
  const src = g.index ? g : mergeVertices(g), o = new THREE.BufferGeometry(); o.setAttribute('position', src.attributes.position.clone()); if (src.attributes.normal) o.setAttribute('normal', src.attributes.normal.clone()); else { o.setIndex(src.index); o.computeVertexNormals(); }
  o.setIndex(Array.from(src.index!.array)); const n = src.attributes.position.count;
  if (color) o.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => color.toArray()).flat()), 3)); return o;
}
export const merge = (list: G[]): G => mergeGeometries(list)!;
/** One shape at many places, as one shape. */
export const many = (g: G, at: THREE.Matrix4[], cols?: THREE.Color[]): G => merge(at.map((m, i) => plain(g, cols?.[i]).applyMatrix4(m)));
export const painted = (m: THREE.MeshPhysicalMaterial) => { const c = m.clone(); c.vertexColors = true; c.color.set('#ffffff'); return c; };
/** A stand-in for its instanced shapes. */
export const instanced = (g: G, m: THREE.MeshPhysicalMaterial, at: THREE.Matrix4[], cols?: THREE.Color[]) => new THREE.Mesh(at.length ? many(g, at, cols) : new THREE.BufferGeometry(), cols ? painted(m) : m);
/** A round shape without the hard edges of the few triangles it has. */
export const bead = (detail = 1): G => { const g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g); m.computeVertexNormals(); return m; };

/** Cuts a shape at a height z: what lies behind, what lies in front, and the outlines on the cut. */
export function cut(from: G, z: number): { back: G; front: G; loops: XY[][] } {
  const g = plain(from), p = g.attributes.position, n = g.attributes.normal, ix = g.index!.array, sides = [0, 1].map(() => ({ pos: [] as number[], nor: [] as number[] })), ends: [XY, XY][] = [];
  type P = { p: THREE.Vector3; n: THREE.Vector3 }; const at = (i: number): P => ({ p: V().fromBufferAttribute(p, i), n: V().fromBufferAttribute(n, i) });
  const put = (s: number, poly: P[]) => { for (let i = 1; i + 1 < poly.length; i++) for (const q of [poly[0], poly[i], poly[i + 1]]) { sides[s].pos.push(...q.p.toArray()); sides[s].nor.push(...q.n.toArray()); } };
  for (let t = 0; t < ix.length; t += 3) {
    const tri = [at(ix[t]), at(ix[t + 1]), at(ix[t + 2])], up = tri.map((q) => q.p.z > z); if (up[0] === up[1] && up[1] === up[2]) { put(up[0] ? 1 : 0, tri); continue; }
    const poly: P[][] = [[], []], on: XY[] = [];
    tri.forEach((a, i) => { const b = tri[(i + 1) % 3]; poly[up[i] ? 1 : 0].push(a); if (up[i] !== up[(i + 1) % 3]) { const k = (z - a.p.z) / (b.p.z - a.p.z), q = { p: a.p.clone().lerp(b.p, k), n: a.n.clone().lerp(b.n, k).normalize() }; q.p.z = z; poly[0].push(q); poly[1].push(q); on.push([q.p.x, q.p.y]); } });
    put(0, poly[0]); put(1, poly[1]); if (on.length === 2) ends.push([on[0], on[1]]);
  }
  const made = ({ pos, nor }: { pos: number[]; nor: number[] }) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return pos.length ? mergeVertices(o, 1e-4) : o; };
  const key = (q: XY) => `${Math.round(q[0] * 2000)},${Math.round(q[1] * 2000)}`, next = new Map<string, number[]>(), used = new Set<number>(), loops: XY[][] = [];
  ends.forEach((e, i) => e.forEach((q) => next.set(key(q), [...(next.get(key(q)) ?? []), i])));
  ends.forEach((e, i) => { if (used.has(i)) return; used.add(i); const loop = [e[0], e[1]]; for (;;) { const j = next.get(key(loop.at(-1)!))?.find((x) => !used.has(x)); if (j === undefined) break; used.add(j); const [a, b] = ends[j]; loop.push(key(a) === key(loop.at(-1)!) ? b : a); } if (loop.length > 5) loops.push(loop.slice(0, -1).filter((q, i, a) => !i || key(q) !== key(a[i - 1]))); });
  return { back: made(sides[0]), front: made(sides[1]), loops };
}
/** A flat face inside an outline, with holes in it. */
export function face(loop: XY[], holes: XY[][], z: number): G {
  const pts = (l: XY[], ccw: boolean) => { const a = l.map(([x, y]) => new THREE.Vector2(x, y)); return THREE.ShapeUtils.isClockWise(a) === ccw ? a.reverse() : a; }, out = pts(loop, true), ins = holes.map((h) => pts(h, false)), all = [out, ...ins].flat();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(all.flatMap((q) => [q.x, q.y, z]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(all.flatMap(() => [0, 0, 1]), 3)); g.setIndex(THREE.ShapeUtils.triangulateShape(out, ins).flat()); return g;
}
/** The surface at `r(direction)` from the middle. */
export function shell(r: (d: THREE.Vector3) => number, across = 96, down = 64): G {
  const g = new THREE.SphereGeometry(1, across, down).rotateX(Math.PI / 2), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); v.multiplyScalar(r(v.clone())); p.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m;
}
/** The outline of such a surface where z is 0. */
export const outline = (r: (d: THREE.Vector3) => number, n = 200): XY[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, d = V(Math.cos(a), Math.sin(a), 0), l = r(d); return [d.x * l, d.y * l]; });

/** Puts shapes into the model. A name with _goes at its end is a piece that comes off when the model is opened. */
export class Model {
  readonly scene = new THREE.Group();
  group(name: string): THREE.Object3D { const part = name.replace(/_goes$/, ''), top = this.scene.children.find((x) => x.name === part) ?? this.scene.add(Object.assign(new THREE.Group(), { name: part })).children.at(-1)!; return name === part ? top : top.children.find((x) => x.name === name) ?? top.add(Object.assign(new THREE.Group(), { name })).children.at(-1)!; }
  put(name: string, g: G | G[], m: THREE.Material, at?: THREE.Matrix4) { const list = [g].flat().filter((x) => x.attributes.position?.count); if (!list.length) return; const o = new THREE.Mesh(list.length > 1 ? merge(list.map((x) => (m as any).vertexColors ? x : plain(x))) : list[0].clone(), m), home = this.group(name); if (at) o.geometry.applyMatrix4(at); o.name = `${name}_shape${home.children.length}`; home.add(o); return o; }
  /** Shapes that its code made, in one mesh for each material. */
  take(name: string, from: THREE.Object3D, at = new THREE.Matrix4()) { from.updateMatrixWorld(true); const by = new Map<THREE.Material, G[]>(); from.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || !m.geometry.attributes.position?.count) return; const mat = m.material as THREE.Material, g = plain(m.geometry); if ((mat as any).vertexColors) g.setAttribute('color', m.geometry.attributes.color.clone()); by.set(mat, [...(by.get(mat) ?? []), g.applyMatrix4(m.matrixWorld)]); }); for (const [m, gs] of by) this.put(name, gs, m, at); }
  /** Every corner of the shapes so far, to put a soft shadow where they touch the ground. */
  points(skip: string[] = []): THREE.Vector3[] { const all: THREE.Vector3[] = []; this.scene.updateMatrixWorld(true); this.scene.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || skip.some((s) => m.name.startsWith(s)) || m.name.includes('_goes')) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) all.push(V().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); }); return all; }
}

/** The jelly that fills a cell: a soft uneven ground just under the cut, darker where something stands in it, and open where something hollow does. */
export function ground(edge: (d: THREE.Vector3) => number, height: (x: number, y: number, rel: number) => number, color: string, dark: string, near: THREE.Vector3[], hole: (x: number, y: number) => XY | null = () => null, rings = 64, round = 190): G {
  const S = 0.5, grid = new Map<string, THREE.Vector3[]>(), pos: number[] = [], col: number[] = [], idx: number[] = [], a = new THREE.Color(color), b = new THREE.Color(dark);
  for (const p of near) { const k = `${Math.floor(p.x / S)},${Math.floor(p.y / S)}`; if (!grid.has(k)) grid.set(k, []); grid.get(k)!.push(p); }
  for (let i = 0; i <= rings; i++) for (let j = 0; j < round; j++) {
    const t = (j / round) * Math.PI * 2, d = V(Math.cos(t), Math.sin(t), 0), rel = i / rings, r = edge(d) * rel, x = d.x * r, y = d.y * r, z = height(x, y, rel); let far = 0.8;
    for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (const p of grid.get(`${Math.floor(x / S) + u},${Math.floor(y / S) + v}`) ?? []) if (p.z > z - 0.5 && p.z < z + 0.9) { const l = Math.hypot(p.x - x, p.y - y); if (l < far) far = l; }
    const k = Math.min(far / 0.8, rel > 0.9 ? 0.35 + ((1 - rel) / 0.1) * 0.65 : 1), c = b.clone().lerp(a, k * (2 - k)); pos.push(x, y, z); col.push(c.r, c.g, c.b);
  }
  // Where a hollow thing stands the ground ends inside its wall.
  const gone = Array.from({ length: pos.length / 3 }, (_, n) => hole(pos[n * 3], pos[n * 3 + 1]));
  for (let i = 0; i < rings; i++) for (let j = 0; j < round; j++) { const p = i * round + j, q = i * round + ((j + 1) % round); const four = [p, q, p + round, q + round]; if (four.every((n) => gone[n])) continue; for (const n of four) if (gone[n]) [pos[n * 3], pos[n * 3 + 1]] = gone[n]!; idx.push(p, p + round, q, q, p + round, q + round); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Hollows for `ground`: round ones, given as a middle and a radius for each direction, and long ones along a curve. */
export const hollows = (round: { at: THREE.Vector3; r: (d: THREE.Vector3) => number }[], long: { line: THREE.Vector3[]; r: number }[]) => (x: number, y: number): XY | null => {
  for (const { at, r } of round) { const d = V(x - at.x, y - at.y), l = d.length() || 1e-6; d.divideScalar(l); const e = r(d); if (l < e) return [at.x + d.x * e, at.y + d.y * e]; }
  for (const { line, r } of long) { let best = line[0], far = 1e9; for (const p of line) { const l = Math.hypot(p.x - x, p.y - y); if (l < far) { far = l; best = p; } } if (far < r) return [best.x + ((x - best.x) / (far || 1)) * r, best.y + ((y - best.y) / (far || 1)) * r]; }
  return null;
};
/** A closed flat sack along a path in the plane, like a folded sheet standing on its edge. */
export function sheet(path: THREE.Vector3[], thick: number, tall: number, steps: number, wave: (t: number) => number = () => 0): G {
  const curve = new THREE.CatmullRomCurve3(path), pos: number[] = [], idx: number[] = [], M = 14;
  for (let i = 0; i <= steps; i++) { const t = i / steps, c = curve.getPointAt(t), T = curve.getTangentAt(t), n = V(-T.y, T.x, 0).normalize(), end = Math.sqrt(Math.max(0.0004, 1 - Math.max(0, Math.abs(2 * t - 1) - 0.97) ** 2 / 0.0009)), h = tall * (1 + wave(t)); for (let j = 0; j < M; j++) { const a = (j / M) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), z = Math.sign(sn) * Math.abs(sn) ** 0.45 * h * end, w = Math.sign(cs) * Math.abs(cs) ** 0.8 * thick * end; pos.push(c.x + n.x * w, c.y + n.y * w, c.z + z); } }
  for (let i = 0; i < steps; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M); idx.push(a, b, a + M, b, b + M, a + M); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Its mitochondrion, cut lengthwise so that the folds inside show. */
export async function mitochondria(m: Model, page: string, H: any, list: { at: THREE.Vector3; dir: THREE.Vector3; long: number; thick: number }[]) {
  const lines: { line: THREE.Vector3[]; r: number }[] = [], outer = wet('#e8553a'), inner = wet('#a92f1f'), fold = wet('#ffc391'), rim = wet('#ffb199');
  for (const { at, dir, long, thick } of list) {
    const cell = new THREE.Group(), cm: THREE.Matrix4[] = [], necks: THREE.Matrix4[] = [], b = V(-dir.y, dir.x, 0);
    // Its folds alternate towards the learner and away; turned by a quarter they alternate left and right, as in a book.
    const ptFrames = (c: any, n: number) => { const f = H.ptFrames(c, n); return { N: f.B, B: f.N }; };
    // The bend of its curve comes from a random direction: here it lies in the plane of the cut.
    const make = await theirs(page, [['const make = (c, d, L, R) => {', 'const forced']], { ...H, THREE, V, cell, ORG: { mitos: { push: (x: any) => { const n = thick / x.curve.getLength(); lines.push({ line: Array.from({ length: 40 }, (_, i) => x.curve.getPointAt(n + ((1 - 2 * n) * i) / 39).add(at)), r: thick * 0.84 }); } } }, ownMat: () => outer, outer, inner, shade: (x: unknown) => x, cm, necks, atp: [], gran: [], knots: [], mr: [], ptFrames, randDir: () => ({ cross: () => ({ normalize: () => b.clone() }), multiplyScalar: () => V() }) }, 'make');
    make(V(), dir.clone().normalize(), long, thick);
    const z = thick * 0.16, move = new THREE.Matrix4().makeTranslation(at), [o, i] = (cell.children as THREE.Mesh[]).map((x) => cut(x.geometry, z)), folds = cut(many(new THREE.SphereGeometry(1, 16, 10), cm), z);
    m.put('mito', o.back, outer, move); m.put('mito', i.back, inner, move); m.put('mito_goes', o.front, outer, move); m.put('mito', face(o.loops[0], [i.loops[0]], z), rim, move);
    m.put('mito', [folds.back, ...folds.loops.map((l) => face(l, [], z))], fold, move);
  }
  return lines;
}
/** A nucleus with a window in it: envelope with pores, threads of DNA, nucleolus. Its own +z is the way the window looks. */
export function nucleus(m: Model, H: any, r: (d: THREE.Vector3) => number, at: THREE.Matrix4, size: number, window = 0.3) {
  const out = wet('#7a5fd0'), lining = wet('#4b3696'), edge = wet('#c3b2ff'), z = size * window, wall = size * 0.055, o = cut(shell(r, 90, 60), z), i = cut(shell((d) => r(d) - wall, 72, 48), z);
  m.put('nucleus', o.back, out, at); m.put('nucleus', i.back, lining, at); m.put('nucleus', face(o.loops[0], [i.loops[0]], z), edge, at); m.put('nucleus_goes', o.front, out, at);
  const ring: THREE.Matrix4[][] = [[], []], N = 260, Z = V(0, 0, 1);
  for (let k = 0; k < N; k++) { const y = 1 - (2 * (k + 0.5)) / N, q = Math.sqrt(1 - y * y), a = k * 2.39996, d = V(q * Math.cos(a), q * Math.sin(a), y), p = d.clone().multiplyScalar(r(d)); if (Math.abs(p.z - z) < size * 0.05) continue; ring[p.z > z ? 1 : 0].push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(Z, d), V(1, 1, 1))); }
  const pore = new THREE.TorusGeometry(size * 0.03, size * 0.013, 4, 8), pm = wet('#cdbfff'); m.put('nucleus', many(pore, ring[0]), pm, at); m.put('nucleus_goes', many(pore, ring[1]), pm, at);
  const no = V(size * 0.3, size * 0.12, -size * 0.06), nr = size * 0.3; m.put('nucleolus', H.blobGeo(nr, 0.14, 2.4, 9), wet('#d23c7c'), at.clone().multiply(new THREE.Matrix4().makeTranslation(no)));
  // Loose threads that keep to the inside and out of the nucleolus.
  const threads: G[][] = [[], []];
  for (let c = 0; c < 20; c++) {
    let p = V(), d = H.randDir() as THREE.Vector3; for (let t = 0; t < 200; t++) { p = (H.randDir() as THREE.Vector3).multiplyScalar(size * 0.62); if (p.z < z * 0.6 && p.distanceTo(no) > nr * 1.25) break; }
    const pts = [p.clone()]; for (let s = 0; s < 34; s++) { d.add((H.randDir() as THREE.Vector3).multiplyScalar(0.75)); const l = p.length(), lim = (r(p.clone().normalize()) - wall) * 0.86; if (l > lim * 0.9) d.addScaledVector(p.clone().normalize(), -1.1); if (p.z > z * 0.55) d.z -= 0.9; const g = p.clone().sub(no); if (g.length() < nr * 1.35) d.addScaledVector(g.normalize(), 1.2); d.normalize(); p = p.clone().addScaledVector(d, size * 0.085); pts.push(p); }
    threads[c % 2].push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 70, size * 0.024, 5));
  }
  m.put('chromatin', threads[0], wet('#1f78d8'), at); m.put('chromatin', threads[1], wet('#3fa4f2'), at);
}
/** A round sac; an open one shows what it holds. */
export function sac(m: Model, name: string, H: any, at: THREE.Vector3, r: number, color: string, edge: string, holds?: string[]) {
  const move = new THREE.Matrix4().makeTranslation(at), g = H.blobGeo(r, 0.07, 2.4, 6); if (!holds) { m.put(name, g, wet(color), move); return; }
  const z = r * 0.25, o = cut(g, z), i = cut(g.clone().scale(0.86, 0.86, 0.86), z), dark = new THREE.Color(color).multiplyScalar(0.55).getStyle(); m.put(name, o.back, wet(color), move); m.put(name, i.back, wet(dark), move); m.put(name, face(o.loops[0], [i.loops[0]], z), wet(edge), move); m.put(`${name}_goes`, o.front, wet(color), move);
  const ms: THREE.Matrix4[] = [], cs: THREE.Color[] = []; for (let k = 0; k < 16; k++) { const a = k * 2.39996, q = Math.sqrt((k + 0.5) / 16) * r * 0.62; ms.push(H.atS(V(Math.cos(a) * q, Math.sin(a) * q, -r * 0.12 + (k % 3) * r * 0.1), r * (0.13 + (k % 4) * 0.02))); cs.push(new THREE.Color(holds[k % holds.length])); } m.put(name, many(bead(1), ms, cs), painted(wet('#fff')), move);
}
