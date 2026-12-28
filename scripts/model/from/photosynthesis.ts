/** A plant in cut soil under the Sun, and beside it a piece of one leaf, shown very large and cut, with its cells. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ball, dice, group, mesh, paint, stick, tube, V } from './shapes.ts';
import { band, bead, cell, clamp, colour, crowd, drop, hills, joined, line, mix, moved, painted, places, sizes, soft, tint, TINY, top, travel, under, type Block, type Trip } from './land.ts';

type G = THREE.BufferGeometry;
/** A leaf that lies along z, with a middle vein and side veins. */
export function blade(long: number, wide: number, droop: number, seed = 0): G {
  const n = 44, k = 18, P: number[] = [], I: number[] = [], C: THREE.Color[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
    const u = i / n, v = (j / k) * 2 - 1, half = (wide / 2) * Math.sin(Math.PI * u ** 0.72) ** 0.85 * (1 - 0.25 * u), rib = Math.abs(v), side = Math.abs(((u * 8 - rib * 1.5 + 8) % 1) - 0.5);
    P.push(v * half, -droop * u * u + 0.22 * half * rib + 0.012 * wide * Math.sin(u * 20 + seed) * rib - 0.02 * wide * soft(0.09, 0, side) * rib, long * u); C.push(tint('#3f8f35', '#a6d86a', Math.max(soft(0.14, 0.03, rib), 0.55 * soft(0.1, 0.02, side) * (1 - rib * 0.6))).lerp(new THREE.Color('#7cc04b'), 0.25 * u));
    if (i < n && j < k) { const a = i * (k + 1) + j, b = a + k + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return colour(g, (i) => C[i]);
}

export default () => {
  const scene = new THREE.Group(), roll = dice(11), X = -1.35, both = { side: THREE.DoubleSide };
  // Soil, cut right in front of the plant.
  const land: Block = { w: 1.75, d: 1.05, nx: 60, nz: 36, h: (x, z) => 0.025 * hills(x * 3 + 1, z * 3) + 0.02 * soft(0.5, 0, Math.hypot(x, z - 0.5)) }, deep = -0.98, soil = group('soil');
  const stones = joined(Array.from({ length: 16 }, (_, i): [G, string] => { const r = 0.028 + 0.035 * roll(), x = (roll() - 0.5) * 1.6, y = -0.25 - roll() * 0.66; return [moved(bead(2), x, y, 0.525, [r * 1.3, r, 0.02], [0, 0, roll()]), ['#b39a80', '#9b8671', '#c9b397'][i % 3]]; }));
  soil.add(mesh('soil_top', top(land, (x, z) => tint('#6b4629', '#80583a', 0.5 + 0.5 * hills(x * 6, z * 6))), painted(1)), mesh('soil_a', band(land, land.h, () => -0.22, '#6b4529', 0, '#75492b'), painted(1)), mesh('soil_b', band(land, () => -0.22, () => -0.72, '#8d5f3c', 0, '#97683f'), painted(1)), mesh('soil_c', band(land, () => -0.72, () => deep, '#a97b50', 0, '#a87a52'), painted(1)), under(land, deep, '#7b5638'), mesh('stones', stones, painted(0.9)));
  soil.position.set(X, 0, -0.525); scene.add(soil);
  // Roots on the cut face, and the stem.
  const white = paint('#f0dfb8', 0.7), roots: THREE.Vector3[][] = [[V(0, 0.03), V(0.02, -0.28), V(-0.03, -0.58), V(0.02, -0.88)], [V(0, -0.1), V(0.22, -0.28), V(0.42, -0.42), V(0.62, -0.75)], [V(0, -0.14), V(-0.24, -0.3), V(-0.44, -0.4), V(-0.66, -0.7)], [V(0, -0.38), V(0.16, -0.55), V(0.24, -0.72), V(0.38, -0.86)], [V(-0.01, -0.36), V(-0.17, -0.56), V(-0.24, -0.7), V(-0.4, -0.86)]].map((r) => r.map((p) => p.add(V(X, 0, 0.015))));
  const taper = (p: THREE.Vector3[], r: number, r2: number): G => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, r, 10), P = g.attributes.position, c = new THREE.CatmullRomCurve3(p), q = V(); for (let i = 0; i <= 40; i++) { const m = c.getPointAt(i / 40), k = mix(1, r2 / r, i / 40); for (let j = 0; j <= 10; j++) { const a = i * 11 + j; q.fromBufferAttribute(P, a).sub(m).multiplyScalar(k).add(m); P.setXYZ(a, q.x, q.y, q.z); } } return g; };
  const hairs = roots.flatMap((r, n) => { const c = new THREE.CatmullRomCurve3(r); return Array.from({ length: 9 }, (_, i) => { const u = 0.35 + i * 0.075, p = c.getPointAt(Math.min(1, u)), t = c.getTangentAt(Math.min(1, u)), s = i % 2 ? 1 : -1, q = V(-t.y * s, t.x * s, 0.1).multiplyScalar(0.09 + 0.03 * ((i + n) % 3)).add(p).add(V(0, -0.04, 0)); return taper([p, p.clone().lerp(q, 0.5).add(V(0, 0.01, 0)), q], 0.008, 0.003); }); });
  scene.add(group('roots', mesh('root_shape', mergeGeometries([...roots.map((r, i) => taper(r, i ? 0.03 : 0.045, 0.008)), ...hairs])!, white)));
  const up = [V(X, 0, 0.01), V(X + 0.03, 0.5, 0), V(X - 0.02, 1.05, 0), V(X + 0.02, 1.62, 0)], stem = new THREE.CatmullRomCurve3(up);
  const twigs: { from: THREE.Vector3; to: THREE.Vector3; turn: number; long: number; droop: number }[] = [[0.26, 80, 0.86, 0.42], [0.38, -82, 0.92, 0.45], [0.5, 12, 0.62, 0.42], [0.62, 82, 0.94, 0.34], [0.72, -72, 0.84, 0.36], [0.8, 165, 0.7, 0.25], [0.92, 52, 0.6, 0.2], [0.96, -48, 0.56, 0.16]].map(([u, turn, long, droop]) => { const from = stem.getPointAt(u), a = (turn * Math.PI) / 180; return { from, to: from.clone().add(V(Math.sin(a) * 0.16, 0.13, Math.cos(a) * 0.16)), turn: a, long, droop }; });
  scene.add(group('stem', mesh('stem_shape', mergeGeometries([taper(up, 0.05, 0.022), ...twigs.map((t) => taper([t.from, t.from.clone().lerp(t.to, 0.55).add(V(0, 0.02, 0)), t.to], 0.018, 0.013))])!, paint('#7db24a', 0.6))));
  const leaves = twigs.map((t, i) => { const m = mesh(`leaf_${i}`, blade(t.long, t.long * 0.6, t.droop, i), painted(0.5, both), t.to); m.rotation.set(-0.5, t.turn, 0.75 * Math.sin(t.turn), 'YXZ'); return m; }); scene.add(group('leaves', ...leaves));
  // The place that is shown large, and the lines to it.
  const seen = leaves[3], spotAt = V(0.02, -0.02, 0.55).applyEuler(seen.rotation).add(seen.position), ring = mesh('ring', new THREE.TorusGeometry(0.105, 0.012, 10, 40), paint('#33415c', 0.5), spotAt); ring.rotation.set(-0.35, 0.15, 0);

  // The piece of leaf: x from -1.1 to 1.1, cut at z = 0.42.
  const big = group('piece'), W = 1.12, F = 0.42, at = V(1.27, -0.32, 0), rows = [-0.28, 0, 0.28], y = { low: 0.09, sponge: 0.2, tall: 0.86, cap: 1.42 }; big.position.copy(at); scene.add(big);
  const pores = [-0.62, 0.7], vein = V(0.06, 0.53, 0), upper: G[] = [], lower: G[] = [], tall: G[] = [], loose: G[] = [], grains: G[] = [], grain = bead(1);
  for (const z of rows) {
    for (let i = 0; i < 9; i++) upper.push(moved(cell(0.122, 0.082, 0.138, 0.42, 16), -W + 0.125 + i * 0.249, y.cap + 0.07, z));
    for (let i = 0; i < 9; i++) { const x = -W + 0.125 + i * 0.249; if (!pores.some((p) => Math.abs(p - x) < 0.2)) lower.push(moved(cell(0.122, 0.07, 0.138, 0.42, 16), x, y.low, z)); }
    for (const p of pores) for (const s of [-1, 1]) lower.push(moved(cell(0.07, 0.065, 0.138, 0.5, 14), p + s * 0.235, y.low, z));
  }
  for (const z of rows) for (let i = 0; i < 12; i++) { const x = -W + 0.093 + i * 0.187, l = 0.265 + 0.012 * Math.sin(i * 7 + z * 9); tall.push(moved(cell(0.086, l, 0.12, 0.62, 16), x, y.cap - 0.02 - l, z)); if (z === rows[2] || i === 11 || i === 0) for (let k = 0; k < 9; k++) { const a = z === rows[2] ? (k % 2 ? 1 : -1) * 0.62 : (i ? 1 : -1) * (1.2 + 0.5 * roll()), b = y.cap - 0.02 - l + (k / 8 - 0.5) * l * 1.62; grains.push(moved(grain, x + Math.sin(a) * 0.075, b, z + Math.cos(a) * 0.108, [0.027, 0.037, 0.021])); } }
  for (const [i, z] of rows.entries()) for (const [x, h, r] of [[-0.98, 0.66, 0.13], [-0.94, 0.36, 0.125], [-0.7, 0.55, 0.14], [-0.4, 0.7, 0.125], [-0.36, 0.4, 0.135], [-0.52, 0.29, 0.07], [0.47, 0.71, 0.12], [0.43, 0.37, 0.13], [0.72, 0.56, 0.14], [0.98, 0.68, 0.125], [0.97, 0.37, 0.13], [0.24, 0.27, 0.085], [-0.13, 0.27, 0.085]]) {
    const q = x + (i - 2) * 0.05, w = r * (1 + 0.08 * Math.sin(x * 9 + i)); loose.push(moved(cell(w, w * 0.92, w, 0.85, 16), clamp(q, -W + r, W - r), h, z - 0.01)); if (i === 2) for (let k = 0; k < 6; k++) { const a = k * 1.047 + x * 3, e = 0.72; grains.push(moved(grain, q + Math.cos(a) * w * e, h + Math.sin(a) * w * e * 0.92, z - 0.01 + w * 0.68, [0.028, 0.028, 0.02])); }
  }
  // The vein: water pipes above, food pipes below.
  const round = (r: number, x: number, h: number, from = -F, to = F) => new THREE.CylinderGeometry(r, r, to - from, 22).rotateX(Math.PI / 2).translate(vein.x + x, vein.y + h, (from + to) / 2).deleteAttribute('uv') as G, pipe = (r: number, x: number, h: number, c: string, dark: string): [G, string][] => [[round(r, x, h, -F, F + 0.02), c], [round(r * 0.6, x, h, F, F + 0.024), dark]];
  const flesh = paint('#9ad65f', 0.5), skin = (c: string) => paint(c, 0.35), sheet = mesh('shine', new THREE.BoxGeometry(W * 2, 0.022, F * 2), paint('#5fae3f', 0.25), V(0, y.cap + 0.157, 0));
  big.add(group('skin', mesh('skin_up', mergeGeometries(upper)!, skin('#dcebb0')), sheet, mesh('skin_low', mergeGeometries(lower)!, skin('#dcebb0'))), group('cells', mesh('cells_tall', mergeGeometries(tall)!, flesh), mesh('cells_loose', mergeGeometries(loose)!, paint('#b4e07f', 0.5))), group('chloroplast', mesh('grains', mergeGeometries(grains)!, paint('#23803a', 0.45))));
  big.add(group('vein', mesh('vein_bundle', joined([[round(0.215, 0, 0, -F, F - 0.01), '#d9e7b4'], ...([[-0.09, 0.1, 0.055], [0.03, 0.12, 0.06], [0.125, 0.06, 0.045], [-0.02, 0.02, 0.045]] as const).flatMap(([a, b, r]) => pipe(r, a, b, '#4aa3e8', '#1f6fb8')), ...([[-0.1, -0.08, 0.042], [-0.01, -0.09, 0.046], [0.085, -0.07, 0.042], [0.03, -0.16, 0.034], [-0.06, -0.16, 0.034]] as const).flatMap(([a, b, r]) => pipe(r, a, b, '#f3a83b', '#c9741a'))]), painted(0.45))));
  // Two bean-shaped cells round each opening.
  const lips = pores.flatMap((p, i) => [-1, 1].map((s) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => { const a = (k / 8 - 0.5) * 2.5; return V(s * (Math.cos(a) * 0.105 - 0.03), 0, Math.sin(a) * 0.2); })), 24, 0.052, 12), ends = [-1, 1].map((e) => moved(bead(2), s * (Math.cos(1.25) * 0.105 - 0.03), 0, e * Math.sin(1.25) * 0.2, 0.052)); g.deleteAttribute('uv'); return mesh(`lip_${i}_${s < 0 ? 'l' : 'r'}`, mergeGeometries([g, ...ends].map((x) => (x.index ? x : x)))!, paint('#4fa84a', 0.45), V(p + s * 0.045, y.low - 0.015, F - 0.19)); }));
  big.add(group('stomata', ...lips));
  const corner = (x: number, h: number) => at.clone().add(V(x, h, F)); scene.add(group('lens', ring, stick('ray_1', spotAt.clone().add(V(0.04, 0.095, 0)), corner(-W, y.cap + 0.17), 0.006, paint('#33415c')), stick('ray_2', spotAt.clone().add(V(0.0, -0.105, 0)), corner(-W, 0.02), 0.006, paint('#33415c'))));

  // The Sun by day, the Moon by night.
  const high = V(0.2, 2.1, -0.35), warm = paint('#ffc928', 0.5, { emissive: '#ffb000', emissiveIntensity: 0.55 }), sun = group('sun_ball', ball('disc', 0.3, warm, V(), 40), mesh('spikes', mergeGeometries(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return moved(new THREE.CapsuleGeometry(0.03, 0.1, 6, 10), Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0, i % 2 ? 1 : 1.35, [0, 0, -a]); }))!, warm)); sun.position.copy(high);
  const sky = mesh('sky', new THREE.CylinderGeometry(0.52, 0.52, 0.03, 64), paint('#1d2a55', 0.8), V(0, 0, -0.05)); sky.rotation.x = Math.PI / 2; const bow = new THREE.Shape(); bow.absarc(0, 0, 0.27, 0.6, Math.PI * 2 - 0.6, false); bow.absarc(0.12, 0, 0.184, -0.975, 0.975, true);
  const moon = mesh('crescent', new THREE.ExtrudeGeometry(bow, { depth: 0.05, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3, curveSegments: 40 }), paint('#fff3c4', 0.5, { emissive: '#ffe9a0', emissiveIntensity: 0.35 }), V(0.02, 0, 0)), stars = mesh('stars', mergeGeometries([[0.25, 0.22, 0.022], [0.32, -0.12, 0.028], [0.16, 0.02, 0.02], [-0.1, 0.38, 0.02], [0.14, -0.36, 0.022], [-0.36, -0.22, 0.018]].map(([x, h, r]) => moved(bead(2), x, h, 0, r)))!, paint('#ffffff', 0.5, { emissive: '#ffffff', emissiveIntensity: 0.5 }));
  const night = group('night', sky, moon, stars); night.position.copy(high); night.scale.setScalar(TINY); scene.add(group('sun', sun), night);

  // What travels. Lines in the piece run just in front of the cut.
  const inside = (p: number[][], z = F + 0.09) => line(p.map(([a, b, c]) => V(at.x + a, at.y + b, c ?? z)), 14), plant = (p: THREE.Vector3[]) => line(p.map((q) => q.clone().add(V(0, 0, 0.055))), 18), climb = (r: number, t: number) => { const w = twigs[t], leaf = V(0, 0.03 - w.droop * 0.38, w.long * 0.62).applyEuler(leaves[t].rotation).add(w.to), foot = roots[r].slice().reverse(); return [...foot, ...[0.12, 0.3, 0.5, 0.7, 0.9].map((u) => stem.getPointAt(u * mix(0.2, 0.95, t / 7) + 0.02)).filter((q) => q.y < w.from.y - 0.05), w.from.clone(), w.to.clone(), leaf]; };
  const blue = paint('#2b8ce6', 0.2, { emissive: '#0b4f9c', emissiveIntensity: 0.25 }), wet = drop(0.036).deleteAttribute('uv') as G, sweet = paint('#ff9f1c', 0.35, { emissive: '#c45a00', emissiveIntensity: 0.25 }), lump = cell(0.04, 0.04, 0.04, 0.5, 12);
  const crowds: Record<string, Trip[]> = {}, add = (part: string, list: [string, number, G, THREE.Material, THREE.Vector3[], number?, boolean?, number?][]) => { const all = list.map((a) => crowd(...a)); crowds[part] = all.flatMap((a) => a.trips); scene.add(group(part, ...all.map((a) => a.o))); };
  add('water', [...[[0, 3], [1, 0], [2, 1], [3, 7], [4, 4]].map(([r, t], i): Parameters<typeof crowd> => [`wet_${i}`, 8, wet, blue, plant(climb(r, t)), 1, false, i * 0.21]), ['wet_in', 5, wet, blue, inside([[0.0, 0.62], [-0.18, 0.78], [-0.36, 0.98], [-0.42, 1.18]]), 1.1, false], ['wet_out', 5, wet, blue, inside([[0.12, 0.62], [0.32, 0.78], [0.48, 0.98], [0.54, 1.2]]), 1.1, false, 0.4]]);
  // Carbon dioxide has a dark ball between two red ones; oxygen is two red ones, as in the model of molecules.
  const gas = (balls: [number, number, string][]) => joined(balls.map(([x, r, c]): [G, string] => [moved(bead(2), x, 0, 0, r), c])), shiny = painted(0.35), dioxide = gas([[0, 0.05, '#343a44'], [-0.064, 0.037, '#e2382c'], [0.064, 0.037, '#e2382c']]), oxygen = gas([[-0.032, 0.045, '#ff5a4a'], [0.032, 0.045, '#ff5a4a']]);
  const [a, b] = pores, wayIn = [[[a - 0.3, -0.5], [a - 0.05, -0.2], [a, 0.1], [a + 0.05, 0.32], [a - 0.12, 0.75], [a - 0.18, 1.05]], [[b - 0.3, -0.5], [b - 0.06, -0.2], [b, 0.1], [b - 0.1, 0.35], [b - 0.12, 0.75], [b - 0.02, 1.05]]], wayOut = [[[a + 0.24, 1.05], [a + 0.2, 0.72], [a + 0.02, 0.34], [a, 0.1], [a + 0.1, -0.2], [a + 0.36, -0.5]], [[b + 0.24, 1.05], [b + 0.12, 0.72], [b + 0.05, 0.34], [b, 0.1], [b + 0.08, -0.2], [b + 0.32, -0.5]]];
  add('carbon', wayIn.map((p, i): Parameters<typeof crowd> => [`co_${i}`, 5, dioxide, shiny, inside(p, F + 0.14), 1.35, false, i * 0.1])); add('oxygen', wayOut.map((p, i): Parameters<typeof crowd> => [`ox_${i}`, 5, oxygen, shiny, inside(p, F + 0.2), 1.35, false, 0.1 + i * 0.1]));
  add('sugar', [...[[3, 0], [0, 1], [1, 2], [4, 4]].map(([t, r], i): Parameters<typeof crowd> => [`sweet_${i}`, 8, lump, sweet, plant(climb(r, t).reverse()), 0.95, false, i * 0.23]), ['sweet_in', 4, lump, sweet, inside([[-0.42, 1.1], [-0.36, 0.86], [-0.2, 0.62], [-0.04, 0.46]]), 1.05], ['sweet_out', 4, lump, sweet, inside([[0.5, 1.1], [0.42, 0.86], [0.24, 0.62], [0.06, 0.46]]), 1.05, false, 0.4]]);
  const beam = new THREE.CapsuleGeometry(0.024, 0.15, 6, 10).deleteAttribute('uv') as G, gold = paint('#ff9a00', 0.4, { emissive: '#ff8400', emissiveIntensity: 0.55 }), from = (x: number, h: number) => high.clone().add(V(x, h, 0.1)), ray = (p: THREE.Vector3, q: THREE.Vector3) => [p, p.clone().lerp(q, 0.5), q];
  const rays = [ray(from(-0.42, -0.2), V(X + 0.85, 1.22, 0.1)), ray(from(-0.5, -0.05), V(X + 0.3, 1.72, 0.1)), ray(from(-0.56, 0.1), V(X - 0.5, 1.5, 0.1)), ...[-0.7, -0.15, 0.4].map((x, i) => ray(from(0.25 + i * 0.12, -0.42 + i * 0.12), at.clone().add(V(x, y.cap + 0.24, 0.1))))].map((p, i) => crowd(`beam_${i}`, 4, beam, gold, p, 1, true, i * 0.13)); crowds.light = rays.flatMap((r) => r.trips); scene.getObjectByName('sun')!.add(group('light', ...rays.map((r) => r.o)));

  const S = 10, film = (name: string, ...tracks: THREE.KeyframeTrack[][]) => new THREE.AnimationClip(name, S, tracks.flat()), swap = [sizes(sun, S, [[0, TINY], [1, TINY]]), sizes(night, S, [[0, 1], [1, 1]])], wide = (k: number) => lips.map((o, i) => places(o, S, [0, 0.5, 1].map((t): [number, THREE.Vector3] => [t, o.position.clone().add(V((i % 2 ? 1 : -1) * k, 0, 0))])));
  const back = (list: Trip[], gate?: (t: number) => number) => travel(list.map((t) => ({ ...t, path: t.path.slice().reverse() })), S, 2, gate), few = (list: Trip[], n: number) => list.filter((_, i) => i % n === 0);
  const animations = [
    film('Water', travel(crowds.water, S, 2), wide(0.012)),
    film('Gases', travel(crowds.light, S, 6), travel(crowds.carbon, S, 2), travel(crowds.oxygen, S, 2), wide(0.012)),
    film('Food', travel(crowds.light, S, 6), travel(crowds.sugar, S, 2), wide(0.012)),
    film('Day', travel(crowds.light, S, 6), travel(few(crowds.water, 2), S, 2), travel(crowds.carbon, S, 2), travel(crowds.oxygen, S, 2), travel(few(crowds.sugar, 2), S, 2), wide(0.012)),
    // At night the plant only breathes: oxygen goes in and carbon dioxide comes out, slowly, through openings that are nearly shut.
    film('Night', swap, back(few(crowds.carbon, 2)), back(few(crowds.oxygen, 2)), wide(-0.022)),
  ];
  return { scene, animations };
};
