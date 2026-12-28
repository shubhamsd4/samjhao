/** The double helix of https://github.com/RuHRabin/Science (MIT), Biology/dna: its measures (in nanometres), its flat bases and the way it opens. The copying, with new strands that come in, is ours.
 *  The letters are the real beginning of the human gene for insulin. */
import * as THREE from 'three';
import { gather, record } from './record.ts';
import { group, mat, mesh, rod, tube, V } from './science.ts';

const SEQ = 'ATGGCCCTGTGG', N = SEQ.length, RISE = 0.34, TURN = (2 * Math.PI) / 10.5, RAIL = 0.93, LEAN = (73 * Math.PI) / 180, PAIR: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }, NAME: Record<string, string> = { A: 'adenine', T: 'thymine', G: 'guanine', C: 'cytosine' }, APART = 1.55;
const ease = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const ring = (n: number, r: number, turn: number, x: number, y: number) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(turn + (i * 2 * Math.PI) / n), y + r * Math.sin(turn + (i * 2 * Math.PI) / n)]);
function plate(rings: number[][][]) {
  const shapes = rings.map((pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; });
  return new THREE.ExtrudeGeometry(shapes, { depth: 0.09, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 1 }).translate(0, 0, -0.045);
}
const PUR = [-0.02, 0.255], FIVE = [PUR[0] + 0.125, PUR[1] + 0.165], PYR = [0.02, 0.305], SUGAR = [0.27, 0.57], RX = RAIL * Math.cos(LEAN), RY = Math.sqrt(RAIL * RAIL - RX * RX);

/** How it stands: how far the opening has come, how much it is twisted, and how far new partners have come. */
interface State { open: number; twist: number; copy: number }
export default async () => {
  const lean = Math.atan2(0.165, 0.125), big = plate([ring(6, 0.136, lean + Math.PI / 6, PUR[0], PUR[1]), ring(5, 0.116, lean + Math.PI, FIVE[0], FIVE[1])]), small = plate([ring(6, 0.136, Math.PI / 2, PYR[0], PYR[1])]);
  const colour: Record<string, THREE.Material> = { A: mat('adenine', '#22a85a', 0.4), T: mat('thymine', '#e8453c', 0.4), G: mat('guanine', '#f0ae00', 0.4), C: mat('cytosine', '#2378e8', 0.4) };
  const sugar = mat('sugar', '#8e9db3', 0.4), phosphate = mat('phosphate', '#a05be0', 0.35), rails = [mat('strand 1', '#f1f4f9', 0.35), mat('strand 2', '#5f7596', 0.35)], fresh = mat('new strand', '#25c2b4', 0.35), dots = mat('hydrogen bond', '#ffffff', 0.5);
  const ball = (r: number) => new THREE.SphereGeometry(r, 20, 14), scene = new THREE.Group(), all = group('dna_all', scene), of = (name: string) => all.children.find((x) => x.name === name) ?? group(name, all);
  // One half of a rung. Its own y goes from the middle to the backbone.
  const half = (letter: string, name: string) => {
    const g = group(name, all), [x, y] = 'AG'.includes(letter) ? FIVE : PYR, s = V(SUGAR[0], SUGAR[1]), p = V(RX, RY), stick = new THREE.Group(); stick.add(rod(V(x + 0.09, y + 0.08), s, 0.042, sugar, 10), mesh(ball(0.105), sugar, s), rod(s, p, 0.045, sugar, 10)); stick.updateMatrixWorld(true);
    group(`${name}_${NAME[letter]}`, g, mesh('AG'.includes(letter) ? big : small, colour[letter])); group(`${name}_sugar`, g, ...gather([stick])); group(`${name}_phosphate`, g, mesh(ball(0.135), phosphate, p)); return g;
  };
  // The piece of backbone between two phosphates: a gentle bow.
  const L0 = Math.hypot(2 * RAIL * Math.sin(TURN / 2), RISE), bow = RAIL * (1 - Math.cos(TURN / 2)), piece = tube([-1, -0.5, 0, 0.5, 1].map((t) => V(bow * (1 - t * t), (t * L0) / 2)), 0.085, dots, false, 8, 14).geometry;
  const bond = (n: number) => { const g = new THREE.Group(); for (const x of n === 3 ? [-0.11, 0, 0.11] : [-0.06, 0.06]) for (const e of [-0.36, 0, 0.36]) g.add(mesh(new THREE.SphereGeometry(0.026, 10, 8), dots, V(x, e * 0.13, 0))); g.updateMatrixWorld(true); return gather([g]); };

  const moving: THREE.Object3D[] = [all], M = new THREE.Matrix4(), tiny = 1e-4;
  /** A strand: its side of the rung, whose offset it takes, and whether it is a new one. */
  const strands = [{ side: -1, with: -1, isNew: false }, { side: 1, with: 1, isNew: false }, { side: 1, with: -1, isNew: true }, { side: -1, with: 1, isNew: true }].map((s, k) => {
    const halves = [...SEQ].map((l, i) => half(s.side < 0 ? l : PAIR[l], `half${k}_${i}`)), rail = Array.from({ length: N - 1 }, (_, i) => group(`${s.isNew ? 'new' : 'old'}_rail${k}_${i}`, of(s.isNew ? 'newstrand' : 'backbone'), mesh(piece, s.isNew ? fresh : rails[k])));
    moving.push(...halves, ...rail); return { ...s, halves, rail };
  });
  const bonds = [0, 1].map((k) => [...SEQ].map((l, i) => { const g = group(`bond${k}_${i}`, of('bond'), ...bond('GC'.includes(l) ? 3 : 2)); moving.push(g); return g; }));

  const set = ({ open, twist, copy }: State) => {
    const front = open * (N + 7), wide = (i: number) => ease((front - i) / 7), came = (i: number) => ease((copy * (N + 6) - i) / 6), phi = new Array(N + 1).fill(0);
    for (let i = N - 1; i >= 0; i--) phi[i] = phi[i + 1] - TURN * twist * (1 - 0.7 * wide(i) * (1 - came(i)));
    // As a ladder it stands with its rungs across the learner's view.
    const angle = (i: number) => { const k = Math.max(0, Math.min(N - 1, Math.floor(i))); return phi[k] + (phi[k + 1] - phi[k]) * (i - k) + 0.5 - (1 - twist) * 1.74; };
    /** A point of rung i on the strand that goes away to the side `off`. */
    const at = (i: number, off: number, x: number, y: number) => { const a = angle(i), c = Math.cos(a), s = Math.sin(a), o = wide(i); return V(x * c - y * s - off * o * APART, (i - (N - 1) / 2) * RISE - o * 0.15, -(x * s + y * c)); };
    for (const s of strands) {
      // A new half comes from outside, small at first.
      const far = (i: number) => (s.isNew ? (1 - came(i)) * 0.7 : 0), grown = (i: number) => (s.isNew ? Math.max(tiny, ease(came(i) * 1.6)) : 1), p = (i: number, x: number, y: number) => at(i, s.with, x, s.side * (y + far(i)));
      s.halves.forEach((g, i) => { const a = angle(i), c = Math.cos(a), n = Math.sin(a), bx = V(c, 0, -n), by = V(-n * s.side, 0, -c * s.side); M.makeBasis(bx, by, bx.clone().cross(by)); g.quaternion.setFromRotationMatrix(M); g.position.copy(p(i, 0, 0)); g.scale.setScalar(grown(i)); });
      s.rail.forEach((g, i) => {
        const a = p(i, RX, RY), b = p(i + 1, RX, RY), y = b.clone().sub(a), long = y.length(), m = i + 0.5, out = p(m, RX, RY).sub(at(m, s.with, 0, 0)), k = s.isNew ? ease((came(i + 1) - 0.55) / 0.45) : 1; y.divideScalar(long); out.addScaledVector(y, -out.dot(y)).normalize();
        M.makeBasis(out, y, out.clone().cross(y)); g.quaternion.setFromRotationMatrix(M); g.position.copy(a).add(b).multiplyScalar(0.5); g.scale.set(Math.max(tiny, k), Math.max(tiny, (long / L0) * k), Math.max(tiny, k));
      });
    }
    bonds.forEach((list, k) => list.forEach((g, i) => {
      const off = k ? 1 : -1, a = angle(i), there = Math.max(tiny, k ? ease((came(i) - 0.8) * 5) : Math.max(1 - ease(wide(i) * 6), ease((came(i) - 0.8) * 5))), lean = 'AG'.includes(SEQ[i]) ? 1 : -1; g.position.copy(at(i, off, 0, lean * 0.025)); M.makeBasis(V(Math.cos(a), 0, -Math.sin(a)), V(-Math.sin(a), 0, -Math.cos(a)), V(0, 1, 0)); g.quaternion.setFromRotationMatrix(M); g.scale.setScalar(there);
    }));
    // It steps back a little while it becomes wide, so that it need not stand small from the start.
    all.scale.setScalar(1 - 0.27 * ease(open));
  };
  const there = (t: number) => (t < 0.45 ? ease(t / 0.45) : t < 0.55 ? 1 : ease((1 - t) / 0.45)), still: State = { open: 0, twist: 1, copy: 0 };
  const animations = [
    record('unzip', 9, 48, moving, (t) => set({ ...still, open: there(t) })),
    record('ladder', 7, 32, moving, (t) => set({ ...still, twist: 1 - there(t) })),
    record('copy', 12, 64, moving, (t) => set({ ...still, open: Math.min(1, t / 0.6), copy: Math.max(0, Math.min(1, (t - 0.25) / 0.6)) })),
  ];
  set(still); return { scene, animations };
};
