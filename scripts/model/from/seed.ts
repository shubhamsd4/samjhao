/** A bean from seed to young plant in cut soil: five stages in a row, one that grows, and above them a bean shown large and open. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blade } from './photosynthesis.ts';
import { record } from './record.ts';
import { ball, dice, group, mesh, paint, stick, V } from './shapes.ts';
import { arrow, band, bead, change, changing, crowd, drop, hills, joined, line, mix, moved, painted, sizes, soft, steps, tint, TINY, top, travel, under, type Block, type Trip } from './land.ts';

type G = THREE.BufferGeometry;
const PI = Math.PI, FRONT = 0.03, DEPTH = -0.42, UP = V(0, 1, 0);
/** A tube of n steps through these points that gets thinner. All tubes of one n have the same points in the same order. */
function pipe(p: THREE.Vector3[], r: (s: number) => number, n = p.length - 1, k = 8): G {
  const P: number[] = [], N: number[] = [], I: number[] = [];
  for (let i = 0; i <= n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n, i + 1)], t = b.clone().sub(a); if (t.length() < 1e-6) t.copy(UP); t.normalize(); const x = V(0, 0, 1).cross(t).normalize(), z = t.clone().cross(x); for (let j = 0; j <= k; j++) { const w = (j / k) * 2 * PI, q = x.clone().multiplyScalar(Math.cos(w)).addScaledVector(z, Math.sin(w)); P.push(...p[i].clone().addScaledVector(q, r(i / n)).toArray()); N.push(...q.toArray()); if (i < n && j < k) { const u = i * (k + 1) + j, v = u + k + 1; I.push(u, u + 1, v, u + 1, v + 1, v); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
/** The plant at u, from 0, a dry seed, to 1, a young plant with leaves. */
function shape(u: number) {
  const low = V(-0.11, DEPTH, FRONT), long = 0.97 * soft(0.26, 0.68, u), turn = PI * (u < 0.46 ? mix(0.5, 0.86, soft(0.28, 0.44, u)) : 0.86 * (1 - soft(0.46, 0.68, u))), arc = Math.min(long * 0.85, 0.34), n = 36, stem = [low.clone()]; let a = arc < 1e-3 ? turn : 0;
  for (let i = 1; i <= n; i++) { const s = (i / n) * long; a = arc < 1e-3 ? turn : turn * soft(long - arc, long, s); const w = 0.07 * Math.sin(s * 5) * soft(0.6, 0.8, u); stem.push(stem[i - 1].clone().add(V(Math.sin(a + w), Math.cos(a + w), 0).multiplyScalar(long / n))); }
  const node = stem[n].clone(), high = 0.62 * soft(0.66, 0.96, u), upper = Array.from({ length: 13 }, (_, i) => node.clone().add(V(0.03 * Math.sin((i / 12) * 3) * high, (i / 12) * high, 0))), pair = upper[12].clone(), tip = pair.clone().add(V(-0.01, 0.24 * soft(0.8, 1, u), 0)), last = Array.from({ length: 5 }, (_, i) => pair.clone().lerp(tip, i / 4));
  const down = 0.8 * soft(0.1, 0.78, u), main = Array.from({ length: 25 }, (_, i) => { const s = i / 24; return low.clone().add(V(0.05 * Math.sin(s * 4) * down + 0.02 * s, -s * down, 0)); });
  const sides = Array.from({ length: 8 }, (_, i) => { const s = 0.12 + i * 0.095, l = (0.42 - 0.025 * i) * soft(0.34 + i * 0.05, 0.98, u), from = main[Math.round(s * 24)], d = i % 2 ? 1 : -1; return Array.from({ length: 11 }, (_, k) => { const q = k / 10; return from.clone().add(V(d * l * q * (1 - 0.25 * q), -l * (0.25 * q + 0.42 * q * q) + 0.02 * l * Math.sin(q * 9 + i), 0.004)); }); });
  const root = mergeGeometries([pipe(main, (s) => (0.036 * soft(0.05, 0.4, u) + 0.004) * (1 - 0.72 * s) * (s > 0.985 ? 0.3 : 1)), ...sides.map((p) => pipe(p, (s) => 0.0145 * soft(0.3, 0.5, u) * (1 - 0.7 * s) + 0.0006, 10, 6))])!, r = 0.012 + 0.03 * soft(0.2, 0.5, u);
  return { root, stem: mergeGeometries([pipe(stem, (s) => r * (1 - 0.22 * s)), pipe(upper, (s) => (0.004 + 0.026 * soft(0.62, 0.8, u)) * (1 - 0.2 * s)), pipe(last, () => 0.003 + 0.016 * soft(0.78, 0.95, u))])!, low, node, pair, tip, a: long < 1e-3 ? turn : a };
}
/** Half a bean: a flat face at x = 0 and a round back on the side of s. Its foot is at 0 and it goes up. */
const half = (s: number, long: number, wide: number, thick: number): G => { const g = new THREE.SphereGeometry(1, 28, 20), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * s, y = P.getY(i), z = P.getZ(i); P.setXYZ(i, s * Math.max(0.004, x * thick), long * (y * 0.5 + 0.5), z * wide * 0.5); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };

export default () => {
  const scene = new THREE.Group(), roll = dice(21), both = { side: THREE.DoubleSide };
  const land: Block = { w: 4.5, d: 1.05, nx: 110, nz: 30, h: (x, z) => 0.03 * hills(x * 2.4 + 1, z * 3) }, deep = -1.42, soil = group('soil'), stones = joined(Array.from({ length: 34 }, (_, i): [G, string] => { const r = 0.028 + 0.035 * roll(), x = (roll() - 0.5) * 4.2, y = -0.3 - roll() * 1.02; return [moved(bead(2), x, y, 0.522, [r * 1.35, r, 0.015], [0, 0, roll()]), ['#b39a80', '#9b8671', '#c9b397'][i % 3]]; }));
  soil.add(mesh('soil_top', top(land, (x, z) => tint('#6b4629', '#83593b', 0.5 + 0.5 * hills(x * 5, z * 6))), painted(1)), mesh('soil_a', band(land, land.h, () => -0.24, '#6b4529', 0, '#75492b'), painted(1)), mesh('soil_b', band(land, () => -0.24, () => -0.9, '#8d5f3c', 0, '#97683f'), painted(1)), mesh('soil_c', band(land, () => -0.9, () => deep, '#a97b50', 0, '#a87a52'), painted(1)), under(land, deep, '#7b5638'), mesh('stones', stones, painted(0.9)));
  soil.position.z = -0.525; scene.add(soil);
  const part = Object.fromEntries(['coat', 'cotyledons', 'root', 'stem', 'leaves'].map((n) => [n, group(n)])); scene.add(...Object.values(part));
  const cream = paint('#ead58f', 0.45), pale = paint('#c9d27a', 0.5), brown = paint('#a5432f', 0.32), white = paint('#f7ecd0', 0.6), green = paint('#86bd52', 0.6), leaf = painted(0.5, both), skin = mergeGeometries([half(1, 0.33, 0.235, 0.09), half(-1, 0.33, 0.235, 0.09)])!, big = blade(0.66, 0.5, 0.26, 1), small = blade(0.34, 0.2, 0.08, 2);
  /** One plant. `set` puts everything that is not a tube where it is at u. */
  function plant(id: string, x: number, u: number, grows = 0) {
    const s = shape(u), at = V(x, 0, 0), more = Array.from({ length: grows }, (_, i) => shape((i + 1) / grows)), root = grows ? changing(`${id}_root`, [s.root, ...more.map((q) => q.root)], white) : mesh(`${id}_root`, s.root, white), stem = grows ? changing(`${id}_stem`, [s.stem, ...more.map((q) => q.stem)], green) : mesh(`${id}_stem`, s.stem, green); root.position.copy(at); stem.position.copy(at);
    const lobes = [1, -1].map((k, i) => mesh(`${id}_lobe${i}`, half(k, 0.3, 0.2, 0.078), u > 0.6 ? pale : cream)), coat = mesh(`${id}_coat`, skin, brown), pair = [78, -78].map((_, i) => mesh(`${id}_leaf${i}`, big, leaf)), young = [15, 135, 255].map((_, i) => mesh(`${id}_young${i}`, small, leaf));
    const set = (u: number) => {
      const q = shape(u), open = 1.05 * soft(0.58, 0.76, u), fat = 1 + 0.14 * soft(0, 0.12, u), thin = 1 - 0.45 * soft(0.82, 1, u);
      lobes.forEach((o, i) => { o.position.copy(q.node).add(at); o.rotation.set(0, 0, -q.a + (i ? open : -open)); o.scale.set(fat * thin, fat * mix(1, 0.75, soft(0.82, 1, u)), fat * thin); });
      // The coat goes along at first, and then falls off on the ground.
      const off = soft(0.5, 0.62, u), from = shape(Math.min(u, 0.55)); coat.position.copy(from.node.clone().lerp(V(0.2, 0.035, 0.0), off)).add(at); coat.rotation.set(0, 0, mix(-from.a, -PI * 0.5, off)); coat.scale.set(fat * mix(1.02, 0.5, off), fat * mix(1, 0.85, off), fat);
      const g1 = soft(0.66, 0.95, u), g2 = soft(0.82, 1, u); pair.forEach((o, i) => { const t = (i ? -78 : 78) * (PI / 180); o.position.copy(q.pair).add(at); o.rotation.set(mix(-1.4, -0.42, g1), t, 0.7 * Math.sin(t), 'YXZ'); o.scale.setScalar(Math.max(TINY, g1)); }); young.forEach((o, i) => { const t = (15 + i * 120) * (PI / 180); o.position.copy(q.tip).add(at); o.rotation.set(mix(-1.5, -0.75, g2), t, 0, 'YXZ'); o.scale.setScalar(Math.max(TINY, g2)); });
    }; set(u);
    part.root.add(root); part.stem.add(stem); part.cotyledons.add(...lobes); part.coat.add(coat); const show = u > 0.7 || grows ? [...pair, ...young] : []; if (show.length) part.leaves.add(...show); return { all: [root, stem, ...lobes, coat, ...show], moving: [...lobes, coat, ...show], root, stem, set };
  }
  const row = [[-1.8, 0.04], [-1.05, 0.33], [-0.3, 0.47], [0.6, 0.76], [1.62, 1]].map(([x, u], i) => plant(`stage${i}`, x, u)), N = 14, one = plant('grow', 0.55, 0, N); for (const o of one.all) o.scale.setScalar(TINY);

  // The large bean: its back half lies still, the front half opens like a book.
  const B = V(-1.27, 1.02, 0.1), bean = (k: number, grow: number): G => { const g = new THREE.SphereGeometry(1, 56, 36).rotateX(PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, -0.27 - x * 0.31 * grow - 0.12 * (1 - 2 * y * y), Math.sign(y) * Math.abs(y) ** 0.88 * 0.56 * grow, z * k < 0 ? z * 0.21 * grow : 0); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
  const flesh = paint('#f3e2ad', 0.5), back = group('bean_back', mesh('bean_half1', bean(1, 1), flesh)), lid = group('bean_lid', mesh('bean_half2', bean(-1, 1), flesh)), shell1 = group('shell_back', mesh('shell1', bean(1, 1.075), brown)), shell2 = group('shell_lid', mesh('shell2', bean(-1, 1.075), brown));
  shell1.children[0].position.z = -0.012; shell2.children[0].position.z = 0.012; for (const o of [back, lid, shell1, shell2]) o.position.copy(B); for (const o of [lid, shell2]) { o.rotation.y = PI * 0.95; o.position.x += 0.05; } part.cotyledons.add(back, lid); part.coat.add(shell1, shell2);
  const eye = mesh('scar', bead(3), paint('#f3e3cf', 0.6)); eye.scale.set(0.035, 0.1, 0.05); eye.position.set(-0.055, 0.02, 0.05); shell2.add(eye);
  const axis = line([V(-0.13, 0.33, 0.06), V(-0.18, 0.17, 0.08), V(-0.27, 0.06, 0.08), V(-0.35, -0.02, 0.07)], 30), tinyroot = group('tinyroot', mesh('tinyroot_shape', pipe(axis.slice(0, 19), (s) => 0.066 * Math.min(1, 0.12 + s * 2.2), 18, 14), paint('#c3cf62', 0.45)), ball('tinyroot_tip', 0.016, paint('#c3cf62', 0.45), axis[0], 16)); tinyroot.position.copy(B); scene.add(tinyroot);
  const bud = blade(0.29, 0.18, 0.03, 3), tinyshoot = group('tinyshoot', mesh('tinyshoot_stem', pipe(axis.slice(18), (s) => 0.066 - 0.026 * s, 12, 14), paint('#8fc455', 0.5)), ...[0.42, -0.35].map((t, i) => { const m = mesh(`bud${i}`, bud, leaf, axis[30].clone().add(V(0.02, 0.01, 0.012 + i * 0.014))); m.quaternion.setFromUnitVectors(V(0, 0, 1), V(Math.cos(PI * 1.18 + t), Math.sin(PI * 1.18 + t), 0.05).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0)); const up = V(0, 1, 0).applyQuaternion(m.quaternion), z = V(0, 0, 1), f = V(0, 0, 1).applyQuaternion(m.quaternion), a = Math.atan2(up.clone().cross(z).dot(f), up.dot(z)); m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(f, a)); return m; })); tinyshoot.position.copy(B); scene.add(tinyshoot);
  const ink = paint('#33415c', 0.5), seen = V(-1.76, DEPTH, 0.13), ring = mesh('ring', new THREE.TorusGeometry(0.235, 0.012, 10, 48), ink, seen); scene.add(group('lens', ring, stick('ray_1', seen.clone().add(V(-0.225, 0.06, 0)), B.clone().add(V(-0.62, -0.3, -0.08)), 0.006, ink), stick('ray_2', seen.clone().add(V(0.2, 0.12, 0)), B.clone().add(V(-0.16, -0.5, -0.08)), 0.006, ink)));

  // What a seed needs, on its way to the one that grows.
  const crowds: Record<string, Trip[]> = {}, add = (name: string, list: Parameters<typeof crowd>[]) => { const all = list.map((a) => crowd(...a)); crowds[name] = all.flatMap((a) => a.trips); scene.add(group(name, ...all.map((a) => a.o))); }, X = 0.55, z = 0.1;
  add('water', [[-0.5, -0.12], [-0.12, 0.0], [0.3, 0.1]].map(([a, b], i): Parameters<typeof crowd> => [`wet${i}`, 5, drop(0.045).deleteAttribute('uv') as G, paint('#2b8ce6', 0.2, { emissive: '#0b4f9c', emissiveIntensity: 0.25 }), line([V(X + a * 1.2, 0.75, z), V(X + a, 0.1, z), V(X + a * 0.7, -0.15, z), V(X + b, DEPTH + 0.13, z)], 16), 1, false, i * 0.07]));
  add('air', [[0.95, 0.24, 0.03], [-0.95, -0.24, 0]].map(([a, b, c], i): Parameters<typeof crowd> => [`breath${i}`, 6, bead(3), paint('#e6f6ff', 0.15, { emissive: '#8fc9e8', emissiveIntensity: 0.3 }), line([V(X + a * 1.1, 0.55, z), V(X + a, 0.05, z), V(X + a * 0.88, -0.22, z), V(X + a * 0.55, -0.32, z), V(X + b, DEPTH + c, z)], 16), 0.046, false, i * 0.08]));
  const wave = mergeGeometries([pipe(Array.from({ length: 21 }, (_, i) => V(0.035 * Math.sin((i / 20) * PI * 3), -0.17 + i * 0.013, 0)), () => 0.017), moved(new THREE.ConeGeometry(0.05, 0.1, 14).deleteAttribute('uv') as G, 0, 0.135, 0)])!;
  add('warmth', [-0.42, 0.02, 0.46].map((a, i): Parameters<typeof crowd> => [`heat${i}`, 3, wave, paint('#ff5a2b', 0.4, { emissive: '#ff3c00', emissiveIntensity: 0.45 }), line([V(X + a * 1.5, -1.32, z), V(X + a * 1.2, -1.0, z), V(X + a * 0.7, DEPTH - 0.24, z)], 10), 1, false, i * 0.11]));

  const gone = (S: number) => row.flatMap((p) => p.all.map((o) => sizes(o, S, [[0, TINY], [1, TINY]]))).concat(sizes(scene.getObjectByName('lens')!, S, [[0, TINY], [1, TINY]]));
  /** The one plant goes from u = 0 to `to`, stands for a while, and is gone for a moment before it begins again. */
  const grow = (name: string, S: number, to: number, by: number, more: THREE.KeyframeTrack[] = []) => {
    const u = (t: number) => to * Math.min(1, Math.max(0, (t - 0.05) / by)), there = (t: number) => Math.min(1, soft(0, 0.03, t), soft(1, 0.96, t)), film = record(name, S, 120, one.moving, (t) => { one.set(u(t)); for (const o of one.moving) o.scale.multiplyScalar(Math.max(TINY, there(t))); }), times = Array.from({ length: 121 }, (_, i) => i / 120);
    for (const o of [one.root, one.stem]) film.tracks.push(change(o, S, times.map((t) => [t, steps(u(t), N)])), sizes(o, S, [0, 0.03, 0.96, 1].map((t) => [t, there(t)]))); film.tracks.push(...gone(S), ...more); one.set(0); for (const o of one.moving) o.scale.setScalar(TINY); return film;
  };
  const turnlid = (S: number) => record('Open', S, 60, [lid, shell2], (t) => { const k = soft(0.12, 0.42, t) * soft(1, 0.8, t); for (const o of [lid, shell2]) o.rotation.y = PI * 0.95 * k; }), open = turnlid(8); for (const o of [lid, shell2]) o.rotation.y = PI * 0.95;
  const S = 14; return { scene, animations: [open, grow('Grow', S, 1, 0.77), grow('Needs', 12, 0.42, 0.62, [...travel(crowds.water, 12, 3), ...travel(crowds.air, 12, 2), ...travel(crowds.warmth, 12, 3)])] };
};
