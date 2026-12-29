/** An animal cell, open to the learner. Its shapes come from learn-biology: see cells.ts. */
import * as THREE from 'three';
import { bead, cut, dice, face, glass, ground, helpers, hollows, instanced, many, mitochondria, Model, nucleus, outline, painted, sac, sheet, shell, theirs, V, wet } from './cells.ts';
import { record } from './record.ts';

const PAGE = 'animal_cell_realistic';
export default async () => {
  const { rand, rr } = dice(20261031), H = await helpers(PAGE, rand), m = new Model(), move = (x: number, y: number, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);
  const { cellR, nucR } = await theirs(PAGE, [['const CA = 11.5', '// flat strips that cap']], { THREE, V, fbm: H.fbm, smoothSeams: H.smoothSeams }, '{ cellR, nucR }') as Record<string, (d: THREE.Vector3) => number>;
  const flat = (d: THREE.Vector3) => cellR(d) * (1 - 0.22 * Math.abs(d.z)), DEEP = -0.55, low = (x: number, y: number) => DEEP + 0.34 * (H.fbm(x * 0.5 + 3, y * 0.5 - 7, 2.2, 3) - 0.5) + 0.05 * Math.sin(x * 2.1) * Math.sin(y * 1.8);

  // The membrane: two layers of heads with the tails between them, shown on the cut edge. The front half is glass and comes off.
  const T = 0.46, skin = wet('#ef9a86', { roughness: 0.5 }), whole = cut(shell(flat, 150, 100), 0); m.put('membrane', whole.back, skin); m.put('membrane_goes', whole.front, glass('#f7b9aa'));
  m.put('membrane', cut(shell((d) => flat(d) - T, 120, 80), 0).back, wet('#d97b69'));
  const at = (k: number) => outline((d) => flat(d) - T * k, 260); for (const [a, b, c] of [[0, 0.28, '#ff8f78'], [0.28, 0.72, '#ffe3a6'], [0.72, 1, '#ff8f78']] as const) m.put('membrane', face(at(a), [at(b)], 0.004), wet(c));
  const heads: THREE.Matrix4[] = []; for (const k of [0.14, 0.86]) { const l = at(k); let far = 1; l.forEach((p, i) => { const q = l[(i + 1) % l.length], s = Math.hypot(q[0] - p[0], q[1] - p[1]); for (far += s; far > 0.3; far -= 0.3) { const t = 1 - (far - 0.3) / s; heads.push(H.atS(V(p[0] + (q[0] - p[0]) * Math.min(1, t), p[1] + (q[1] - p[1]) * Math.min(1, t), 0.02), 0.13)); } }); } m.put('membrane', many(bead(1), heads), wet('#f2694f'));

  // Nucleus, turned a little so that its window catches the light.
  const N = V(-2.1, 0.5, -0.35); nucleus(m, H, (d) => nucR(d) * 0.9, move(N.x, N.y, N.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.16, 0.2, 0))), 3.5, 0.24);
  const ring = (a: number, off: number, z = -0.25) => { const d = V(Math.cos(a), Math.sin(a), 0), r = nucR(d) * 0.9 + off; return V(N.x + d.x * r, N.y + d.y * r, z); };

  // Rough ER: one sheet, folded back and forth beside the nucleus.
  const turns = [0.42, 1.02, 1.62, 2.22, 2.82], path: THREE.Vector3[] = []; turns.forEach((off, i) => { const a0 = -1.12 + i * 0.075, a1 = 0.98 - i * 0.09, n = 15; for (let k = 0; k <= n; k++) { const f = i % 2 ? 1 - k / n : k / n, a = a0 + (a1 - a0) * f; path.push(ring(a, off + 0.1 * Math.sin(a * 7 + i * 1.7))); } });
  m.put('rer', sheet(path, 0.17, 0.8, 420, (t) => 0.12 * Math.sin(t * 60)), wet('#e0649a'));
  const curve = new THREE.CatmullRomCurve3(path), dots: THREE.Matrix4[] = [], rough = Math.round(curve.getLength() / 0.3);
  for (let i = 1; i < rough; i++) { const t = i / rough, c = curve.getPointAt(t), T = curve.getTangentAt(t), n = V(-T.y, T.x, 0).normalize(); for (const s of [-1, 1]) { dots.push(H.atS(c.clone().addScaledVector(n, s * 0.2).add(V(rr(-0.03, 0.03), rr(-0.03, 0.03), rr(0.42, 0.62))), rr(0.085, 0.105))); if (i % 2) dots.push(H.atS(c.clone().addScaledVector(n, s * 0.22).add(V(0, 0, rr(-0.05, 0.25))), 0.09)); } }

  // Smooth ER: a net of tubes that goes on from the rough one.
  const S = V(4.1, -4.0, -0.3), own = dice(11), nodes: THREE.Vector3[] = [ring(-1.0, 2.9)]; for (let t = 0; t < 4000 && nodes.length < 40; t++) { const a = own.rr(0, 6.283), q = Math.sqrt(own.rand()), p = V(S.x + Math.cos(a) * q * 2.5, S.y + Math.sin(a) * q * 1.55, S.z + own.rr(-0.15, 0.45)); if (nodes.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > 0.6)) nodes.push(p); }
  const tubes: THREE.BufferGeometry[] = [], seen = new Set<string>(); nodes.forEach((a, i) => nodes.map((b, j) => [a.distanceTo(b), j]).filter((x) => x[1] !== i).sort((x, y) => x[0] - y[0]).slice(0, 3).forEach(([far, j]) => { const k = [i, j].sort().join(); if (seen.has(k) || far > 1.7) return; seen.add(k); tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().lerp(nodes[j], 0.5).add(V(rr(-0.12, 0.12), rr(-0.12, 0.12), 0.06)), nodes[j]]), 9, 0.15, 9)); })); nodes.forEach((p) => tubes.push(bead(2).applyMatrix4(H.atS(p, 0.2)))); m.put('ser', tubes, wet('#ee9a2f'));

  // Golgi: its own stack of curved sacs, seen from the side.
  const G0 = V(5.5, 3.7, -0.15), gDir = V(0.8, 0.6, 0).normalize(), cell = new THREE.Group(), ORG = { golgi: {} as any };
  await theirs(PAGE, [['{\n    const golgi = new THREE.Group(), vm = []', '  // ---- centrosome']], { ...H, THREE, V, UP: V(0, 1, 0), G0: V(), gDir, cell, ORG, shade: (x: unknown) => x, reg: (_: string, x: unknown) => x, phys: (o: any) => wet('#' + new THREE.Color(o.color).multiplyScalar(0.86).getHexString()), instanced: (_: any, x: any, at: THREE.Matrix4[], cols: THREE.Color[]) => { const ok = at.map((a) => a.elements[13] < 1.35); return instanced(bead(2), x, at.filter((_, i) => ok[i]), cols.filter((_, i) => ok[i])); } }, '0');
  m.take('golgi', cell, move(G0.x, G0.y, G0.z).multiply(new THREE.Matrix4().makeScale(0.92, 0.92, 0.8)));

  // Centrioles: its two barrels of nine triplets, larger.
  const barrel = new THREE.Group(), axes = [V(0.85, 0.5, 0.25).normalize(), V(-0.3, 0.7, 1)]; let turn = 0;
  await theirs(PAGE, [['{\n    const ms = [], barrel = (c, axis)', '  // ---- microtubules radiate']], { ...H, THREE, V, UP: V(0, 1, 0), C0: V(), cell: barrel, shade: (x: unknown) => x, reg: (_: string, x: unknown) => x, phys: () => wet('#3fb8a5'), instanced, addCloud: () => {}, impostorMat: () => {}, randDir: () => (axes[turn++] ?? V(1)).clone() }, '0');
  m.take('centriole', barrel, move(-5.6, 3.7, 0.15).multiply(new THREE.Matrix4().makeScale(2.9, 2.9, 2.9)));

  const mitos = [[-7.9, -1.2, 1.35, 3.3, 0.78], [-4.4, -4.7, -0.35, 3.4, 0.8], [0.4, -5.6, 0.12, 3.1, 0.74], [-1.4, 5.9, 0.12, 3.3, 0.78], [8.5, -0.7, 1.9, 3.2, 0.78]].map(([x, y, a, long, thick]) => ({ at: V(x, y, -0.2), dir: V(Math.cos(a), Math.sin(a), 0), long, thick })); const lines = await mitochondria(m, PAGE, H, mitos);
  const enzymes = ['#d9f5a0', '#f7e27a', '#8fd36a']; sac(m, 'lysosome', H, V(-7.0, 2.2, -0.1), 0.82, '#57ad3f', '#c4ee9f', enzymes); sac(m, 'lysosome', H, V(2.1, 6.0, -0.15), 0.66, '#57ad3f', '#c4ee9f', enzymes); sac(m, 'lysosome', H, V(7.6, -3.7, -0.1), 0.78, '#57ad3f', '#c4ee9f', enzymes); sac(m, 'lysosome', H, V(-6.9, -3.4, -0.25), 0.55, '#57ad3f', '#c4ee9f');

  // Ribosomes that float free.
  const busy = m.points(['membrane']), clear = (x: number, y: number, r: number) => busy.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > r * r); for (let t = 0, n = 0; t < 4000 && n < 260; t++) { const a = rr(0, 6.283), d = V(Math.cos(a), Math.sin(a), 0), r = Math.sqrt(rand()) * (flat(d) - T - 0.35), x = d.x * r, y = d.y * r; if (!clear(x, y, 0.2)) continue; n++; dots.push(H.atS(V(x, y, low(x, y) + 0.05), rr(0.09, 0.115))); }
  m.put('ribosome', many(bead(1), dots), wet('#3b2f8f'));
  const hole = hollows([{ at: N, r: (d) => nucR(d) * 0.868 }], lines);
  m.put('cytoplasm', ground((d) => flat(d) - T * 0.98, low, '#8fd3ea', '#3d7fa8', m.points(['membrane', 'ribosome']), hole), painted(wet('#fff', { roughness: 0.6, clearcoat: 0.25 })));
  m.put('cytoplasm', cut(shell((d) => flat(d) - T * 1.05, 60, 40), DEEP).back, wet('#8fc0d4'));

  // Small sacs carry what the cell makes: from the rough ER to the Golgi, and from there to the membrane, where they melt in.
  const roads = [[ring(0.75, 3.0), V(3.4, 3.1, 0.1), V(4.3, 3.2, 0.1)], [ring(0.45, 3.1), V(3.9, 2.4, 0.1), V(4.7, 2.7, 0.1)], [V(6.6, 5.0, 0.1), V(7.2, 5.3, 0.15), V(7.55, 5.55, 0)], [V(7.1, 4.2, 0.1), V(8.1, 4.4, 0.15), V(8.9, 4.65, 0)]].map((p) => new THREE.CatmullRomCurve3(p)), sacs: { o: THREE.Object3D; road: THREE.Curve<THREE.Vector3>; from: number }[] = [];
  roads.forEach((road, i) => { for (let k = 0; k < 3; k++) { const o = new THREE.Group(); o.name = `carrier${i}${k}`; const b = new THREE.Mesh(bead(3), wet(i < 2 ? '#f48fb5' : '#ffc04d')); b.name = `${o.name}_ball`; o.add(b); m.group('vesicle').add(o); sacs.push({ o, road, from: k / 3 }); } });
  const set = (t: number) => { for (const { o, road, from } of sacs) { const f = (t + from) % 1; o.position.copy(road.getPoint(f)); o.scale.setScalar(0.25 * Math.max(0.02, Math.min(1, f * 7, (1 - f) * 7))); } };
  return { scene: m.scene, animations: [record('Carrying', 9, 54, sacs.map((x) => x.o), set)] };
};
