/** The kidney three times: one that opens, both in their place with the bladder, and one of its million filters much enlarged.
 * The pair is the female body of Human-Atlas (Human Reference Atlas), see human-atlas.ts. The opened kidney and the filter are ours. */
import * as THREE from 'three';
import { atlas, clay, halve, part, split } from './human-atlas.ts';
import { record } from './record.ts';
import { ball, dice, group, hold, mesh, paint, V } from './shapes.ts';
import { both, brick, curve, ease, egg, hose, less, melt, mix, orb, pipe, solid, type Skin } from './soft.ts';

type P = THREE.Vector3;
const glass = (color: string, opacity: number, roughness = 0.25) => Object.assign(clay(color, roughness), { transparent: true, opacity, depthWrite: false });
const front = (g: THREE.BufferGeometry, lift = 0) => { const to = new THREE.Matrix4().makeRotationY(Math.PI / 2), back = to.clone().invert(), h = halve(g.applyMatrix4(to), lift); for (const x of [h.stays, h.goes, h.face]) x?.applyMatrix4(back); return h; };
const fat = (g: THREE.BufferGeometry, by: number) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * by, p.getY(i) + n.getY(i) * by, p.getZ(i) + n.getZ(i) * by); return g; };
/** A way made of points, walked at an even pace. */
const walk = (p: P[]) => { const far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + p[i].distanceTo(p[i - 1])); const all = far.at(-1)!; return (t: number) => { const d = Math.max(0, Math.min(1, t)) * all; let i = 1; while (i < p.length - 1 && far[i] < d) i++; return p[i - 1].clone().lerp(p[i], (d - far[i - 1]) / (far[i] - far[i - 1] || 1)); }; };
const bend = (p: number[][], n = 60) => new THREE.CatmullRomCurve3(p.map((a) => V(a[0], a[1], a[2] ?? 0)), false, 'centripetal').getSpacedPoints(n);
const fade = (u: number) => Math.max(0.001, ease(0, 0.04, u) * (1 - ease(0.95, 0.995, u)));

const RED = '#d9302a', BLUE = '#4a5fc4', PALE = '#ffc400', DARK = '#8f3d06';
/** Balls that follow each other along some ways. */
interface Stream { name: string; list: THREE.Mesh[]; ways: ((t: number) => P)[]; laps: number; on: boolean }

export default async () => {
  const her = await atlas('female'), scene = new THREE.Group(), random = dice(5), pale: Stream[] = [], dark: Stream[] = [], blood: Stream[] = [];
  const stream = (to: Stream[], home: THREE.Object3D, name: string, ways: ((t: number) => P)[], each: number, r: number, m: THREE.Material, laps = 1) => { const g = group(name), n = ways.length * each, list = Array.from({ length: n }, (_, i) => ball(`${name}_${i}`, r, m, V(), 12)); g.add(...list); home.add(g); to.push({ name, list, ways, laps, on: true }); };
  const run = (s: Stream, t: number, on = true) => s.list.forEach((o, i) => { const u = (((i * 0.6180339) % 1) * 0.35 / Math.max(1, s.list.length / s.ways.length) + Math.floor(i / s.ways.length) / (s.list.length / s.ways.length) + t * s.laps) % 1; o.position.copy(s.ways[i % s.ways.length](u)); o.scale.setScalar(on ? fade(u) : 0.001); });
  const yellow = paint(PALE, 0.25), brown = paint(DARK, 0.3), red = paint('#ff4a3d', 0.35), blue = paint('#7d95ff', 0.35);

  // ---------- one kidney that opens ----------
  {
    const k = group('one'), bean: Skin = (() => { const b = pipe(...curve([[-0.42, 0.92, 0, 0.72], [0.12, 0.5, 0, 0.83], [0.26, 0, 0, 0.84], [0.12, -0.5, 0, 0.83], [-0.42, -0.92, 0, 0.72]], 20)); return (x, y, z) => b(x, y, z / 0.8); })();
    const C = V(-0.42, 0, 0), sinus = melt(0.2, egg([-0.5, 0, 0], [0.5, 0.72, 0.42]), pipe([-0.5, 0, 0, 0.36], [-1.3, 0, 0, 0.42])), body = less(0.12, bean, sinus);
    const cut = front(solid(body, [-1.4, -1.85, -0.85], [1.25, 1.85, 0.85], 0.045)), skin = clay('#8f2f2a', 0.38);
    part(k, 'shell', [cut.stays, skin]); part(k, 'shell_front', [cut.goes, skin]); part(k, 'cortex', [cut.face!, clay('#d9826a', 0.6)]);
    // Eight pyramids in a fan. Their tips point into the hollow, where a little cup waits for each.
    const n = 8, fan = Array.from({ length: n }, (_, i) => (-101 + (202 * i) / (n - 1)) * (Math.PI / 180)), dir = (a: number) => V(Math.cos(a), Math.sin(a), 0), depth = (a: number, d: number) => { const u = dir(a); let r = 0.55; while (r < 2 && bean(C.x + u.x * r, C.y + u.y * r, 0) < -d) r += 0.01; return r; };
    const tips: P[] = [], meat = clay('#a63a34', 0.6), line = clay('#c96a58', 0.6), med = group('medulla');
    fan.forEach((a, i) => {
      const u = dir(a), R = depth(a, 0.27), r0 = i === 0 || i === n - 1 ? 0.6 : 0.62, w = Math.min(0.29, R * 0.21), tip = C.clone().addScaledVector(u, r0), base = C.clone().addScaledVector(u, R - w * 0.6); tips.push(tip);
      const cone = both(0.08, pipe([tip.x, tip.y, 0, 0.055], [base.x, base.y, 0, w]), (x, y) => (x - C.x) * u.x + (y - C.y) * u.y - R), h = front(solid(cone, [Math.min(tip.x, base.x) - w - 0.1, Math.min(tip.y, base.y) - w - 0.1, -w - 0.1], [Math.max(tip.x, base.x) + w + 0.1, Math.max(tip.y, base.y) + w + 0.1, w + 0.1], 0.035), 0.004);
      part(med, `pyramid_${i}`, [h.stays, meat], [h.face!, meat]);
      // Fine lines from base to tip: the bundles of tubes.
      const pos: number[] = [], idx: number[] = [], side = V(-u.y, u.x, 0), far = tip.distanceTo(base); for (let q = -2; q <= 2; q++) { const s = tip.clone().addScaledVector(u, far * 0.12).addScaledVector(side, q * 0.014), e = tip.clone().addScaledVector(u, far * (1.12 - Math.abs(q) * 0.05)).addScaledVector(side, q * w * 0.36), b = pos.length / 3; for (const [p, o] of [[s, 0.005], [e, 0.013]] as const) for (const g of [-1, 1]) pos.push(p.x + side.x * o * g, p.y + side.y * o * g, 0.008); idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, j) => (j % 3 === 2 ? 1 : 0)), 3)); part(med, `lines_${i}`, [g.setIndex(idx), line]);
    }); k.add(med);
    // The funnel with its cups, hollow, and the tube that leads away.
    const heart = V(-0.62, -0.02, 0), big = [V(-0.42, 0.36, 0), V(-0.24, 0, 0), V(-0.42, -0.36, 0)], of = (i: number) => (i < 3 ? 2 : i < 5 ? 1 : 0), arms = tips.map((t, i) => { const m = big[of(i)], e = t.clone().lerp(C, 0.02); return { m, e }; });
    const tree = (by: number) => melt(0.07, orb(heart.x, heart.y, 0, 0.17 - by), ...big.map((b) => pipe([heart.x, heart.y, 0, 0.13 - by], [b.x, b.y, 0, 0.095 - by])), ...arms.map(({ m, e }) => pipe([m.x, m.y, 0, 0.085 - by], [m.x + (e.x - m.x) * 0.5, m.y + (e.y - m.y) * 0.5, 0, 0.06 - by], [e.x, e.y, 0, 0.115 - by])), pipe(...curve([[heart.x, heart.y, 0, 0.17 - by], [-0.98, -0.12, 0, 0.13 - by], [-1.14, -0.5, 0, 0.085 - by], [-1.12, -1.2, 0, 0.075 - by], [-1.02, -2.05, 0, 0.075 - by]], 20)));
    const hollow = less(0.012, tree(0), melt(0.02, tree(0.034), ...tips.map((t) => { const u = t.clone().sub(C).normalize(); return pipe([t.x, t.y, 0, 0.075], [t.x + u.x * 0.2, t.y + u.y * 0.2, 0, 0.09]); }), pipe([-1.02, -1.98, 0, 0.041], [-1.0, -2.3, 0, 0.041]))), fine = 0.019;
    const pel = front(solid(hollow, [-1.35, -2.2, -0.25], [0.35, 0.95, 0.25], fine), 0.012), wall = clay('#d08a1e', 0.45), rim = clay('#edb550', 0.5), up = (g: THREE.BufferGeometry, above: boolean) => { const p = g.attributes.position, i = g.index!.array, keep: number[] = []; for (let q = 0; q < i.length; q += 3) if ((p.getY(i[q]) > -0.42) === above) keep.push(i[q], i[q + 1], i[q + 2]); return g.clone().setIndex(keep); };
    for (const [name, above] of [['pelvis', true], ['ureter', false]] as const) { part(k, name, [up(pel.stays, above), wall], [up(pel.face!, above), rim]); part(k, `${name}_front`, [up(pel.goes, above), wall]); }
    // Artery and vein go in between the pyramids and part again below the outer layer.
    const between = fan.slice(1).map((a, i) => (a + fan[i]) / 2).filter((_, i) => i !== 3 && i !== 1 && i !== 5), limb = (off: number, from: number[][], z: number) => between.map((a) => { const b = a + off, u = dir(b), R = depth(b, 0.24), v = dir(b + 0.09 + off); const h = Math.sign(b); return bend([...from, [C.x - 0.06, h * 0.3 + from[3][1] * 0.4, z], [C.x + u.x * 0.52, C.y + u.y * 0.52 + h * 0.03, z * 0.7], [C.x + u.x * 0.8, C.y + u.y * 0.8, 0.035], [C.x + u.x * R, C.y + u.y * R, 0.03], [C.x + v.x * (R + 0.06), C.y + v.y * (R + 0.06), 0.03]], 50); });
    const inA = [[-2.05, 0.62, 0.2], [-1.5, 0.52, 0.2], [-1.05, 0.34, 0.2], [-0.72, 0.16, 0.22]], inV = [[-2.05, 0.18, 0.3], [-1.5, 0.12, 0.3], [-1.05, 0.06, 0.28], [-0.74, -0.02, 0.26]], A = limb(0.05, inA, 0.2), B = limb(-0.05, inV, 0.24);
    const vessel = (name: string, trunk: number[][], limbs: P[][], r: number, m: THREE.Material) => { const g = group(name); g.add(mesh(`${name}_trunk`, hose(bend(trunk, 20), (t) => r * (1 - 0.22 * t), m as THREE.MeshStandardMaterial, undefined, 24, 16), m)); limbs.forEach((l, i) => g.add(mesh(`${name}_${i}`, hose(l.slice(14), (t) => 0.062 - 0.042 * t, m as THREE.MeshStandardMaterial, undefined, 26, 8), m))); k.add(g); };
    vessel('one_artery', inA, A, 0.105, clay(RED, 0.4)); vessel('one_vein', inV, B, 0.125, clay(BLUE, 0.4));
    stream(blood, k.getObjectByName('one_artery')!, 'one_in', A.map((l) => walk(l.map((p, i) => p.clone().add(V(0, 0, i < 14 ? 0.09 : 0.05 - 0.02 * (i / 50)))))), 5, 0.042, red); stream(blood, k.getObjectByName('one_vein')!, 'one_out', B.map((l) => walk([...l].reverse().map((p, i) => p.clone().add(V(0, 0, i > 36 ? 0.11 : 0.03 + 0.02 * (i / 50)))))), 5, 0.042, blue);
    const down = arms.map(({ m, e }, i) => walk([tips[i].clone().addScaledVector(dir(fan[i]), 0.35).setZ(0.02), tips[i].clone().setZ(0.01), e, m, heart, ...bend([[-0.98, -0.12], [-1.14, -0.5], [-1.12, -1.2], [-1.02, -2.05], [-1.01, -2.3]], 24)].map((p) => p.clone().setZ(0.015)))), u = group('one_urine'); k.add(u); stream(pale, u, 'one_pale', down, 4, 0.036, yellow); stream(dark, u, 'one_dark', down, 1, 0.034, brown);
    k.scale.setScalar(0.082); k.position.set(0.03, 0.02, 0); scene.add(k);
  }

  // ---------- both, in their place ----------
  const level: { o: THREE.Object3D; dark: boolean }[] = [];
  {
    const k = group('pair'), at = new THREE.Matrix4().makeTranslation(0, -0.955, 0.08), get = async (r: RegExp, most?: number) => (await her.shape(r, most)).applyMatrix4(at), pts = (g: THREE.BufferGeometry) => { const a = g.attributes.position; return Array.from({ length: a.count }, (_, i) => V().fromBufferAttribute(a, i)); };
    // The middle line of a tube: the middle of each slice of it.
    const line = (g: THREE.BufferGeometry, c: 'x' | 'y', n: number) => { const p = pts(g), lo = Math.min(...p.map((q) => q[c])), hi = Math.max(...p.map((q) => q[c])), out: P[] = []; for (let i = 0; i < n; i++) { const s = p.filter((q) => q[c] >= lo + ((hi - lo) * i) / n - 1e-6 && q[c] <= lo + ((hi - lo) * (i + 1)) / n + 1e-6); if (s.length > 2) { const b = new THREE.Box3().setFromPoints(s); out.push(b.getCenter(V())); } } return out; };
    const skin = clay('#9c352e', 0.38), wall = clay('#c98218', 0.45), r = clay(RED, 0.4), b = clay(BLUE, 0.4), mid: Record<string, P> = {}, art = group('pair_artery'), vein = group('pair_vein'), ur = group('pair_ureter'), urine = group('pair_urine'); k.add(art, vein, ur, urine);
    const aorta = await get(/^Descending aorta b$/), cava = await get(/^Inferior vena cava/), high = 0.175, low = -0.055, clip = (g: THREE.BufferGeometry) => split(split(g, (p) => p.y - high)[1], (p) => p.y - low)[0];
    const lineOf = (g: THREE.BufferGeometry) => line(g, 'y', 26).filter((p) => p.y < high && p.y > low), mA = lineOf(aorta), mV = lineOf(cava); part(art, 'aorta', [clip(aorta), r]); part(vein, 'cava', [clip(cava), b]);
    const waysA: P[][] = [], waysV: P[][] = [], waysU: P[][] = [];
    for (const [S, s] of [['Left', 'left'], ['Right', 'right']] as const) {
      const cap = await get(new RegExp(`^Kidney capsule \\(${s}\\)`)), c = new THREE.Box3().setFromPoints(pts(cap)).getCenter(V()); mid[s] = c; part(k, `${s}kidney`, [cap, skin]);
      const a = await get(new RegExp(`^${S} renal artery$`)), v = await get(new RegExp(`^${S} renal vein$`)), u = await get(new RegExp(`^${S} ureter$`)), order = (l: P[]) => (l[0].distanceTo(c) < l.at(-1)!.distanceTo(c) ? l.reverse() : l), la = order(line(a, 'x', 9)), lv = order(line(v, 'x', 9)), lu = line(u, 'y', 26).reverse(); part(art, `renalartery_${s}`, [fat(a, 0.0006), r]); part(vein, `renalvein_${s}`, [v, b]); part(ur, `ureter_${s}`, [fat(u, 0.0014), wall]); const join = (l: P[], w: number, m: THREE.MeshStandardMaterial) => hose([l.at(-2)!, l.at(-1)!, l.at(-1)!.clone().lerp(c, 0.6)], (t) => w * (1 - 0.35 * t), m, undefined, 12, 12); part(vein, `veinroot_${s}`, [join(lv, 0.0062, b), b]); part(art, `arteryroot_${s}`, [join(la, 0.0036, r), r]);
      const near = (m: P[], q: P) => m.reduce((x, p, i) => (p.distanceTo(q) < m[x].distanceTo(q) ? i : x), 0), ia = near(mA, la[0]), iv = near(mV, lv[0]);
      waysA.push([...[...mA].reverse().filter((p) => p.y > mA[ia].y), ...la, c]); waysV.push([c, ...[...lv].reverse(), ...mV.filter((p) => p.y > mV[iv].y)]); waysU.push([c.clone().lerp(lu[0], 0.6), ...lu]);
    }
    // Her bladder is empty and flat. This one is ours, in the same place, half full.
    const flat = new THREE.Box3().setFromPoints(pts(await get(/^(Fundus of urinary bladder dome|Fundus of urinary bladder base)$/, 5000))), c = flat.getCenter(V()).add(V(0, 0.004, 0)), size: [number, number, number] = [0.036, 0.029, 0.03], sac = melt(0.012, egg([0, 0, 0], size), pipe([0, -0.02, 0, 0.011], [0, -0.04, 0, 0.0065]));
    part(k, 'bladder', [solid(sac, [-0.04, -0.05, -0.035], [0.04, 0.033, 0.035], 0.0026), glass('#d2705c', 0.45)]).position.copy(c);
    // The urine in it, light and dark. It rises from the bottom.
    for (const [name, m, isDark] of [['fill_pale', paint(PALE, 0.25), false], ['fill_dark', paint(DARK, 0.3), true]] as const) { const y = 0.026, g = solid(both(0.002, egg([0, y, 0], [size[0] * 0.9, y, size[2] * 0.9]), (_x, h) => h - y * 1.45), [-0.036, -0.003, -0.03], [0.036, 0.056, 0.03], 0.0024), o = group(name, mesh(`${name}_shape`, g, m)); o.position.set(c.x, c.y - y, c.z); urine.add(o); level.push({ o, dark: isDark }); }
    waysU.forEach((w) => w.push(V(c.x + Math.sign(w.at(-1)!.x - c.x) * 0.012, c.y + 0.004, c.z + 0.02)));
    // In front of the tubes, so that they can be seen.
    const fore = (l: P[], d: number) => walk(l.map((p) => p.clone().add(V(0, 0, d)))); stream(blood, art, 'pair_in', waysA.map((w) => fore(w, 0.0085)), 11, 0.0036, red); stream(blood, vein, 'pair_out', waysV.map((w) => fore(w, 0.0105)), 11, 0.0036, blue); stream(pale, urine, 'pair_pale', waysU.map((w) => fore(w, 0.0038)), 9, 0.0034, yellow); stream(dark, urine, 'pair_dark', waysU.map((w) => fore(w, 0.0038)), 3, 0.0032, brown); scene.add(k);
  }

  // ---------- one filter: a nephron ----------
  const grains: { o: THREE.Object3D; wet: (t: number) => P; dry: (t: number) => P; late: number }[] = [], drops: { o: THREE.Object3D; dark: boolean }[] = [];
  {
    const k = group('nephron'), B = V(-1.45, 1.5, 0), wall = 0.05;
    const plate = (name: string, y: number, h: number, color: string) => part(k, name, [solid(brick([0, y, -0.95], [2.35, h, 0.16], 0.12), [-2.5, y - h - 0.1, -1.2], [2.5, y + h + 0.1, -0.7], 0.06), clay(color, 0.75)]); plate('nephron_cortex', 1.47, 1.1, '#dd9a7c'); plate('nephron_medulla', -0.72, 1.05, '#ab5546');
    // The cup, cut open, and the knot of fine vessels in it.
    const T = bend([[-0.98, 1.5], [-0.72, 1.5], [-0.5, 1.82, 0.05], [-0.22, 1.55, 0.2], [-0.42, 1.18, 0.1], [-0.1, 0.98, -0.1], [0.16, 1.3, 0.05], [0.12, 1.75, 0.15], [0.42, 1.9, 0], [0.5, 1.45, -0.05], [0.26, 0.95, 0], [0.16, 0.4, 0], [0.12, -0.3, 0], [0.12, -0.75, 0], [0.2, -1.1, 0], [0.4, -1.23, 0], [0.6, -1.1, 0], [0.68, -0.75, 0], [0.68, -0.3, 0], [0.7, 0.4, 0], [0.76, 0.95, 0.1], [0.98, 1.2, 0.15], [0.86, 1.6, 0], [1.14, 1.88, 0], [1.34, 1.55, 0.05], [1.3, 1.2, 0.05], [1.56, 1.02, 0], [1.75, 0.95, 0]], 260), D = bend([[1.75, 2.2], [1.75, 1], [1.75, -0.5], [1.75, -1.85]], 40);
    const cup = front(solid(less(0.02, melt(0.12, orb(B.x, B.y, 0, 0.58), pipe([-0.95, 1.5, 0, 0.17], [-0.74, 1.5, 0, 0.15])), melt(0.08, orb(B.x, B.y, 0, 0.58 - wall), pipe([-0.95, 1.5, 0, 0.17 - wall], [-0.5, 1.5, 0, 0.15 - wall])), pipe([-1.8, 1.72, 0, 0.13], [-2.3, 1.9, 0, 0.13]), pipe([-1.85, 1.28, 0, 0.11], [-2.3, 1.1, 0, 0.11])), [-2.2, 0.8, -0.7], [-0.75, 2.2, 0.7], 0.025), 0.002); part(k, 'cup', [cup.stays, clay('#e8c27a', 0.5)], [cup.face!, clay('#c08a34', 0.5)]);
    const knot = Array.from({ length: 41 }, (_, i) => { const t = i / 40, a = t * Math.PI * 2 * 4.5 + 2.6, r = 0.3 + 0.07 * Math.sin(t * 40); return [B.x + Math.cos(a) * r * Math.cos((t - 0.5) * 2.4), B.y + 0.27 * Math.cos(t * Math.PI) + 0.05 * Math.sin(a * 2), Math.sin(a) * r * 0.95 + 0.02]; });
    const inn = bend([[-2.6, 2.0, 0], [-2.3, 1.92, 0], [-1.95, 1.8, 0], ...knot, [-1.95, 1.22, 0], [-2.2, 1.0, 0.05]], 220), rest = bend([[-2.2, 1.0, 0.05], [-2.1, 0.62, 0.1], [-1.5, 0.5, 0.1], [-0.85, 0.75, 0.05], [-0.72, 1.2, -0.12], [-0.45, 1.52, -0.22], [-0.1, 1.7, -0.25], [0.1, 1.05, -0.3], [-0.1, 0.62, -0.1], [-0.2, 0, 0.02], [-0.2, -0.75, 0.02], [-0.04, -1.38, 0.02], [0.4, -1.6, 0.02], [0.84, -1.38, 0.02], [1.02, -0.75, 0.02], [1.02, 0, 0.02], [0.98, 0.65, -0.1], [1.18, 1.3, -0.26], [1.02, 1.85, -0.28], [0.7, 2.28, -0.2], [0, 2.38, -0.1], [-1.4, 2.42, 0], [-2.6, 2.42, 0]], 330);
    const shade = (t: number) => mix(RED, BLUE, ease(0.35, 0.75, t)), g1 = glass('#ffffff', 0.55), g2 = glass('#ffffff', 0.5);
    const thick = (t: number) => (t < 0.12 ? 0.12 : t > 0.93 ? 0.1 : 0.085); k.add(group('glomerulus', mesh('knot', hose(inn, thick, g1, () => RED, 260, 10), g1))); k.add(group('capillary', mesh('capillary_tube', hose(rest, () => 0.095, g2, shade, 300, 9), g2)));
    const w1 = glass('#ffffff', 0.5), w2 = glass('#ffffff', 0.5), tint = (t: number) => mix('#f0b860', '#e89410', t); k.add(group('tubule', mesh('tubule_tube', hose(T, (t) => (t < 0.42 ? 0.15 : t < 0.5 ? 0.15 - 0.6 * (t - 0.42) : t < 0.6 ? 0.102 : Math.min(0.135, 0.102 + 0.4 * (t - 0.6))), w1, tint, 340, 12), w1))); k.add(group('duct', mesh('duct_tube', hose(D, () => 0.23, w2, (t) => mix('#eda21c', '#d97a08', t), 60, 18), w2)));
    // Ways: into the knot, out through its wall, along the tube, and either back into the blood or on to the bladder.
    const near = (list: P[], p: P) => list.reduce((b, q, i) => (q.distanceTo(p) < list[b].distanceTo(p) ? i : b), 0), jig = (p: P, r: number) => p.clone().add(V((random() - 0.5) * r, (random() - 0.5) * r, (random() - 0.5) * r)), start = near(inn, V(-1.8, 1.75, 0));
    const way = (from: number, s: number | null): ((t: number) => P) => { const leave = start + Math.floor(from * 130), p: P[] = inn.slice(0, leave).map((q) => jig(q, 0.03)), o = inn[leave]; p.push(B.clone().add(o.clone().sub(B).setLength(0.46)), V(-1.02, 1.5 + (random() - 0.5) * 0.08, 0.03)); if (s === null) { p.push(...T.map((q) => jig(q, 0.05)), ...D.slice(near(D, V(1.75, 0.95, 0))).map((q) => jig(q, 0.1)), V(1.75, -2.1, 0)); return walk(p); }
      if (s <= 1) { const i = Math.floor(s * (T.length - 1)); p.push(...T.slice(0, i).map((q) => jig(q, 0.05))); const c = near(rest, T[i]); p.push(...rest.slice(c).map((q) => jig(q, 0.03))); } else { const y = 0.6 - (s - 1) * 1.9, d = near(D, V(1.75, y, 0)), c = near(rest, V(1.02, y, 0.02)); p.push(...T.map((q) => jig(q, 0.05)), ...D.slice(near(D, V(1.75, 0.95, 0)), d).map((q) => jig(q, 0.1)), ...rest.slice(c).map((q) => jig(q, 0.03))); } return walk(p); };
    const kind = (name: string, n: number, make: (i: number) => THREE.Object3D, ways: (i: number, dry: boolean) => number | null) => { const g = group(name); for (let i = 0; i < n; i++) { const o = make(i), f = (i * 0.618) % 1, a = ways(i, false), b = ways(i, true), wet = way(f, a); g.add(o); grains.push({ o, wet, dry: a === b ? wet : way(f, b), late: (i * 0.618034 + (name === 'useful' ? 0.3 : name === 'waste' ? 0.62 : 0)) % 1 }); } k.add(g); };
    const water = paint('#2f8df0', 0.2), good = paint('#38b26a', 0.35), bad = paint('#6b4a2a', 0.5), W = 32, box = new THREE.OctahedronGeometry(0.095, 1), lump = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    kind('water', W, (i) => ball(`water_${i}`, 0.07, water, V(), 12), (i, dry) => (i % 8 === 7 ? (dry && i % 16 === 7 ? 1.9 : dry && i % 32 !== 15 ? 1.6 : null) : 0.08 + ((i * 0.381966) % 1) * 0.62)); kind('useful', 12, (i) => mesh(`useful_${i}`, box, good), (i) => 0.07 + (i / 12) * 0.24); kind('waste', 10, (i) => mesh(`waste_${i}`, lump, bad), () => null);
    const cells = 26, bw = walk([...inn, ...rest]), cell = new THREE.LatheGeometry([[0.001, 0.016], [0.04, 0.021], [0.072, 0.027], [0.085, 0], [0.072, -0.027], [0.04, -0.021], [0.001, -0.016]].map(([x, y]) => new THREE.Vector2(x, -y)), 14), rm = paint('#c4160f', 0.4), list = Array.from({ length: cells }, (_, i) => mesh(`nephron_cell_${i}`, cell, rm)); k.getObjectByName('capillary')!.add(group('nephron_cells', ...list)); list.forEach((o, i) => { o.rotation.set(1.1, i, 0.4); }); blood.push({ name: 'cells', list, ways: [bw], laps: 1, on: true });
    const drop = new THREE.LatheGeometry([[0.001, -0.2], [0.1, -0.17], [0.15, -0.08], [0.14, 0.02], [0.08, 0.13], [0.03, 0.22], [0.001, 0.26]].map(([x, y]) => new THREE.Vector2(x, y)), 28), dg = group('nephron_urine'); for (const [name, m, isDark] of [['drop_pale', yellow, false], ['drop_dark', brown, true]] as const) { const o = mesh(name, drop, m, V(1.75, -2.08, 0)); dg.add(o); drops.push({ o, dark: isDark }); } k.add(dg);
    k.scale.setScalar(0.06); k.position.set(0.012, -0.012, 0); scene.add(k);
  }

  // ---------- the two movements, each in all three models ----------
  const everything = [...[...blood, ...pale, ...dark].flatMap((s) => s.list), ...level.map((l) => l.o), ...grains.map((g) => g.o), ...drops.map((d) => d.o)];
  const film = (name: string, dry: boolean) => { const set = (t: number) => {
    for (const s of blood) { const one = s.name === 'cells' ? 1 : 2; s.laps = one; run(s, t); } for (const s of pale) run(s, t * 1, !dry); for (const s of dark) run(s, t, dry);
    const fill = t < 0.86 ? ease(-0.3, 1.0, t) : ease(-0.3, 1, 0.86) * (1 - ease(0.86, 1, t)) + ease(-0.3, 1, 0) * ease(0.86, 1, t); for (const l of level) l.o.scale.set(1, 1, 1).multiplyScalar(l.dark === dry ? 1 : 0.001).multiply(V(0.8 + 0.2 * fill, (dry ? 0.12 + 0.3 * fill : 0.25 + 0.75 * fill), 0.8 + 0.2 * fill));
    for (const g of grains) { const u = (g.late + t) % 1; g.o.position.copy((dry ? g.dry : g.wet)(u)); g.o.scale.setScalar(fade(u)); }
    for (const d of drops) { const u = (t * (dry ? 1 : 4)) % 1, on = d.dark === dry; d.o.position.y = -2.08 - 0.4 * ease(0.62, 0.98, u) ** 2; d.o.scale.setScalar(on ? Math.max(0.001, ease(0, 0.55, u) * (1 - ease(0.9, 1, u))) * (dry ? 0.7 : 1) : 0.001); }
    }, c = record(name, 12, 120, everything, set), has = new Set(c.tracks.map((x) => x.name));
    // What stays as it is for the whole movement may be different at rest.
    for (const o of everything) if (!has.has(`${o.name}.scale`)) c.tracks.push(hold(o, 'scale', 12)); return c;
  };
  const dry = film('Dry', true), wet = film('Filter', false);
  // At rest the drop hangs there, whole.
  for (const d of drops) if (!d.dark) d.o.scale.setScalar(0.9);
  return { scene, animations: [wet, dry] };
};
