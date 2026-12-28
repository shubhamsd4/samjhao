/** Two strands of DNA wound round each other, to the right as in life, with ten pairs in each turn. */
import * as THREE from 'three';
import { group, mesh, paint, stick, tube, V } from './shapes.ts';

export default () => {
  const scene = new THREE.Group(), N = 17, R = 0.62, STEP = 0.22, a = (i: number, s: number) => (i / 10) * Math.PI * 2 + (s ? Math.PI * 0.8 : 0), at = (i: number, s: number, r = R) => V(Math.cos(a(i, s)) * r, (i - (N - 1) / 2) * STEP, -Math.sin(a(i, s)) * r);
  scene.add(group('backbone', ...[0, 1].map((s) => tube(`strand${s}`, Array.from({ length: 90 }, (_, k) => at(-0.6 + (k / 89) * (N + 0.2), s)), 0.075, paint(s ? '#8d99ae' : '#5c6b86', 0.45), 360))));
  const color = { adenine: '#e5392f', thymine: '#f6c026', guanine: '#2f7fd6', cytosine: '#43a047' } as const, of = { A: 'adenine', T: 'thymine', G: 'guanine', C: 'cytosine' } as const, parts = Object.fromEntries(Object.keys(color).map((k) => [k, group(k)])), bonds = group('bonds'), other = { A: 'T', T: 'A', G: 'C', C: 'G' } as const;
  [...'ATGCCATTAGCGATCGA'].forEach((x, i) => {
    const l = x as 'A' | 'T' | 'G' | 'C', p = at(i, 0), q = at(i, 1), wide = l === 'A' || l === 'G', cut = wide ? 0.53 : 0.4, left = p.clone().lerp(q, cut), right = p.clone().lerp(q, cut + 0.07);
    const slab = (name: string, from: THREE.Vector3, to: THREE.Vector3, c: string) => { const g = new THREE.BoxGeometry(0.12, from.distanceTo(to), 0.055), m = mesh(name, g, paint(c, 0.45), from.clone().lerp(to, 0.5)), y = to.clone().sub(from).normalize(), z = V(0, 1, 0), s = y.clone().cross(z).normalize(); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(s, y, s.clone().cross(y))); return m; };
    parts[of[l]].add(slab(`${l}${i}`, p, left, color[of[l]])); parts[of[other[l]]].add(slab(`${other[l]}${i}b`, q, right, color[of[other[l]]]));
    // Two bonds between A and T, three between G and C.
    const n = l === 'A' || l === 'T' ? 2 : 3, side = q.clone().sub(p).cross(V(0, 1, 0)).normalize(); for (let k = 0; k < n; k++) { const o = side.clone().multiplyScalar((k - (n - 1) / 2) * 0.042); bonds.add(stick(`bond${i}_${k}`, left.clone().add(o), right.clone().add(o), 0.011, paint('#ffffff', 0.4))); }
  });
  scene.add(...Object.values(parts), bonds); return { scene, animations: [] };
};
