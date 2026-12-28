/** A plant cell, open to the learner. Its shapes come from learn-biology: see cells.ts. */
import * as THREE from 'three';
import { bead, cut, dice, face, glass, ground, helpers, hollows, instanced, many, mitochondria, Model, nucleus, outline, painted, sheet, shell, theirs, V, wet } from './cells.ts';

const PAGE = 'plant_cell_realistic', ANIMAL = 'animal_cell_realistic';
export default async () => {
  const { rand, rr } = dice(20261101), H = await helpers(PAGE, rand), m = new Model(), move = (x: number, y: number, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);
  const { cellR, nucR } = await theirs(PAGE, [['const CA = 11, CB', 'const nucGap']], { THREE, V, fbm: H.fbm }, '{ cellR, nucR }') as Record<string, (d: THREE.Vector3) => number>;
  const box = (d: THREE.Vector3) => cellR(d) * (1 - 0.2 * Math.abs(d.z)), W = 0.62, M = 0.2, DEEP = -0.6, low = (x: number, y: number) => DEEP + 0.3 * (H.fbm(x * 0.5 + 9, y * 0.5 - 2, 4.2, 3) - 0.5);
  const inner = (d: THREE.Vector3) => box(d) - W, lining = (d: THREE.Vector3) => box(d) - W - M;

  // The wall in layers, and the thin membrane pressed against it. The front of both is glass and comes off.
  const wall = cut(shell(box, 170, 110), 0); m.put('wall', wall.back, wet('#6fae3c', { roughness: 0.6 })); m.put('wall_goes', wall.front, glass('#b5dd7c', 0.24));
  const at = (k: number) => outline((d) => box(d) - W * k, 300); for (const [a, b, c, z] of [[0, 0.3, '#5c9a2e', 0], [0.3, 0.68, '#9fd05b', 0.05], [0.68, 1, '#cfe88f', 0]] as const) m.put('wall', face(at(a), [at(b)], z), wet(c, { roughness: 0.65 }));
  m.put('membrane', cut(shell(inner, 120, 80), 0).back, wet('#f0a24e')); m.put('membrane', face(outline(inner, 300), [outline(lining, 300)], 0.03), wet('#ffb45c')); m.put('membrane', cut(shell(lining, 120, 80), 0).back, wet('#e2913f')); m.put('membrane_goes', cut(shell(inner, 120, 80), 0).front, glass('#ffd9a0', 0.1));

  // The vacuole: one great bag of water that fills the middle.
  const VC = V(1.5, 0.5, -0.5), vac = (d: THREE.Vector3) => { const f = (Math.abs(d.x / 5.7) ** 2.7 + Math.abs(d.y / 4.15) ** 2.7 + Math.abs(d.z / 3.6) ** 2.7) ** (-1 / 2.7); return f * (1 + 0.16 * (H.fbm(d.x * 1.7 + 4, d.y * 1.7, d.z * 1.7 + 8, 3) - 0.5)); }, bag = cut(shell(vac, 110, 80), 0.95), bin = cut(shell((d) => vac(d) - 0.16, 100, 70), 0.95), v = move(VC.x, VC.y, VC.z);
  m.put('vacuole', bag.back, wet('#4a9fe8', { roughness: 0.2, clearcoat: 1 }), v); m.put('vacuole', bin.back, wet('#2f7fd0', { roughness: 0.25 }), v); m.put('vacuole', face(bag.loops[0], [bin.loops[0]], 0.95), wet('#b9e2ff'), v); m.put('vacuole_goes', bag.front, wet('#62b2f2', { roughness: 0.15, clearcoat: 1 }), v);
  // The sap in it, a little under the rim.
  const level = cut(shell((d) => vac(d) - 0.1, 100, 70), 0.62).loops[0], sap = face(level, [], 0.62); m.put('vacuole', sap, wet('#7cc6fa', { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }), v);

  const N = V(-7.1, -3.3, -0.35); nucleus(m, H, (d) => nucR(V(d.x, d.z, d.y)) * 0.82, move(N.x, N.y, N.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.14, 0.18, 0))), 2.2, 0.24);

  // Chloroplasts, cut like a loaf: a double skin, and stacks of green discs joined by thin bridges.
  const skin = wet('#2f8f33'), light = wet('#a6dd72'), stroma = wet('#7cc24d'), disc = wet('#17692a'), bridge = wet('#2b8a3b'), starch = wet('#fff3d6'), long: { line: THREE.Vector3[]; r: number }[] = [];
  const leafs: [number, number, number, number][] = [[-7.6, 5.6, 0.1, 1], [-2.6, 6.35, -0.06, 1], [2.9, 6.4, 0.05, 1], [7.7, 5.7, -0.3, 0.92], [8.85, 1.0, 1.52, 0.95], [8.3, -4.6, 1.0, 0.95], [3.7, -6.2, 0.04, 1], [-8.75, 1.1, 1.6, 0.95], [-1.6, -6.35, -0.05, 0.95]];
  leafs.forEach(([x, y, a, s], i) => {
    const A = 1.95 * s, B = 1.02 * s, r = (d: THREE.Vector3) => 1 / Math.sqrt((d.x / A) ** 2 + (d.y / B) ** 2 + (d.z / (0.95 * s)) ** 2), T = move(x, y, -0.25).multiply(new THREE.Matrix4().makeRotationZ(a)), z = 0.2, o = cut(shell(r, 44, 30), z), n = cut(shell((d) => r(d) - 0.1, 40, 26), z), floor = cut(shell((d) => r(d) - 0.09, 40, 26), -0.12).loops[0];
    m.put('chloroplast', o.back, skin, T); m.put('chloroplast', n.back, stroma, T); m.put('chloroplast', face(o.loops[0], [n.loops[0]], z), light, T); m.put('chloroplast_goes', o.front, skin, T); m.put('chloroplast', face(floor, [], -0.12), stroma, T);
    const cols = 5, discs: THREE.Matrix4[] = [], bars: THREE.Matrix4[] = [], q = new THREE.Quaternion(), tops: number[] = [];
    for (let c = 0; c < cols; c++) { const u = ((c - (cols - 1) / 2) / cols) * 1.72 * A, high = Math.sqrt(1 - (u / A) ** 2) * B - 0.24, k = Math.max(3, Math.floor((high * 2) / 0.15)); tops.push(high); for (let j = 0; j < k; j++) discs.push(new THREE.Matrix4().compose(V(u + rr(-0.012, 0.012), (j - (k - 1) / 2) * 0.15, 0.05), q, V(0.235 * s, 0.052, 0.235 * s))); }
    for (let c = 0; c + 1 < cols; c++) for (const f of [-0.35, 0.3]) { const y0 = Math.min(tops[c], tops[c + 1]) * f * (c % 2 ? 1 : -0.8); bars.push(new THREE.Matrix4().compose(V(((c + 0.5 - (cols - 1) / 2) / cols) * 1.72 * A, y0, 0.03), q, V(0.42 * s, 0.028, 0.15))); }
    m.put('chloroplast', many(new THREE.CylinderGeometry(1, 1, 1.7, 16), discs), disc, T); m.put('chloroplast', many(new THREE.BoxGeometry(1, 1.6, 1), bars), bridge, T);
    if (i % 2 === 0) m.put('chloroplast', H.blobGeo(0.13, 0.1, 2, 2), starch, T.clone().multiply(move(0.17 * A, -0.55 * B, 0.12)));
    const dir = V(Math.cos(a), Math.sin(a), 0); long.push({ line: Array.from({ length: 24 }, (_, j) => V(x, y, 0).addScaledVector(dir, ((j / 23) * 2 - 1) * (A - B * 0.93))), r: B * 0.78 });
  });

  const ring = (a: number, off: number, z = -0.25) => { const d = V(Math.cos(a), Math.sin(a), 0), r = nucR(V(d.x, 0, d.y)) * 0.82 + off; return V(N.x + d.x * r, N.y + d.y * r, z); };
  const path: THREE.Vector3[] = []; [0.36, 0.84, 1.32].forEach((off, i) => { const a0 = 0.55 + i * 0.04, a1 = 2.35 - i * 0.12, n = 12; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * (i % 2 ? 1 - k / n : k / n); path.push(ring(a, off + 0.06 * Math.sin(a * 8 + i))); } });
  m.put('rer', sheet(path, 0.13, 0.62, 260, (t) => 0.1 * Math.sin(t * 40)), wet('#e0649a')); const curve = new THREE.CatmullRomCurve3(path), dots: THREE.Matrix4[] = [], rough = Math.round(curve.getLength() / 0.26);
  for (let i = 1; i < rough; i++) { const t = i / rough, c = curve.getPointAt(t), T = curve.getTangentAt(t), n = V(-T.y, T.x, 0).normalize(); for (const s of [-1, 1]) dots.push(H.atS(c.clone().addScaledVector(n, s * 0.15).add(V(0, 0, rr(0.3, 0.45))), 0.085)); }

  const G0 = V(-4.75, 3.95, -0.1), gDir = V(-0.55, 0.83, 0).normalize(), cell = new THREE.Group();
  await theirs(ANIMAL, [['{\n    const golgi = new THREE.Group(), vm = []', '  // ---- centrosome']], { ...H, THREE, V, UP: V(0, 1, 0), G0: V(), gDir, cell, ORG: { golgi: {} }, shade: (x: unknown) => x, reg: (_: string, x: unknown) => x, phys: (o: any) => wet('#' + new THREE.Color(o.color).multiplyScalar(0.86).getHexString()), instanced: (_: any, x: any, at: THREE.Matrix4[], cols: THREE.Color[]) => { const ok = at.map((a) => a.elements[13] < 1.35); return instanced(bead(2), x, at.filter((_, i) => ok[i]), cols.filter((_, i) => ok[i])); } }, '0');
  m.take('golgi', cell, move(G0.x, G0.y, G0.z).multiply(new THREE.Matrix4().makeScale(0.6, 0.6, 0.6)));

  const mitos = [[-6.7, 2.2, 0.35, 2.3, 0.52], [6.0, -5.0, 0.55, 2.2, 0.5], [0.9, -5.0, 0.0, 2.2, 0.5], [5.6, 5.1, -0.1, 2.0, 0.46]].map(([x, y, a, l, thick]) => ({ at: V(x, y, -0.15), dir: V(Math.cos(a), Math.sin(a), 0), long: l, thick }));
  long.push(...await mitochondria(m, ANIMAL, H, mitos));

  const busy = m.points(['wall', 'membrane']), free = (x: number, y: number) => busy.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > 0.04); for (let t = 0, n = 0; t < 6000 && n < 190; t++) { const a = rr(0, 6.283), d = V(Math.cos(a), Math.sin(a), 0), r = Math.sqrt(rand()) * (lining(d) - 0.3), x = d.x * r, y = d.y * r, q = V(x - VC.x, y - VC.y, 0), l = q.length(); if (l < vac(q.divideScalar(l)) + 0.15 || !free(x, y)) continue; n++; dots.push(H.atS(V(x, y, low(x, y) + 0.05), rr(0.085, 0.105))); }
  m.put('ribosome', many(bead(1), dots), wet('#3b2f8f'));
  const hole = hollows([{ at: N, r: (d) => nucR(V(d.x, 0, d.y)) * 0.82 - 0.06 }, { at: VC, r: (d) => vac(d) - 0.08 }], long);
  m.put('cytoplasm', ground((d) => lining(d) + 0.02, low, '#d9f0c4', '#6f9f63', m.points(['wall', 'membrane', 'ribosome']), hole, 74, 220), painted(wet('#fff', { roughness: 0.6, clearcoat: 0.25 }))); m.put('cytoplasm', cut(shell((d) => lining(d) - 0.05, 60, 40), DEEP).back, wet('#a9cf95'));
  return { scene: m.scene, animations: [] };
};
