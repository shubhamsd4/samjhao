/** The solids of school mathematics, in the manner of https://github.com/RuHRabin/Science (MIT), Math/platonic-solids: coloured faces, edges as rods, corners as balls. The shapes other than the cube and the tetrahedron, and the unfolding into nets, are ours.
 *  Every solid is made from its flat net: each face hangs on an edge of another one, and folding all of them closes it. A curved side is a row of narrow strips. */
import * as THREE from 'three';
import { gather, record } from './record.ts';
import { group, mat, mesh, rod, V } from './science.ts';

type P = [number, number];
/** A face as it lies in the net. `on` is the face it hangs on, by the edge from a to b, and `fold` how far it turns to close the solid. */
interface Face { part: 'face' | 'base' | 'curved'; pts: P[]; on?: number; a?: P; b?: P; fold?: number; /** The edges that are drawn, by their first point. */ rims: number[]; corners: number[]; /** Edges that are only there when it is cut open. */ seam?: number; /** For a strip: how far the round side leans at its left and right edge. */ round?: number }
interface Solid { faces: Face[]; color: string; base: string; /** How the closed solid stands: turned about x. */ stand: number; lines: ('height' | 'radius' | 'slant')[] }
const all = (n: number) => Array.from({ length: n }, (_, i) => i), N = 40;
const flat = (part: Face['part'], pts: P[], more: Partial<Face> = {}): Face => ({ part, pts, rims: all(pts.length), corners: all(pts.length), ...more });
/** A regular shape of n sides whose first side goes from a to b, on its right hand. */
function regular(n: number, a: P, b: P): P[] { const out: P[] = [a, b], t = (-2 * Math.PI) / n; let d = [b[0] - a[0], b[1] - a[1]]; while (out.length < n) { d = [d[0] * Math.cos(t) - d[1] * Math.sin(t), d[0] * Math.sin(t) + d[1] * Math.cos(t)]; const l = out.at(-1)!; out.push([l[0] + d[0], l[1] + d[1]]); } return out; }

function box(w: number, h: number, d: number): Face[] {
  const r = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], q = Math.PI / 2;
  return [flat('face', r(0, 0, w, h)), flat('face', r(-d, 0, d, h), { on: 0, a: [0, 0], b: [0, h], fold: q }), flat('face', r(w, 0, d, h), { on: 0, a: [w, 0], b: [w, h], fold: q }), flat('face', r(0, h, w, d), { on: 0, a: [0, h], b: [w, h], fold: q }), flat('face', r(0, -d, w, d), { on: 0, a: [0, 0], b: [w, 0], fold: q }), flat('face', r(w + d, 0, w, h), { on: 2, a: [w + d, 0], b: [w + d, h], fold: q })];
}
/** A pyramid on a regular base with sides of length s. */
function pyramid(n: number, s: number, h: number): Face[] {
  const base = regular(n, [0, 0], [s, 0]), mid = base.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n], [0, 0]), inner = s / (2 * Math.tan(Math.PI / n)), l = Math.hypot(h, inner), fold = Math.PI - Math.atan2(h, inner);
  return [flat('base', base), ...base.map((a, i) => { const b = base[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], o = [(m[0] - mid[0]) / inner, (m[1] - mid[1]) / inner]; return flat('face', [a, b, [m[0] + o[0] * l, m[1] + o[1] * l]], { on: 0, a, b, fold }); })];
}
function prism(n: number, s: number, h: number): Face[] {
  const side = (i: number): P[] => [[i * s, 0], [(i + 1) * s, 0], [(i + 1) * s, h], [i * s, h]], q = Math.PI / 2, fold = (2 * Math.PI) / n;
  return [flat('face', side(0)), flat('face', side(-1), { on: 0, a: [0, 0], b: [0, h], fold }), flat('face', side(1), { on: 0, a: [s, 0], b: [s, h], fold }), flat('base', regular(n, [s, h], [0, h]), { on: 0, a: [0, h], b: [s, h], fold: q }), flat('base', regular(n, [0, 0], [s, 0]), { on: 0, a: [0, 0], b: [s, 0], fold: q })];
}
/** Strips to both sides of a middle one. */
function row(strip: (i: number) => { pts: P[]; left: [P, P]; right: [P, P] }, fold: number, rims: number[]): Face[] {
  const out: Face[] = [], index = new Map<number, number>();
  for (let k = 0; k < N; k++) { const i = k === 0 ? 0 : k % 2 ? (k + 1) / 2 : -k / 2, { pts, left, right } = strip(i), edge = i > 0 ? left : right; index.set(i, out.length); out.push({ part: 'curved', pts, rims, corners: [], round: fold / 2, seam: i === N / 2 ? 1 : i === -(N / 2 - 1) ? pts.length - 1 : undefined, ...(i ? { on: index.get(i > 0 ? i - 1 : i + 1)!, a: edge[0], b: edge[1], fold } : {}) }); }
  return out;
}
function cylinder(r: number, h: number): Face[] {
  const w = 2 * r * Math.sin(Math.PI / N), x = (i: number) => (i - 0.5) * w, disc = (a: P, b: P, on: [P, P]): Face => ({ part: 'base', pts: regular(N, a, b), rims: all(N), corners: [], on: 0, a: on[0], b: on[1], fold: Math.PI / 2 });
  return [...row((i) => ({ pts: [[x(i), 0], [x(i + 1), 0], [x(i + 1), h], [x(i), h]], left: [[x(i), 0], [x(i), h]], right: [[x(i + 1), 0], [x(i + 1), h]] }), (2 * Math.PI) / N, [0, 2]), disc([x(1), h], [x(0), h], [[x(0), h], [x(1), h]]), disc([x(0), 0], [x(1), 0], [[x(0), 0], [x(1), 0]])];
}
function cone(r: number, h: number): Face[] {
  const w = 2 * r * Math.sin(Math.PI / N), l = Math.hypot(r, h), b = 2 * Math.asin(w / (2 * l)), inner = r * Math.cos(Math.PI / N), s = Math.hypot(h, inner), fold = Math.acos((h / s) ** 2 * Math.cos((2 * Math.PI) / N) + (inner / s) ** 2), on = (i: number): P => { const t = (i - 0.5) * b; return [l * Math.sin(t), -l * Math.cos(t)]; }, top: P = [0, 0];
  const strips = row((i) => ({ pts: [on(i), on(i + 1), top], left: [on(i), top], right: [on(i + 1), top] }), fold, [0]); strips[0].corners = [2];
  return [...strips, { part: 'base', pts: regular(N, on(0), on(1)), rims: all(N), corners: [], on: 0, a: on(0), b: on(1), fold: Math.PI - Math.atan2(h, inner) }];
}
const lean = (r: number, h: number) => -Math.atan2(r * Math.cos(Math.PI / N), h);
const SOLIDS: Record<string, Solid> = {
  cube: { faces: box(1, 1, 1), color: '#1d63d8', base: '', stand: 0, lines: [] },
  cuboid: { faces: box(1.7, 0.9, 1), color: '#0d8a58', base: '', stand: 0, lines: [] },
  cylinder: { faces: cylinder(0.55, 1.4), color: '#6a3fd0', base: '#9470e8', stand: 0, lines: ['height', 'radius'] },
  cone: { faces: cone(0.65, 1.4), color: '#d8321f', base: '#ee6a56', stand: lean(0.65, 1.4), lines: ['height', 'radius', 'slant'] },
  sphere: { faces: [], color: '#0b83a8', base: '', stand: 0, lines: ['radius'] },
  pyramid: { faces: pyramid(4, 1.25, 1.2), color: '#cc2878', base: '#e866a4', stand: Math.PI / 2, lines: ['height', 'slant'] },
  tetrahedron: { faces: pyramid(3, 1.5, 1.5 * Math.sqrt(2 / 3)), color: '#3350dc', base: '#6a84f4', stand: Math.PI / 2, lines: ['height'] },
  prism: { faces: prism(3, 1.05, 1.5), color: '#07857d', base: '#35b3a9', stand: 0, lines: ['height'] },
};

export default async () => {
  const scene = new THREE.Group(), dark = mat('edge', '#27304d', 0.4), LINE = { height: mat('height', '#d8382a', 0.4), radius: mat('radius', '#2456d6', 0.4), slant: mat('slant height', '#178a47', 0.4) }, thin = 0.017, ballR = 0.042;
  const moving: THREE.Object3D[] = [], sets: ((open: number) => void)[] = [], toLearner = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(0.55, 0.42, 1).normalize());
  const move = <T extends THREE.Object3D>(o: T, name: string) => { o.name = name; moving.push(o); return o; }, put = (name: string, to: THREE.Object3D, list: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...list); g.updateMatrixWorld(true); const h = new THREE.Group(); h.name = name; gather([g]).forEach((m, i) => { m.name = `${name}_${i}`; h.add(m); }); to.add(h); return h; };
  for (const [id, s] of Object.entries(SOLIDS)) {
    const top = group(id, scene), side = mat(`${id} side`, s.color, 0.55, 0, { side: THREE.DoubleSide }), bottom = mat(`${id} base`, s.base || s.color, 0.42, 0, { side: THREE.DoubleSide });
    if (!s.faces.length) {
      const r = 0.95; put(`${id}_curved`, top, [mesh(new THREE.SphereGeometry(r, 72, 48), side)]); put(`${id}_guide`, top, [mesh(new THREE.TorusGeometry(r, 0.009, 10, 120).rotateX(Math.PI / 2), dark), mesh(new THREE.TorusGeometry(r, 0.009, 10, 120), dark), mesh(new THREE.SphereGeometry(0.045, 18, 12), dark)]);
      put(`${id}_radius`, top, [rod(V(), V(r * 0.985), 0.03, LINE.radius)]); continue;
    }
    // Each face hangs in a hinge at the edge that holds it. While it is flat, all of them look the same way.
    const root = move(new THREE.Group(), `${id}_net`), hinges: { g: THREE.Group; axis: THREE.Vector3; fold: number }[] = [], seams: THREE.Object3D[] = [], origin: P[] = [], points: { g: THREE.Object3D; p: THREE.Vector3 }[] = []; top.add(root);
    s.faces.forEach((f, i) => {
      const o = f.a ?? [0, 0], g = move(new THREE.Group(), `${id}_hinge${i}`), at = f.pts.map(([x, y]) => V(x - o[0], y - o[1])), up = f.on === undefined ? root : hinges[f.on].g, from = f.on === undefined ? [0, 0] : origin[f.on]; origin.push(o); g.position.set(o[0] - from[0], o[1] - from[1], 0); up.add(g);
      const mid = at.reduce((m, p) => m.add(p), V()).divideScalar(at.length), axis = f.b ? V(f.b[0] - o[0], f.b[1] - o[1]).normalize() : V(1); if (f.b && axis.clone().cross(mid).z > 0) axis.negate(); hinges.push({ g, axis, fold: f.fold ?? 0 }); at.forEach((p) => points.push({ g, p }));
      const shape = new THREE.BufferGeometry(), normal = at.map((p, k) => { const n = V(0, 0, 1); if (!f.round) return n; if (at.length === 3 && k === 2) return n; const right = k === 1 || (at.length === 4 && k === 2), other = at.length === 3 ? at[2] : at[right ? (k === 1 ? 2 : 1) : k === 0 ? 3 : 0], e = other.clone().sub(p).normalize(), out = V(e.y, -e.x); if (out.dot(p.clone().sub(mid)) < 0) out.negate(); return n.multiplyScalar(Math.cos(f.round)).addScaledVector(out, Math.sin(f.round)); });
      shape.setAttribute('position', new THREE.Float32BufferAttribute(at.flatMap((p) => p.toArray()), 3)); shape.setAttribute('normal', new THREE.Float32BufferAttribute(normal.flatMap((p) => p.toArray()), 3)); const order = THREE.ShapeUtils.area(at.map((p) => new THREE.Vector2(p.x, p.y))) > 0; shape.setIndex(all(at.length - 2).flatMap((k) => (order ? [0, k + 1, k + 2] : [0, k + 2, k + 1])));
      put(`${id}_${f.part}`, g, [mesh(shape, f.part === 'base' ? bottom : side)]); const edge = (k: number, m: THREE.Material) => rod(at[k], at[(k + 1) % at.length], thin, m, 8);
      if (f.rims.length) put(`${id}_edge`, g, f.rims.map((k) => edge(k, dark))); if (f.corners.length) put(`${id}_corner`, g, f.corners.map((k) => mesh(new THREE.SphereGeometry(ballR, 16, 12), dark, at[k])));
      if (f.seam !== undefined) { const e = move(put(`${id}_seam${i}`, g, [edge(f.seam, dark)]), `${id}_seam${i}`); seams.push(e); }
    });
    const stand = new THREE.Quaternion().setFromAxisAngle(V(1), s.stand), lines = move(new THREE.Group(), `${id}_inside`); let size = 0; top.add(lines);
    const set = (open: number) => {
      hinges.forEach(({ g, axis, fold }) => g.quaternion.setFromAxisAngle(axis, fold * (1 - open))); root.position.set(0, 0, 0); root.scale.setScalar(1); root.quaternion.copy(stand).slerp(toLearner, open); root.updateMatrixWorld(true);
      // It always fills the same ball, however far it is unfolded.
      const now = points.map(({ g, p }) => p.clone().applyMatrix4(g.matrixWorld)), c = new THREE.Box3().setFromPoints(now).getCenter(V()), r = Math.max(...now.map((p) => p.distanceTo(c))); size ||= r; root.scale.setScalar(size / r); root.position.copy(c).multiplyScalar(-size / r);
      lines.scale.setScalar(Math.max(0.0001, 1 - open * 25)); for (const e of seams) e.scale.setScalar(Math.max(0.0001, Math.min(1, open * 8))); return now.map((p) => p.sub(c));
    };
    const now = set(0), low = Math.min(...now.map((p) => p.y)), high = Math.max(...now.map((p) => p.y)), middle = (y: number) => { const l = now.filter((p) => Math.abs(p.y - y) < 1e-3); return l.reduce((m, p) => m.add(p), V()).divideScalar(l.length); }, foot = middle(low), head = middle(high), rim = now.filter((p) => Math.abs(p.y - low) < 1e-3);
    // The points of the base nearest to the learner's right: there the lines can be seen best.
    const best = rim.reduce((a, b) => (b.x * 0.9 + b.z * 0.45 > a.x * 0.9 + a.z * 0.45 ? b : a)), toe = s.faces.length > 9 ? best : foot.clone().setX(Math.max(...rim.map((p) => p.x)));
    // The lines stay just under the skin, so that nothing of them shows while the solid is closed.
    const flatTop = id === 'cylinder' || id === 'prism', up = foot.clone().setY(low + 0.03), tip = head.clone().setY(high - (flatTop ? 0.03 : 0.1)), out = toe.clone().sub(foot).setY(0).normalize(), inward = V(-out.x * (high - low), -toe.distanceTo(foot)).setZ(-out.z * (high - low)).normalize().multiplyScalar(0.036);
    /** A rod that ends in a point, to reach into a corner. */
    const point = (a: THREE.Vector3, b: THREE.Vector3, m: THREE.Material) => { const o = mesh(new THREE.CylinderGeometry(0.003, 0.024, a.distanceTo(b), 14), m, a.clone().add(b).multiplyScalar(0.5)); o.quaternion.setFromUnitVectors(V(0, 1), b.clone().sub(a).normalize()); return o; };
    const near = head.clone().lerp(toe, 0.09).add(inward), far = toe.clone().lerp(head, 0.05).add(inward);
    const make: Record<string, () => THREE.Object3D[]> = { height: () => [rod(up, tip, 0.024, LINE.height), ...(flatTop ? [] : [point(tip, head, LINE.height)])], radius: () => [rod(up, best.clone().setY(low + 0.03).lerp(up, 0.06), 0.024, LINE.radius)], slant: () => [rod(near, far, 0.024, LINE.slant), point(near, head, LINE.slant), point(far, toe, LINE.slant)] };
    for (const l of s.lines) put(`${id}_${l}`, lines, make[l]()); sets.push(set);
  }
  const ease = (x: number) => x * x * (3 - 2 * x), animations = [record('unfold', 4, 32, moving, (t) => sets.forEach((f) => f(ease(t))))];
  sets.forEach((f) => f(0)); return { scene, animations };
};
