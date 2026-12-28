/** The ear twice: cut open from the outer ear to the nerve, and one of its balance rings with the head that turns.
 * The outer ear is BodyParts3D from Human-Atlas, see human-atlas.ts. Everything inside is ours, and larger than it is. */
import * as THREE from 'three';
import { atlas, clay, halve, part, split } from './human-atlas.ts';
import { record } from './record.ts';
import { ball, group, mesh, paint, V } from './shapes.ts';
import { both, brick, curve, ease, egg, hose, less, melt, orb, pipe, solid, type Skin } from './soft.ts';

type P = THREE.Vector3;
const glass = (color: string, opacity: number, roughness = 0.2) => Object.assign(clay(color, roughness), { transparent: true, opacity, depthWrite: false });
const front = (g: THREE.BufferGeometry, lift = 0) => { const to = new THREE.Matrix4().makeRotationY(Math.PI / 2), back = to.clone().invert(), h = halve(g.applyMatrix4(to), lift); for (const x of [h.stays, h.goes, h.face]) x?.applyMatrix4(back); return h; };
const NONE = 0.001, on = (x: number) => Math.max(NONE, x), TAU = Math.PI * 2;

export default async () => {
  const he = await atlas('male'), scene = new THREE.Group(), clips: THREE.AnimationClip[] = [], yellow = clay('#e9b21c', 0.45), spark = paint('#fff6a0', 0.15), skin = clay('#c98560', 0.5);

  // ---------- from the outer ear to the nerve ----------
  {
    const k = group('hearing'), all: THREE.Object3D[] = [];
    const g = split(await he.shape(/^External ear$/), (p) => p.x)[1]; g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(V()), z = b.getSize(V()); console.warn('ear', c.toArray().join(), z.toArray().join(), g.index!.count / 3);
    g.translate(-c.x, -c.y, -c.z);
    const s = 4.3 / z.y; g.scale(s, s, s).translate(-2.15 - (z.x * s) / 2 + 0.45, 0.15, 0); part(k, 'outer', [g, skin]);
    // The block of the head it sits in, cut away in front. Every room in it is open.
    const canal = pipe(...curve([[-2.9, -0.05, 0, 0.5], [-2.1, 0, 0, 0.42], [-1.1, 0.12, 0, 0.35], [-0.05, -0.02, 0, 0.42]], 16)), room = melt(0.15, egg([0.6, 0.12, 0], [0.62, 0.86, 0.55]), brick([0.12, 0, 0], [0.14, 0.44, 0.44], 0.1)), tube = pipe(...curve([[0.62, -0.55, 0, 0.24], [1.0, -1.05, 0, 0.13], [1.7, -1.55, 0, 0.12], [2.6, -2.05, 0, 0.17], [3.1, -2.5, 0, 0.2]], 18)), nest = melt(0.25, egg([2.25, 0.3, 0], [1.08, 1.2, 0.75]), egg([2.75, -0.35, 0], [0.95, 0.85, 0.75]), pipe([3.2, -0.1, 0, 0.3], [4.6, -0.05, 0, 0.32]));
    const holes = [canal, room, tube, nest], block = brick([1.05, -0.02, 0], [3.15, 2.08, 1.2], 0.25), line = (_x: number, y: number) => -0.75 + 0.2 * Math.sin(y * 1.7), A: [number, number, number] = [-2.3, -2.25, -1.35], B: [number, number, number] = [4.35, 2.2, 1.35], cut = less(0.05, block, ...holes);
    for (const [name, f, c1, c2] of [['flesh', both(0.02, cut, (x, y) => x - line(x, y)), '#c98560', '#d98a72'], ['skull', both(0.02, cut, (x, y) => line(x, y) - x), '#b98a50', '#c99b5c']] as const) { const h = front(solid(f, A, B, 0.062)); part(k, name, [h.stays, clay(c1, 0.65)], [solid(both(0.004, f, (_x, _y, q) => Math.abs(q) - 0.02), [A[0], A[1], -0.075], [B[0], B[1], 0.075], 0.03), clay(c2, 0.75)]); }
    const lining = (name: string, f: Skin, clip: Skin, color: string, a: [number, number, number], e: [number, number, number]) => part(k, name, [front(solid(both(0.01, both(0.01, (x, y, q) => f(x, y, q) - 0.015, (x, y, q) => -f(x, y, q) - 0.055), clip), a, e, 0.034)).stays, clay(color, 0.5)]); lining('canal', canal, (x) => Math.max(x - 0.0, -2.35 - x), '#e39a86', [-2.5, -0.7, -0.6], [0.1, 0.7, 0.6]); lining('throat_tube', tube, (_x, y) => Math.max(y + 0.72, -2.12 - y), '#cf5f6c', [0.3, -2.3, -0.35], [3.2, -0.5, 0.35]);
    lining('room', room, (x) => 0.03 - x, '#b04a56', [-0.1, -0.95, -0.7], [1.4, 1.15, 0.7]);
    // The eardrum: a thin skin like a flat funnel, its tip pulled in by the hammer.
    const deep = 0.14, shape = new THREE.LatheGeometry([[0.001, deep], [0.08, deep * 0.9], [0.2, deep * 0.6], [0.32, deep * 0.25], [0.41, 0], [0.44, -0.012], [0.44, -0.035], [0.4, -0.03], [0.3, deep * 0.2], [0.18, deep * 0.52], [0.001, deep * 0.86]].map(([r, y]) => new THREE.Vector2(r, y)), 40).rotateZ(-Math.PI / 2), drum = group('drum', mesh('drum_skin', shape, Object.assign(clay('#d9707a', 0.3), { side: THREE.DoubleSide }))); drum.rotation.z = 0.12; k.add(drum); all.push(drum);
    // Hammer, anvil, stirrup.
    const pin = V(0.4, 0.62, 0.1), bone = (name: string, f: Skin, color: string, at: P, from: [number, number, number], to: [number, number, number]) => { const o = group(name, mesh(`${name}_bone`, solid(f, from, to, 0.022).translate(-at.x, -at.y, -at.z), clay(color, 0.35))); o.position.copy(at); k.add(o); all.push(o); return o; };
    const hammer = bone('hammer', melt(0.07, pipe(...curve([[0.15, -0.03, 0.08, 0.045], [0.17, 0.2, 0.08, 0.055], [0.25, 0.45, 0.09, 0.07], [0.32, 0.66, 0.1, 0.15]], 14)), pipe([0.24, 0.4, 0.09, 0.05], [0.14, 0.42, 0.12, 0.03])), '#f1e2bd', pin, [0, -0.15, -0.15], [0.55, 0.9, 0.35]);
    const anvil = bone('anvil', melt(0.07, orb(0.6, 0.64, 0.1, 0.15), pipe([0.6, 0.66, 0.1, 0.11], [0.88, 0.74, 0.08, 0.045]), pipe(...curve([[0.62, 0.58, 0.1, 0.1], [0.7, 0.35, 0.1, 0.06], [0.72, 0.12, 0.1, 0.048], [0.82, 0.07, 0.1, 0.05]], 14))), '#dcb36c', pin, [0.35, -0.1, -0.12], [1.0, 0.9, 0.32]);
    const stirrup = bone('stirrup', melt(0.04, orb(0.91, 0.07, 0.1, 0.055), pipe(...curve([[0.93, 0.09, 0.1, 0.034], [1.02, 0.21, 0.1, 0.034], [1.19, 0.22, 0.1, 0.036]], 10)), pipe(...curve([[0.93, 0.05, 0.1, 0.034], [1.02, -0.07, 0.1, 0.034], [1.19, -0.08, 0.1, 0.036]], 10)), brick([1.215, 0.07, 0.1], [0.028, 0.2, 0.12], 0.026)), '#b98246', V(1.05, 0.07, 0.1), [0.8, -0.2, -0.08], [1.3, 0.34, 0.28]);
    // The inner ear: a small room, three rings above it and the snail below.
    const shell = glass('#5a7fd6', 0.5), ring = clay('#8a63c9', 0.35), hall = V(1.62, 0.16, 0.05); const rings = group('rings'); k.add(rings);
    for (const [i, [n, m, r]] of ([[V(0.75, 0, 0.66), V(1.62, 0.86, 0.1), 0.52], [V(-0.7, 0, 0.71), V(2.22, 0.78, -0.02), 0.5], [V(0.05, 0.93, 0.36), V(2.08, 0.32, 0.3), 0.44]] as [P, P, number][]).entries()) {
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n.normalize()), at = Math.atan2(...(() => { const d = hall.clone().sub(m).applyQuaternion(q.clone().invert()); return [d.y, d.x] as [number, number]; })()), pts = Array.from({ length: 33 }, (_, j) => { const a = at + 0.35 + ((TAU - 0.7) * j) / 32; return V(Math.cos(a) * r, Math.sin(a) * r).applyQuaternion(q).add(m); }); pts.unshift(hall.clone()); pts.push(hall.clone()); rings.add(mesh(`ring_${i}`, hose(pts, (t) => 0.085 + 0.055 * Math.exp(-(((t - 0.12) / 0.05) ** 2)), ring, undefined, 80, 14), ring));
    }
    rings.add(mesh('hall', solid(egg([hall.x, hall.y, hall.z], [0.36, 0.34, 0.32]), [1.2, -0.25, -0.35], [2.05, 0.6, 0.45], 0.03), ring));
    const S = V(2.85, -0.42, 0.05), turns = 2.6, snail = (t: number, up = 0) => { const a = 2.55 + t * turns * TAU, r = 0.72 * (1 - t) ** 0.85 + 0.09; return V(S.x + Math.cos(a) * r, S.y + Math.sin(a) * r, S.z + 0.42 * t + up); }, way = [V(1.72, 0.05, 0.05), V(1.95, -0.05, 0.05), ...Array.from({ length: 90 }, (_, i) => snail(i / 89))]; const cochlea = group('cochlea'); k.add(cochlea); cochlea.add(mesh('snail', hose(way, (t) => 0.2 * (1 - t) ** 0.6 + 0.045, shell, undefined, 240, 16), shell)); cochlea.add(mesh('snail_core', solid(pipe([S.x, S.y, -0.3, 0.17], [S.x, S.y, 0.4, 0.06]), [S.x - 0.25, S.y - 0.25, -0.55], [S.x + 0.25, S.y + 0.25, 0.55], 0.035), clay('#3f5fb8', 0.4)));
    const band = group('haircells'), hair = clay('#f39a1d', 0.3), cells = Array.from({ length: 54 }, (_, i) => { const t = ((i + 0.5) / 54) ** 0.8, o = ball(`cell_${i}`, 0.052 - 0.022 * t, hair, snail(t), 10); return o; }); band.add(mesh('band', hose(way.slice(2), (t) => 0.026 - 0.012 * t, clay('#b9560c', 0.4), undefined, 200, 6), clay('#b9560c', 0.4)), ...cells); k.add(band); all.push(...cells);
    const N1 = [V(S.x, S.y, -0.25), V(3.2, -0.3, -0.3), V(3.7, -0.12, -0.2), V(4.6, -0.05, -0.1)], N2 = [V(1.75, 0.35, -0.25), V(2.3, 0.35, -0.45), V(3.1, 0.12, -0.4), V(3.7, 0.0, -0.2), V(4.6, 0.05, -0.08)], nerve = group('nerve', mesh('nerve_hear', hose(N1, (t) => 0.1 + 0.05 * t, yellow, undefined, 40, 12), yellow), mesh('nerve_balance', hose(N2, () => 0.075, yellow, undefined, 50, 12), yellow)); k.add(nerve);
    const c1 = new THREE.CatmullRomCurve3(N1), signal = Array.from({ length: 6 }, (_, i) => ball(`signal_${i}`, 0.075, spark, c1.getPointAt(0.5), 12)); nerve.add(...signal); all.push(...signal);
    // Sound: rings of pressed air on their way in.
    const wave = group('sound'), air = glass('#2f7fe0', 0.75), hoop = new THREE.TorusGeometry(1, 0.045, 10, 48).rotateY(Math.PI / 2), waves = Array.from({ length: 8 }, (_, i) => mesh(`wave_${i}`, hoop, air)); wave.add(...waves); k.add(wave); all.push(...waves);
    clips.push(record('Hear', 8, 320, all, (t) => {
      const beat = Math.sin(t * TAU * 16), a = 0.11 * beat; hammer.rotation.z = a; anvil.rotation.z = a * 0.95; stirrup.position.x = 1.05 + 0.5 * a; drum.scale.set(1 + (a * 0.62) / deep, 1, 1);
      waves.forEach((o, i) => { const u = (t * 2 + i / 8) % 1, x = -5.3 + 5.25 * u, r = x < -2.6 ? 0.34 + 0.75 * ease(-2.3, -5.3, x) : 0.3; o.position.set(x, x < -2.2 ? 0 : 0.08 * ease(-2.2, -1.1, x) * (1 - ease(-0.6, 0, x)), 0.02); o.scale.set(on(ease(0, 0.08, u) * (1 - ease(0.96, 1, u)) * 0.9), r, r); if (u < 0.01 || u > 0.99) o.scale.setScalar(NONE); });
      cells.forEach((o, i) => { const s = i / 54, w = Math.sin((s * 5 - t * 16) * TAU), big = Math.exp(-(((s - 0.45) / 0.3) ** 2)); o.scale.setScalar(1 + 0.75 * big * w); o.position.copy(snail(((i + 0.5) / 54) ** 0.8, 0.05 * big * w)); });
      signal.forEach((o, i) => { const u = (t * 4 + i / 6) % 1; o.position.copy(c1.getPointAt(u)); o.position.z += 0.1; o.scale.setScalar(on(Math.sin(Math.PI * u))); });
    })); hammer.rotation.z = anvil.rotation.z = 0; stirrup.position.x = 1.05; drum.scale.setScalar(1); cells.forEach((o, i) => { o.scale.setScalar(1); o.position.copy(snail(((i + 0.5) / 54) ** 0.8)); }); for (const o of [...signal, ...waves]) o.scale.setScalar(NONE); k.scale.setScalar(0.03); scene.add(k);
  }

  // ---------- one balance ring, and the head that turns with it ----------
  {
    const k = group('balance'), lean = group('lean'), spin = group('spin'); lean.rotation.x = -0.62; lean.add(spin); k.add(lean); const R = 1.75, wide = (a: number) => 0.27 + 0.2 * Math.exp(-((Math.atan2(Math.sin(a + Math.PI / 2 - 0.0), Math.cos(a + Math.PI / 2)) / 0.3) ** 2));
    // The ring is widest at the bottom. There a soft flap stands in the fluid.
    const loop = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * TAU; return V(Math.cos(a) * R, Math.sin(a) * R); }), wall = glass('#8a63c9', 0.42); spin.add(group('bigring', mesh('bigring_wall', hose(loop, (t) => wide(t * TAU), wall, undefined, 160, 20, true), wall)));
    const flap = group('flap', mesh('flap_jelly', solid(melt(0.05, egg([0, 0.3, 0], [0.085, 0.42, 0.26]), egg([0, 0.02, 0], [0.16, 0.12, 0.26])), [-0.25, -0.2, -0.35], [0.25, 0.8, 0.35], 0.03), clay('#f28a1e', 0.35))); flap.position.set(0, -R - 0.36, 0); spin.add(flap);
    const nv = group('bignerve', mesh('bignerve_line', hose([V(0, -R - 0.36, 0), V(0, -R - 0.62, 0), V(0.05, -R - 0.95, 0)], (t) => 0.17 - 0.06 * t, yellow, undefined, 24, 14), yellow)); spin.add(nv); const sig = Array.from({ length: 5 }, (_, i) => ball(`fire_${i}`, 0.1, spark, V(0, -R - 0.6, 0), 12)); nv.add(...sig);
    const wet = clay('#2f86e8', 0.2), M = 30, fluid = group('fluid'), drops = Array.from({ length: M }, (_, i) => ball(`drop_${i}`, 0.1, wet, V(), 14)); fluid.add(...drops); spin.add(fluid);
    // A child's head, seen from above. z is up, the nose looks down the page.
    const head = group('head'), face = clay('#b8734a', 0.5), dark = clay('#2a1c18', 0.6); head.add(mesh('head_skin', solid(melt(0.08, egg([0, 0, 0], [0.62, 0.72, 0.74]), egg([0, -0.74, -0.12], [0.1, 0.13, 0.12]), egg([-0.64, 0.02, -0.12], [0.09, 0.15, 0.2]), egg([0.64, 0.02, -0.12], [0.09, 0.15, 0.2]), pipe([0, 0.05, -0.5, 0.3], [0, 0.05, -0.95, 0.3])), [-0.85, -1.0, -1.35], [0.85, 0.85, 0.85], 0.045), face), mesh('head_hair', solid(less(0.05, egg([0, 0.05, 0.05], [0.68, 0.75, 0.77]), (x, y, q) => Math.max(y + 0.42 - 0.35 * (0.62 - q), -0.0 + (q - 0.62) * 0.8) , brick([0, -0.6, -0.5], [0.52, 0.62, 0.75], 0.2)), [-0.8, -0.85, -0.85], [0.8, 0.9, 0.95], 0.045), dark));
    for (const e of [-1, 1]) head.add(ball(`eye_white_${e + 1}`, 0.1, clay('#ffffff', 0.2), V(e * 0.23, -0.62, 0.08), 16), ball(`eye_${e + 1}`, 0.055, dark, V(e * 0.235, -0.7, 0.09), 12)); spin.add(head);
    // How fast the head turns, and the fluid that follows late: worked out step by step.
    const n = 336, vh: number[] = [], vf: number[] = [], pull = 0.085; let f = 0; for (let i = 0; i <= n; i++) { const t = i / n, h = ease(0.04, 0.12, t) * (1 - ease(0.44, 0.5, t)); vh.push(h); vf.push(f); f += ((h - f) / pull) / n; }
    const sum = (l: number[]) => { let s = 0; return l.map((x) => (s += x)); }, ah = sum(vh), rel = vf.map((x, i) => x - vh[i]), ar = sum(rel), whole = 5 * TAU, unit = whole / ah.at(-1)!; ar.forEach((_, i) => (ar[i] -= (ar.at(-1)! * i) / n));
    const all = [spin, flap, ...drops, ...sig], rest = (i: number) => { const a = (i / M) * TAU + 0.1; return a; }, put = (o: THREE.Object3D, a: number) => { const d = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)), near = Math.exp(-((d / 0.13) ** 2)); o.position.set(Math.cos(a) * (R - 0.2 * near), Math.sin(a) * (R - 0.2 * near), 0.1 + 0.16 * near); };
    clips.push(record('Spin', 14, n, all, (t) => { const i = Math.round(t * n), q = rel[i]; spin.rotation.z = ah[i] * unit; flap.rotation.z = -0.75 * q; drops.forEach((o, j) => put(o, rest(j) + ar[i] * unit * 0.55)); sig.forEach((o, j) => { const u = (t * 20 + j / 5) % 1; o.position.set(0.04 * u, -R - 0.36 - 0.6 * u, 0.12); o.scale.setScalar(on(Math.sin(Math.PI * u) * ease(0.12, 0.45, Math.abs(q)))); }); }));
    spin.rotation.z = 0; flap.rotation.z = 0; drops.forEach((o, j) => put(o, rest(j))); for (const o of sig) o.scale.setScalar(NONE); k.scale.setScalar(0.03); scene.add(k);
  }
  return { scene, animations: clips };
};
