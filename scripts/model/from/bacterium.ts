/** A bacterium like E. coli, open to the learner. Its shapes come from learn-biology: see cells.ts. */
import * as THREE from 'three';
import { bead, cut, dice, face, glass, ground, helpers, many, Model, outline, painted, shell, V, wet } from './cells.ts';
import { record } from './record.ts';

export default async () => {
  const { rand, rr } = dice(20261103), H = await helpers('prokaryote_cell_realistic', rand), m = new Model(), L = 5.4, R = 4.3;
  // A rod with round ends, as far as it goes in each direction.
  const rod = (d: THREE.Vector3, r = R) => { const s = Math.hypot(d.y, d.z), k = s > 1e-6 ? r / s : 1e9; if (Math.abs(d.x) * k <= L) return k; const c = Math.sign(d.x) * L, b = d.x * c; return b + Math.sqrt(b * b - c * c + r * r); };
  const slime = (d: THREE.Vector3) => rod(d) * (1 + 0.05 * (H.fbm(d.x * 3 + 5, d.y * 3, d.z * 3, 3) - 0.5)), layer = (k: number) => (d: THREE.Vector3) => rod(d, R - k), DEEP = -0.45, low = (x: number, y: number) => DEEP + 0.3 * (H.fbm(x * 0.5 + 1, y * 0.5 + 6, 3.3, 3) - 0.5);
  const skins: [string, (d: THREE.Vector3) => number, string, string, number][] = [['capsule', slime, '#e2c35a', '#f3dc86', 0], ['wall', layer(0.5), '#4c9a86', '#58ad97', 0.05], ['membrane', layer(1.0), '#e07a4a', '#f39a62', 0.02], ['', layer(1.3), '', '', 0]];
  skins.slice(0, 3).forEach(([name, r, color, edge, z], i) => { const s = cut(shell(r, 130, 90), 0); m.put(name, s.back, wet(color)); m.put(name, face(outline(r, 260), [outline(skins[i + 1][1], 260)], z), wet(edge, { roughness: 0.6 })); });
  m.put('membrane', cut(shell(layer(1.3), 110, 76), 0).back, wet('#c9683c')); m.put('capsule_goes', cut(shell(slime, 130, 90), 0).front, glass('#f3dc86', 0.3));

  // One long ring of DNA, crumpled up in the middle: it lies free, with no nucleus round it.
  const no = V(-0.2, 0.15, 0), size = V(5.2, 1.75, 0.75), pts: THREE.Vector3[] = []; let p = V(), d = V(1, 0, 0);
  for (let i = 0; i < 330; i++) { d.add((H.randDir() as THREE.Vector3).multiplyScalar(0.8)); const e = V(p.x / size.x, p.y / size.y, p.z / size.z), l = e.length(); if (l > 0.75) d.addScaledVector(V(p.x / size.x ** 2, p.y / size.y ** 2, p.z / size.z ** 2).normalize(), -1.6 * l); if (i > 300) d.addScaledVector(pts[0].clone().sub(p).normalize(), 1.4); d.normalize(); p = p.clone().addScaledVector(d, 0.42); pts.push(p); }
  m.put('nucleoid', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 1500, 0.095, 7, true), wet('#1f78d8'), new THREE.Matrix4().makeTranslation(no));
  for (const [x, y, r] of [[-6.6, 1.0, 0.62], [6.3, -1.2, 0.68], [6.9, 1.15, 0.5]]) { const o = rr(0, 9), ring = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, q = r * (1 + 0.35 * (H.fbm(Math.cos(a) * 2 + o, Math.sin(a) * 2, o, 2) - 0.4)); return V(x + Math.cos(a) * q, y + Math.sin(a) * q, 0.02 + 0.1 * Math.sin(a * 3)); }); m.put('plasmid', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 90, 0.095, 8, true), wet('#d23c9c')); }

  const inside = layer(1.3), busy = m.points(['capsule', 'wall', 'membrane']), dots: THREE.Matrix4[] = []; for (let t = 0; t < 9000 && dots.length < 420; t++) { const x = rr(-9, 9), y = rr(-3, 3), l = Math.hypot(x, y); if (l > inside(V(x / l, y / l, 0)) - 0.25 || !busy.every((q) => (q.x - x) ** 2 + (q.y - y) ** 2 > 0.045)) continue; dots.push(H.atS(V(x, y, low(x, y) + 0.06), rr(0.095, 0.125))); }
  m.put('ribosome', many(bead(1), dots), wet('#3b2f8f'));
  m.put('cytoplasm', ground((q) => inside(q) + 0.02, low, '#bfe0c8', '#5b9c8d', m.points(['capsule', 'wall', 'membrane', 'ribosome']), undefined, 60, 240), painted(wet('#fff', { roughness: 0.6, clearcoat: 0.25 }))); m.put('cytoplasm', cut(shell(layer(1.36), 60, 40), DEEP).back, wet('#8fc0ab'));

  // Short stiff hairs all round. Those in front come off with the front.
  const hair: Record<string, THREE.BufferGeometry[]> = { pili: [], pili_goes: [] }; for (let i = 0; i < 190; i++) { const y = 1 - (2 * (i + 0.5)) / 190, q = Math.sqrt(1 - y * y), a = i * 2.39996, e = V(q * Math.cos(a) * 1.9, y, q * Math.sin(a)).normalize(), s = e.clone().multiplyScalar(slime(e) - 0.08), n = s.clone().sub(V(Math.max(-L, Math.min(L, s.x)), 0, 0)).normalize(), w = (H.randDir() as THREE.Vector3).multiplyScalar(0.28), far = rr(0.9, 1.5); if (Math.abs(s.z) < 0.12) s.z = -0.12; hair[s.z > 0 ? 'pili_goes' : 'pili'].push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([s, s.clone().addScaledVector(n, far * 0.5).addScaledVector(w, 0.4), s.clone().addScaledVector(n, far).add(w)]), 6, 0.05, 5)); }
  for (const [name, list] of Object.entries(hair)) m.put(name, list, wet('#9a86d8'));

  // Whips at one end: a motor in the skin, a hook, and a screw that turns round its own middle line and pushes.
  const turns: { o: THREE.Object3D; q: THREE.Quaternion; go: number }[] = [], whip = wet('#7a4fc0');
  [[2.62, 0.3], [3.14, -0.15], [3.68, 0.3]].forEach(([a, z], i) => {
    const e = V(Math.cos(a), Math.sin(a), -0.12).normalize(), s = e.clone().multiplyScalar(slime(e) - 0.1), D = V(-1, Math.sin(a) * 0.42, z * 0.3).normalize(), o = new THREE.Group(); o.name = `whip${i}`; o.position.copy(s).addScaledVector(D, 0.35);
    const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), D), screw = Array.from({ length: 90 }, (_, k) => { const x = (k / 89) * 8.4, A = 0.62 * THREE.MathUtils.smoothstep(x, 0, 2.4); return V(x, A * Math.cos(x * 2.1), A * Math.sin(x * 2.1)); });
    const tube = new THREE.Mesh(H.sweepGeo(new THREE.CatmullRomCurve3(screw), (t: number) => 0.13 * (t > 0.97 ? 0.5 : 1), 180, 8), whip); tube.name = `${o.name}_tube`; tube.geometry.deleteAttribute('uv'); o.add(tube); m.group('flagellum').add(o); turns.push({ o, q, go: 1 });
    const seat = H.atS(s.clone().addScaledVector(D, 0.1), 1, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), D)); m.put('flagellum', [new THREE.CylinderGeometry(0.3, 0.34, 0.24, 20), new THREE.CylinderGeometry(0.19, 0.19, 0.7, 16)].map((g) => { g.deleteAttribute('uv'); return g; }), wet('#4e2f91'), seat);
  });
  const X = V(1, 0, 0), set = (t: number) => { for (const { o, q } of turns) o.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(X, -t * Math.PI * 4)); };
  return { scene: m.scene, animations: [record('Swimming', 4, 48, turns.map((x) => x.o), set)] };
};
