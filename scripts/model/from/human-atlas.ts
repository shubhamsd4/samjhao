/** Helpers for models from https://github.com/slorksmo/Human-Atlas (commit 5bb5713). --source is the folder with its public/models files.
 * The male body is BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. It has no lungs: those are from the female file (Human Reference Atlas, CC BY 4.0). */
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

export interface Raw { id: string; name: string; system: string; chunk: number; positions: number; normals: number; indices: number; vertexCount: number; indexCount: number }
export type Pick = RegExp | ((p: Raw) => boolean);
const chunks = new Map<string, Promise<ArrayBuffer>>(), file = (n: string) => { if (!chunks.has(n)) chunks.set(n, fetch(`/given/${n}`).then((r) => { if (!r.ok) throw new Error(`${n} is not in the --source folder.`); return r.arrayBuffer(); })); return chunks.get(n)!; };
export const clay = (color: string, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });

export async function atlas(which: 'male' | 'female' = 'male') {
  await MeshoptSimplifier.ready; const [json, bin] = which === 'male' ? ['atlas.json', 'body'] : ['atlas-female.json', 'female'], { parts } = JSON.parse(new TextDecoder().decode(await file(json))) as { parts: Raw[] };
  const find = (pick: Pick) => parts.filter((p) => (typeof pick === 'function' ? pick(p) : pick.test(p.name)));
  /** All shapes that `pick` finds as one, with at most `most` triangles. The shapes that lose least by it are made simpler first. */
  async function shape(pick: Pick, most = Infinity): Promise<THREE.BufferGeometry> {
    const list = find(pick); if (!list.length) throw new Error(`The atlas has nothing like ${pick}.`);
    const n = list.reduce((s, p) => s + p.vertexCount, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = new Uint32Array(list.reduce((s, p) => s + p.indexCount, 0)); let v = 0, i = 0;
    for (const p of list) {
      const b = await file(`${bin}-${p.chunk}.bin`), q = new Int16Array(b, p.normals, p.vertexCount * 3); pos.set(new Float32Array(b, p.positions, p.vertexCount * 3), v * 3);
      for (let k = 0; k < q.length; k++) nor[v * 3 + k] = q[k] / 32767; new Uint32Array(b, p.indices, p.indexCount).forEach((x) => { idx[i++] = x + v; }); v += p.vertexCount;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(new THREE.BufferAttribute(idx.length > most * 3 ? MeshoptSimplifier.simplify(idx, pos, 3, Math.floor(most) * 3, 0.05)[0] : idx, 1)); return tight(g);
  }
  return { find, shape };
}

/** Leaves out the points that no triangle uses. */
export function tight(g: THREE.BufferGeometry) {
  const idx = g.index!.array, used = new Map<number, number>(), to = new Uint32Array(idx.length); for (let i = 0; i < idx.length; i++) { if (!used.has(idx[i])) used.set(idx[i], used.size); to[i] = used.get(idx[i])!; }
  const out = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) { const a = g.attributes[n].array, b = new Float32Array(used.size * 3); for (const [x, y] of used) for (let c = 0; c < 3; c++) b[y * 3 + c] = a[x * 3 + c]; out.setAttribute(n, new THREE.BufferAttribute(b, 3)); }
  return out.setIndex(new THREE.BufferAttribute(used.size < 65536 ? new Uint16Array(to) : to, 1));
}

/** Cuts a shape in two along the surface where `side` is 0: first what is above it, then what is below. The edge is clean. */
export function split(g: THREE.BufferGeometry, side: (p: THREE.Vector3) => number): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const P = Array.from(g.attributes.position.array), N = Array.from(g.attributes.normal.array), idx = g.index!.array, v = new THREE.Vector3(), d: number[] = [], made = new Map<string, number>(), up: number[] = [], down: number[] = [];
  for (let i = 0; i < P.length / 3; i++) d.push(side(v.fromArray(P, i * 3)) || 1e-9);
  const edge = (a: number, b: number) => { const k = a < b ? `${a} ${b}` : `${b} ${a}`; if (!made.has(k)) { const t = d[a] / (d[a] - d[b]); made.set(k, P.length / 3); for (let c = 0; c < 3; c++) { P.push(P[a * 3 + c] + (P[b * 3 + c] - P[a * 3 + c]) * t); } for (let c = 0; c < 3; c++) N.push(N[a * 3 + c] + (N[b * 3 + c] - N[a * 3 + c]) * t); } return made.get(k)!; };
  for (let i = 0; i < idx.length; i += 3) for (const [list, sign] of [[up, 1], [down, -1]] as const) {
    const poly: number[] = []; for (let k = 0; k < 3; k++) { const a = idx[i + k], b = idx[i + ((k + 1) % 3)]; if (d[a] * sign > 0) poly.push(a); if (d[a] * d[b] < 0) poly.push(edge(a, b)); }
    for (let k = 1; k + 1 < poly.length; k++) list.push(poly[0], poly[k], poly[k + 1]);
  }
  const of = (list: number[]) => { const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); x.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); return tight(x.setIndex(list)); };
  return [of(up), of(down)];
}

/** A named part: the card's `nodes` and `cutaway` find it by this name. */
export function part(scene: THREE.Object3D, name: string, ...shapes: [THREE.BufferGeometry, THREE.Material][]) {
  const g = new THREE.Group(); g.name = name; shapes.forEach(([s, m], i) => { const x = new THREE.Mesh(s, m); x.name = `${name}_${i + 1}`; g.add(x); }); scene.add(g); return g;
}

/** Cuts a solid shape at x = 0: what stays (below 0), what goes, and the flat faces that close what stays, a hair `lift` in front so that two layers never flicker. */
export function halve(g: THREE.BufferGeometry, lift = 0): { stays: THREE.BufferGeometry; goes: THREE.BufferGeometry; face: THREE.BufferGeometry | null } {
  const [goes, stays] = split(g, (p) => p.x), a = stays.attributes.position, idx = stays.index!.array, key = (i: number) => `${Math.round(a.getY(i) * 1e7)} ${Math.round(a.getZ(i) * 1e7)}`, on = (i: number) => Math.abs(a.getX(i)) < 1e-9;
  // The outline: every side of a triangle that lies on the cut and has no neighbour there.
  const next = new Map<string, string>(), at = new Map<string, THREE.Vector2>(), loops: THREE.Vector2[][] = [];
  for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { const p = idx[i + k], q = idx[i + ((k + 1) % 3)]; if (!on(p) || !on(q)) continue; const x = key(p), y = key(q); if (x === y) continue; at.set(x, new THREE.Vector2(a.getY(p), a.getZ(p))); at.set(y, new THREE.Vector2(a.getY(q), a.getZ(q))); if (next.get(y) === x) next.delete(y); else next.set(x, y); }
  while (next.size) { const loop: THREE.Vector2[] = []; let k: string | undefined = next.keys().next().value; while (k !== undefined && next.has(k)) { loop.push(at.get(k)!); const n: string = next.get(k)!; next.delete(k); k = n; } if (loop.length > 5) loops.push(loop); }
  const within = (p: THREE.Vector2, l: THREE.Vector2[]) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i].y > p.y !== l[j].y > p.y && p.x < ((l[j].x - l[i].x) * (p.y - l[i].y)) / (l[j].y - l[i].y) + l[i].x) c = !c; return c; };
  const depth = loops.map((l) => loops.filter((o) => o !== l && within(l[0], o)).length), pos: number[] = [], tri: number[] = [];
  loops.forEach((l, i) => {
    if (depth[i] % 2) return; const holes = loops.filter((h, j) => depth[j] === depth[i] + 1 && within(h[0], l)).map((h) => (THREE.ShapeUtils.isClockWise(h) ? h : [...h].reverse())), out = THREE.ShapeUtils.isClockWise(l) ? [...l].reverse() : l, base = pos.length / 3;
    for (const p of [out, ...holes].flat()) pos.push(lift, p.x, p.y); THREE.ShapeUtils.triangulateShape(out, holes).forEach((t) => tri.push(...t.map((x) => x + base)));
  });
  if (!tri.length) return { stays, goes, face: null }; const face = new THREE.BufferGeometry(); face.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); face.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 ? 0 : 1)), 3)); return { stays, goes, face: face.setIndex(tri) };
}
