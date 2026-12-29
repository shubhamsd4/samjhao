/** Teeth three times: a mouth full of them, one molar cut open, and a child's jaw where a new tooth pushes a milk tooth out.
 * The mouth is BodyParts3D from Human-Atlas, see human-atlas.ts. The other two, the brush and all that moves are ours. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { atlas, clay, halve, part, split } from './human-atlas.ts';
import { record } from './record.ts';
import { ball, dice, group, mesh, paint, V } from './shapes.ts';
import { both, brick, curve, ease, egg, hose, less, melt, pipe, solid, type Skin } from './soft.ts';

type P = THREE.Vector3;
const front = (g: THREE.BufferGeometry, lift = 0) => { const to = new THREE.Matrix4().makeRotationY(Math.PI / 2), back = to.clone().invert(), h = halve(g.applyMatrix4(to), lift); for (const x of [h.stays, h.goes, h.face]) x?.applyMatrix4(back); return h; };
const bend = (p: number[][], n = 40) => new THREE.CatmullRomCurve3(p.map((a) => V(a[0], a[1], a[2] ?? 0)), false, 'centripetal').getSpacedPoints(n);
const NONE = 0.001, on = (x: number) => Math.max(NONE, x);

export default async () => {
  const he = await atlas('male'), scene = new THREE.Group(), random = dice(9), clips: THREE.AnimationClip[] = [], white = clay('#efe3c8', 0.22), pink = clay('#d9626a', 0.42);

  // ---------- a mouth full of teeth ----------
  {
    const k = group('jaw'), at = new THREE.Matrix4().makeTranslation(0, -1.533, -0.05), low = group('lowerjaw'), hinge = V(0, 0.018, -0.045), swing = 0.33; low.position.copy(hinge); low.rotation.x = swing; k.add(low);
    const kinds: [string, string[]][] = [['incisors', ['central secondary incisor', 'lateral secondary incisor']], ['canines', ['secondary canine']], ['premolars', ['first secondary premolar', 'second secondary premolar']], ['molars', ['first secondary molar', 'second secondary molar']]], order = kinds.flatMap(([, t]) => t);
    const rows: Record<string, { c: P; tip: number; g: THREE.BufferGeometry }[]> = { upper: [], lower: [] };
    for (const j of ['upper', 'lower'] as const) {
      const up = j === 'upper', home = up ? k : low, down = up ? V() : hinge.clone().negate();
      for (const s of ['Left', 'Right']) for (const t of order) {
        const g = (await he.shape(new RegExp(`^${s} ${j} ${t} tooth`))).applyMatrix4(at), p = g.attributes.position; g.computeBoundingBox(); const b = g.boundingBox!, tip = up ? b.min.y : b.max.y, d = up ? 1 : -1;
        // The ends of the roots stand out of the thin gum: they are drawn a little shorter.
        for (let i = 0; i < p.count; i++) { const h = (p.getY(i) - tip) * d; if (h > 0.011) p.setY(i, tip + d * (0.011 + (h - 0.011) * 0.42)); }
        g.computeVertexNormals(); rows[j].push({ c: b.getCenter(V()).setY(tip), tip, g: g.clone() }); const kind = kinds.find(([, l]) => l.includes(t))![0], name = `${kind}_${j}`, box = home.getObjectByName(name) ?? home.add(group(name)).getObjectByName(name)!;
        part(box, `${j}_${s}_${t}`.replace(/ /g, '_'), [g.translate(down.x, down.y, down.z), white]);
      }
      part(home, `gum_${j}`, [(await he.shape(up ? /^Gingiva of upper jaw/ : /^Gingiva of lower jaw/)).applyMatrix4(at).translate(down.x, down.y, down.z), pink]);
    }
    part(low, 'tongue', [(await he.shape(/^Tongue$/)).applyMatrix4(at).translate(-hinge.x, -hinge.y, -hinge.z), clay('#b8434c', 0.55)]);
    part(low, 'mouth_floor', [solid(egg([0, -0.0135, -0.004], [0.026, 0.005, 0.0255]), [-0.029, -0.021, -0.032], [0.029, -0.006, 0.024], 0.0016).translate(-hinge.x, -hinge.y, -hinge.z), pink]);
    // The brush: its head lies along x, its hairs look to -z.
    const brush = group('brush'), body = solid(melt(0.004, brick([0.002, 0, 0.0095], [0.0125, 0.0052, 0.0022], 0.002), pipe(...curve([[0.012, 0, 0.0095, 0.0024], [0.032, 0, 0.0105, 0.0022], [0.055, 0, 0.013, 0.004], [0.085, 0, 0.0125, 0.0046], [0.125, 0, 0.0105, 0.0042]], 20))), [-0.013, -0.008, 0.002], [0.133, 0.008, 0.02], 0.0011); brush.add(mesh('brush_body', body, clay('#1f7fc4', 0.3)));
    const tuft = new THREE.CylinderGeometry(0.0011, 0.0009, 0.0085, 8).rotateX(Math.PI / 2), hair = clay('#f7f7f2', 0.6), hair2 = clay('#39b6a5', 0.6); for (let i = 0; i < 9; i++) for (let l = -1; l <= 1; l++) brush.add(mesh(`tuft_${i}_${l}`, tuft, i % 8 === 0 ? hair2 : hair, V(-0.0088 + i * 0.0026, l * 0.0029, 0.0042)));
    const foam = group('foam'), bubble = clay('#ffffff', 0.15), suds = Array.from({ length: 16 }, (_, i) => ball(`suds_${i}`, 0.0014 + 0.0013 * random(), bubble, V(-0.011 + 0.026 * random(), (random() - 0.5) * 0.016, 0.0005 + random() * 0.0035), 12)); foam.add(...suds); brush.add(foam); k.add(brush);
    // The film that grows on teeth, close to the gum. It is cut from the skin of each tooth.
    const film = group('plaque'), dirt = clay('#d8a92c', 0.7), spots: { o: THREE.Object3D; j: string; s: number }[] = []; k.add(film); low.updateMatrix(); const turn = new THREE.Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z).premultiply(low.matrix);
    const path: Record<string, { p: P; n: P; t: P }[]> = {};
    for (const j of ['upper', 'lower']) {
      const up = j === 'upper', d = up ? 1 : -1, row = [...rows[j]].sort((a, b) => Math.atan2(a.c.x, a.c.z + 0.02) - Math.atan2(b.c.x, b.c.z + 0.02)), mid = new THREE.CatmullRomCurve3(row.map((r) => r.c.clone().setY(r.tip + d * 0.0055)), false, 'centripetal'), spin = (v: P, dir = false) => (up ? v : dir ? v.transformDirection(turn) : v.applyMatrix4(turn));
      path[j] = Array.from({ length: 61 }, (_, i) => { const p = mid.getPointAt(i / 60), t = mid.getTangentAt(i / 60).setY(0).normalize(), n = V(-t.z, 0, t.x); return { p: spin(p.addScaledVector(n, 0.0052)), n: spin(n, true), t: spin(t, true) }; });
      row.forEach((r, i) => {
        const cut = (h: number, f: number) => (v: P) => (v.y - r.tip) * d - h - 0.0005 * Math.sin(v.x * f + i) - 0.0003 * Math.sin(v.z * f * 1.7), g = split(split(r.g, cut(0.0054, 1500))[0], cut(0.0125, 900))[1], p = g.attributes.position, q = g.attributes.normal, x = g.index!.array, pos: number[] = [], nor: number[] = [], t = mid.getTangent(i / (row.length - 1)).setY(0).normalize(), n = V(-t.z, 0, t.x), c = V(), v = V();
        for (let a = 0; a < x.length; a += 3) { let out = 0; for (let e = 0; e < 3; e++) { out += (q.getX(x[a + e]) * n.x + q.getZ(x[a + e]) * n.z) / 3; } if (out < 0.3) continue; for (let e = 0; e < 3; e++) { v.fromBufferAttribute(p, x[a + e]); c.add(v); pos.push(v.x + q.getX(x[a + e]) * 0.00035, v.y + q.getY(x[a + e]) * 0.00035, v.z + q.getZ(x[a + e]) * 0.00035); nor.push(q.getX(x[a + e]), q.getY(x[a + e]), q.getZ(x[a + e])); } }
        if (!pos.length) return; c.multiplyScalar(3 / pos.length); const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); f.setIndex(pos.filter((_, m) => m % 3 === 0).map((_, m) => m)); if (!up) { f.applyMatrix4(turn); c.applyMatrix4(turn); } f.translate(-c.x, -c.y, -c.z);
        const o = mesh(`plaque_${j}_${i}`, f, dirt, c); film.add(o); spots.push({ o, j, s: i / (row.length - 1) });
      });
    }
    const X = V(), Y = V(), Z = V(), M = new THREE.Matrix4(), when = (j: string, s: number) => (j === 'upper' ? 0.05 + 0.38 * s : 0.5 + 0.38 * (1 - s));
    const put = (j: string, s: number, shake: number) => { const l = path[j], i = Math.min(59.999, Math.max(0, s * 60)), a = l[Math.floor(i)], b = l[Math.floor(i) + 1], f = i % 1, p = a.p.clone().lerp(b.p, f); Z.copy(a.n).lerp(b.n, f).normalize(); X.copy(a.t).lerp(b.t, f).normalize(); Y.crossVectors(Z, X); const w = Math.PI * ease(0.36, 0.64, s); M.makeBasis(X.clone().multiplyScalar(Math.cos(w)).addScaledVector(Y, -Math.sin(w)), Y.clone().multiplyScalar(Math.cos(w)).addScaledVector(X, Math.sin(w)), Z); return { p: p.addScaledVector(X, 0.0022 * Math.cos(shake)).addScaledVector(Y, 0.0024 * Math.sin(shake)), q: new THREE.Quaternion().setFromRotationMatrix(M) }; };
    const all = [brush, ...suds, ...spots.map((s) => s.o)], clip = record('Brush', 14, 420, all, (t) => {
      const u = Math.max(0, Math.min(1, (t - 0.05) / 0.38)), d = 1 - Math.max(0, Math.min(1, (t - 0.5) / 0.38)), shake = t * Math.PI * 2 * 26, a = put('upper', u, shake), b = put('lower', d, shake), f = ease(0.43, 0.5, t); brush.position.copy(a.p).lerp(b.p, f); brush.quaternion.copy(a.q).slerp(b.q, f); brush.position.z += 0.012 * Math.sin(Math.PI * f); brush.scale.setScalar(on(ease(0, 0.04, t) * (1 - ease(0.9, 0.95, t))));
      suds.forEach((o, i) => o.scale.setScalar(0.65 + 0.35 * Math.sin(t * Math.PI * 2 * (5 + (i % 4)) + i)));
      for (const s of spots) { const w = when(s.j, s.s); s.o.scale.setScalar(on(1 - ease(w - 0.012, w + 0.02, t) + ease(0.95, 1, t))); }
    }); clips.push(clip); brush.position.copy(path.upper[30].p); brush.scale.setScalar(NONE); for (const s of spots) s.o.scale.setScalar(NONE); scene.add(k);
  }

  // ---------- one molar, cut open ----------
  {
    const k = group('tooth'), root = (s: number) => pipe(...curve([[s * 0.28, 0.02, 0, 0.36], [s * 0.42, -0.5, 0, 0.27], [s * 0.47, -1.05, 0, 0.18], [s * 0.4, -1.5, 0, 0.085]], 16)), stretch = (f: Skin, z: number): Skin => (x, y, a) => f(x, y, a / z);
    const crown = less(0.16, melt(0.2, brick([0, 0.42, 0], [0.74, 0.44, 0.66], 0.3), egg([-0.42, 0.74, 0.3], [0.34, 0.32, 0.34]), egg([0.42, 0.74, 0.3], [0.34, 0.32, 0.34]), egg([-0.42, 0.74, -0.3], [0.34, 0.32, 0.34]), egg([0.42, 0.74, -0.3], [0.34, 0.32, 0.34])), pipe([-0.42, 1.12, 0, 0.09], [0, 0.98, 0, 0.12], [0.42, 1.12, 0, 0.09]), pipe([0, 1.12, -0.6, 0.09], [0, 0.98, 0, 0.12], [0, 1.12, 0.6, 0.09])), T = melt(0.22, crown, stretch(root(-1), 1.35), stretch(root(1), 1.35));
    const neck = 0.02, thick = (y: number) => 0.155 * ease(neck - 0.02, 0.42, y) + 0.012, core: Skin = (x, y, z) => T(x, y, z) + thick(y), A: [number, number, number] = [-1.0, -1.75, -0.95], B: [number, number, number] = [1.0, 1.2, 0.95], S = 0.034;
    const enamel = front(solid(both(0.01, less(0.01, T, core), (_x, y) => neck - y), A, B, S), 0.002), dentine = front(solid(both(0.02, core, (_x, y) => neck - 0.03 - y), A, B, S), 0.001), rootAll = front(solid(both(0.02, T, (_x, y) => y - neck + 0.02), A, B, S), 0);
    part(k, 'enamel', [enamel.stays, clay('#f4ecda', 0.15)], [enamel.face!, clay('#f3f0ea', 0.3)]); part(k, 'dentine', [dentine.stays, clay('#dba95a', 0.6)], [dentine.face!, clay('#dfae5e', 0.6)]); part(k, 'root', [rootAll.stays, clay('#cf9a55', 0.6)], [rootAll.face!, clay('#d29c4e', 0.6)]);
    const inside = melt(0.12, brick([0, 0.24, 0], [0.36, 0.17, 0.3], 0.13), pipe([-0.25, 0.32, 0, 0.12], [-0.3, 0.44, 0, 0.05]), pipe([0.25, 0.32, 0, 0.12], [0.3, 0.44, 0, 0.05]), ...[-1, 1].map((s) => pipe(...curve([[s * 0.28, 0.16, 0, 0.12], [s * 0.42, -0.5, 0, 0.075], [s * 0.47, -1.05, 0, 0.055], [s * 0.4, -1.52, 0, 0.03]], 16)))), pulp = front(solid(inside, [-0.7, -1.62, -0.4], [0.7, 0.6, 0.4], 0.024), 0.006).face!; part(k, 'pulp', [pulp, clay('#d8465a', 0.5)]);
    // Nerve and blood vessels come in through the ends of the roots.
    const line = (name: string, off: number, r: number, color: string) => { const g = group(name), m = clay(color, 0.4); [-1, 1].forEach((s) => g.add(mesh(`${name}_${s + 1}`, hose(bend([[s * 0.1 + off, -2.3, 0.02], [s * 0.28 + off, -1.9, 0.02], [s * 0.4 + off * 0.5, -1.52, 0.02], [s * 0.47 + off, -1.05, 0.02], [s * 0.42 + off, -0.5, 0.02], [s * 0.27 + off, 0.02, 0.02], [s * 0.17 + off * 1.6, 0.24, 0.02], [s * 0.24 + off * 1.8, 0.37, 0.02]]), (t) => r * (1 - 0.35 * t), m, undefined, 60, 8), m))); g.add(mesh(`${name}_main`, hose(bend([[-1.35, -2.42 - off, 0.02], [-0.5, -2.36 - off, 0.02], [0.5, -2.36 - off, 0.02], [1.35, -2.42 - off, 0.02]]), () => r * 1.25, m, undefined, 40, 10), m)); k.add(g); };
    line('nerve', 0, 0.026, '#ffd21f'); line('vessel_red', 0.042, 0.017, '#d9302a'); line('vessel_blue', -0.042, 0.017, '#4a5fc4');
    // Bone and gum hold it. A thin soft skin lies between bone and root.
    const bone = front(solid(less(0.04, brick([0, -1.62, 0], [1.42, 1.05, 0.95], 0.14), (x, y, z) => T(x, y, z) - 0.06), [-1.5, -2.8, -1.05], [1.5, -0.45, 1.05], 0.045), 0), gumSkin: Skin = (x, y, z) => { const top = 0.12 - 0.3 * ease(0.75, 1.4, Math.hypot(x, z * 1.1)); return y - top; };
    part(k, 'jawbone', [bone.stays, clay('#c79a60', 0.75)], [bone.face!, clay('#d3a86c', 0.8)]); const gum = front(solid(less(0.05, both(0.14, brick([0, -0.2, 0], [1.45, 0.46, 0.98], 0.12), gumSkin), (x, y, z) => T(x, y, z) - 0.008), [-1.55, -0.75, -1.05], [1.55, 0.3, 1.05], 0.04), 0.001); part(k, 'gum_tooth', [gum.stays, pink], [gum.face!, clay('#e07a80', 0.5)]);
    const lig = front(solid(both(0.01, less(0.01, (x, y, z) => T(x, y, z) - 0.075, T), (_x, y) => y + 0.35), [-1, -1.8, -0.95], [1, -0.2, 0.95], 0.034), -0.004); part(k, 'gum_skin', [lig.face!, clay('#c9606a', 0.6)]);
    // The hole. It starts in the groove, is narrow in the enamel and wide in the softer dentine.
    const hole = group('cavity'), rim = clay('#6b3d17', 0.8), dark = clay('#1d110a', 0.9), F = V(0.06, 0.86, 0), bit = (name: string, c: [number, number, number], r: [number, number, number], z: number) => { const o = group(name, mesh(`${name}_rim`, solid(egg([0, 0, 0], [r[0], r[1], 0.028 + z]), [-r[0] - 0.05, -r[1] - 0.05, -0.12], [r[0] + 0.05, r[1] + 0.05, 0.12], 0.02), rim), mesh(`${name}_dark`, solid(egg([0, 0, 0.012], [r[0] * 0.74, r[1] * 0.78, 0.034 + z]), [-r[0], -r[1], -0.12], [r[0], r[1], 0.12], 0.02), dark)); o.position.set(...c); hole.add(o); return o; };
    const h1 = bit('hole_a', [F.x, F.y - 0.05, 0], [0.085, 0.15, 0], 0.02), h2 = bit('hole_b', [F.x + 0.02, F.y - 0.24, 0], [0.25, 0.14, 0], 0.012), h3 = bit('hole_c', [F.x + 0.04, F.y - 0.4, 0], [0.13, 0.15, 0], 0.008); k.add(hole);
    const sore = mesh('sore', pulp.clone().translate(0, 0, 0.004), clay('#ff1f1f', 0.4)), hurt = group('pain', sore); k.add(hurt); const sparks = Array.from({ length: 6 }, (_, i) => ball(`spark_${i}`, 0.05, paint('#fff27a', 0.2), V(0, 0, 0.05), 12)); hurt.add(...sparks); const ways = [-1, 1].map((s) => new THREE.CatmullRomCurve3(bend([[s * 0.17, 0.24], [s * 0.27, 0.02], [s * 0.42, -0.5], [s * 0.47, -1.05], [s * 0.4, -1.52], [s * 0.1, -2.3], [1.35, -2.42]])));
    // Germs, sugar, and the acid they make of it.
    const germs = group('germs'), rod = new THREE.CapsuleGeometry(0.034, 0.055, 6, 12), green = clay('#3f9a34', 0.4), germ = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = 0.05 + 0.02 * i, x = F.x + Math.cos(a) * r, z = 0.1 + Math.abs(Math.sin(a)) * r * 0.5 - (i % 3) * 0.1; let y = 1.2; while (y > 0.6 && T(x, y, z) > 0.03) y -= 0.01; const o = mesh(`germ_${i}`, rod, green, V(x, y, z)); o.rotation.set(random() * 3, random() * 3, random() * 3); return o; }); germs.add(...germ); k.add(germs);
    const sugar = group('sugar'), cube = clay('#ffffff', 0.2), lump = new RoundedBoxGeometry(0.124, 0.124, 0.124, 2, 0.022), sweet = Array.from({ length: 7 }, (_, i) => mesh(`sugar_${i}`, lump, cube)); sugar.add(...sweet); k.add(sugar); const acid = group('acid'), sour = clay('#b6d400', 0.2), drop = Array.from({ length: 6 }, (_, i) => ball(`acid_${i}`, 0.048, sour, V(), 12)); acid.add(...drop); k.add(acid);
    const all = [h1, h2, h3, sore, ...sparks, ...germ, ...sweet, ...drop], still = (t: number) => 1 - ease(0.93, 0.995, t), back = (t: number) => 1 - ease(0.94, 0.99, t);
    clips.push(record('Cavity', 16, 240, all, (t) => {
      const a = ease(0.16, 0.36, t), b = ease(0.36, 0.58, t), c = ease(0.58, 0.72, t), s = still(t); h1.scale.set(on((0.25 + 0.75 * a) * a * s), on(a * s), on(a * s)); h1.position.y = F.y + 0.09 - 0.14 * a; h2.scale.set(on(b * s), on(b * s), on(ease(0.36, 0.42, t) * s)); h2.position.y = F.y - 0.12 - 0.12 * b; h3.scale.set(on(c * s), on(c * s), on(ease(0.58, 0.62, t) * s)); h3.position.y = F.y - 0.32 - 0.08 * c;
      const ache = ease(0.7, 0.78, t) * back(t); sore.scale.set(1, 1, 1).multiplyScalar(ache > 0.02 ? 1 : NONE).setZ(on(ache)); sparks.forEach((o, i) => { const u = (t * 14 + i / 3) % 1; o.position.copy(ways[i % 2].getPointAt(u)).setZ(0.05); o.scale.setScalar(on(ache * Math.sin(Math.PI * u))); });
      germ.forEach((o, i) => o.scale.setScalar(on(ease(0.02 + i * 0.022, 0.06 + i * 0.022, t) * back(t) * (0.9 + 0.1 * Math.sin(t * 60 + i)))));
      sweet.forEach((o, i) => { const u = (t * 5 + i / 7) % 1, live = ease(0.01, 0.03, t) * (1 - ease(0.8, 0.86, t)), f = ease(0, 0.55, u), x = F.x + (i - 3) * 0.075; o.position.set(x, 1.05 + 0.65 * (1 - f * f) + Math.abs(i - 3) * 0.02, 0.12); o.rotation.set(u * 2 + i, i, u); o.scale.setScalar(on(live * ease(0, 0.12, u) * (1 - ease(0.6, 0.95, u)))); });
      drop.forEach((o, i) => { const u = (t * 7 + i / 6) % 1, live = ease(0.1, 0.14, t) * (1 - ease(0.84, 0.9, t)), low = 0.02 + 0.1 * a + 0.25 * b; o.position.set(F.x + (i - 2.5) * 0.06 * (1 - 0.6 * u), F.y + 0.17 - (low + 0.08) * u, 0.17); o.scale.setScalar(on(live * Math.sin(Math.PI * u))); });
    })); for (const o of all) o.scale.setScalar(NONE); k.scale.setScalar(0.03); scene.add(k);
  }

  // ---------- a new tooth pushes a milk tooth out ----------
  {
    const k = group('milk'), xs = [-1.24, -0.62, 0, 0.62, 1.24], milk = clay('#fbf8f0', 0.18), grown = clay('#ecd9ae', 0.24), milkRoot = clay('#e8cf9f', 0.5), grownRoot = clay('#d3a65f', 0.55);
    const chisel = (w: number, h: number, bumps: number): Skin => { const base = brick([0, h * 0.5, 0], [w / 2, h / 2, w * 0.36], w * 0.17), edge = melt(0.04, ...(bumps ? [-0.3, 0, 0.3].map((x) => egg([x * w, h - 0.03, 0], [w * 0.17, 0.09, w * 0.13])) : [egg([0, h - 0.04, 0], [w * 0.42, 0.08, w * 0.15])])); return melt(0.05, (x, y, z) => { const wide = 0.78 + 0.22 * ease(0, h * 0.6, y), thin = 1 - 0.62 * ease(h * 0.15, h, y); return base(x / wide, y, z / thin) * 0.5; }, edge, egg([0, 0.05, 0], [w * 0.38, 0.12, w * 0.34])); };
    const net = (f: Skin, w: number, a: number, b: number) => solid(f, [-w, a, -w], [w, b, w], 0.022), mCrown = net(chisel(0.44, 0.5, 0), 0.32, -0.12, 0.6), gCrown = net(chisel(0.58, 0.78, 3), 0.42, -0.12, 0.92), mRoot = net(pipe(...curve([[0, 0.05, 0, 0.15], [0, -0.35, 0, 0.115], [0.01, -0.68, -0.01, 0.045]], 10)), 0.25, -0.8, 0.25), gRoot = net(pipe(...curve([[0, 0.05, 0, 0.2], [0, -0.6, 0, 0.15], [0.02, -1.22, -0.01, 0.05]], 12)), 0.3, -1.34, 0.32);
    const L = -1.5, sock: Skin = melt(0.12, egg([0, L + 0.38, 0], [0.285, 0.62, 0.3]), pipe([0, L + 0.7, 0, 0.15], [0, 0, 0, 0.2])), bone = front(solid(less(0.03, brick([0, -1.35, 0], [1.68, 1.08, 0.5], 0.12), ...xs.map((c): Skin => (x, y, z) => sock(x - c, y, z))), [-1.75, -2.5, -0.58], [1.75, -0.2, 0.58], 0.045), 0); part(k, 'jawbone_milk', [bone.stays, clay('#c79a60', 0.75)], [bone.face!, clay('#d3a86c', 0.8)]);
    const wave: Skin = (x, y) => y - 0.02 - 0.05 * Math.cos((x / 0.62) * Math.PI * 2 + Math.PI), flesh: Skin = less(0.03, both(0.1, brick([0, -0.24, 0], [1.72, 0.32, 0.54], 0.1), wave), ...xs.map((c) => pipe([c, -0.8, 0, 0.17], [c, 0.4, 0, 0.19]))), gum = front(solid(flesh, [-1.8, -0.62, -0.62], [1.8, 0.14, 0.62], 0.04)); part(k, 'gum_milk', [gum.stays, pink], [solid(both(0.004, flesh, (_x, _y, z) => Math.abs(z) - 0.016), [-1.8, -0.62, -0.05], [1.8, 0.14, 0.05], 0.02), clay('#e07a80', 0.5)]);
    const soft = clay('#c9606a', 0.65), sac = front(solid(both(0.004, (x, y, z) => sock(x, y, z) - 0.03, (x, y, z) => -sock(x, y, z) - 0.05), [-0.4, -2.05, -0.4], [0.4, -0.22, 0.4], 0.026)).stays; const bed = group('gum_bed'); xs.forEach((x, i) => { const o = mesh(`bed_${i}`, sac, soft); o.position.x = x; bed.add(o); }); k.add(bed);
    const M = group('milktooth'), G = group('newtooth'); k.add(M, G); const all: THREE.Object3D[] = [], one = xs.map((x, i) => { const m = group(`milk_${i}`, mesh(`milk_crown_${i}`, mCrown, milk)), mr = mesh(`milk_root_${i}`, mRoot, milkRoot), g = group(`new_${i}`, mesh(`new_crown_${i}`, gCrown, grown)), gr = mesh(`new_root_${i}`, gRoot, grownRoot); m.add(mr); g.add(gr); m.position.x = x; g.position.set(x, L, 0); gr.scale.y = 0.16; M.add(m); G.add(g); return { m, mr, g, gr }; }), it = one[2]; all.push(it.m, it.mr, it.g, it.gr);
    clips.push(record('Milk', 14, 280, all, (t) => {
      const back = ease(0.92, 1, t), up = ease(0.05, 0.5, t) * 0.5 + ease(0.52, 0.8, t) * 0.5, u = up * (1 - back), gone = ease(0.05, 0.42, t), wob = ease(0.28, 0.42, t) * (1 - ease(0.5, 0.54, t)) * Math.sin(t * Math.PI * 2 * 22), f = Math.max(0, Math.min(1, (t - 0.5) / 0.13));
      it.g.position.y = L + (0 - L) * u; it.gr.scale.y = 0.16 + 0.84 * u; const put = t > 0.8; it.mr.scale.set(1, on(put ? 1 : 1 - 0.93 * gone), 1); it.m.rotation.set(put ? 0 : 0.25 * f + 0.1 * wob, 0, put ? 0 : 0.24 * wob - 1.9 * f); it.m.position.set(put ? 0 : 0.35 * f, put ? 0 : 0.1 * ease(0.2, 0.5, t) + 1.9 * f - 2.4 * f * f, put ? 0 : 1.1 * f); it.m.scale.setScalar(put ? on(ease(0.95, 1, t)) : on(1 - ease(0.6, 0.63, t)));
    })); k.scale.setScalar(0.03); scene.add(k);
  }

  return { scene, animations: clips };
};
