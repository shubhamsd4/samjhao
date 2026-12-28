/** Where the colours of a rainbow come from: a prism, one drop of rain, the whole bow with somebody who looks at it, and the blue of the sky. The rays are counted with the law of refraction. */
import * as THREE from 'three';
import { ball, dice, group, mesh, paint, stick, V } from './shapes.ts';
import { bright, child, clear, film, light, lay, PI, rod, sign, slab } from './bench.ts';

const S = 8, F = 96, RAD = PI / 180;
export const COLOURS: [string, string][] = [['red', '#ff2a1f'], ['orange', '#ff8a14'], ['yellow', '#ffe01c'], ['green', '#22c03c'], ['blue', '#22a5ff'], ['indigo', '#3a49e8'], ['violet', '#a23bf0']];
type D = [number, number];
const add = (p: D, d: D, s: number): D => [p[0] + d[0] * s, p[1] + d[1] * s], dot = (a: D, b: D) => a[0] * b[0] + a[1] * b[1], P = (p: D, z = 0) => V(p[0], p[1], z);
/** The way of light after it goes from glass or air `a` into `b`. `n` is the direction across the face, on the side it comes from. */
const bend = (d: D, n: D, a: number, b: number): D => { const k = a / b, c = -dot(d, n), s = Math.sqrt(1 - k * k * (1 - c * c)); return [k * d[0] + (k * c - s) * n[0], k * d[1] + (k * c - s) * n[1]]; };
const turnBack = (d: D, n: D): D => add(d, n, -2 * dot(d, n));

export default () => {
  const scene = new THREE.Group(), tracks: THREE.KeyframeTrack[] = [], white = bright('#ffffff', 0.45), tone = (c: string) => paint(c, 0.5, { emissive: c, emissiveIntensity: 0.4 }), tones = COLOURS.map(([, c]) => tone(c));
  // Belongs to no kind, so the view is fitted to what stands before it.
  scene.add(slab('wall', 4.5, 2.95, 0.09, 0.18, paint('#1b2742', 0.9), V(0, 0.02, -1.78), 0.03));
  const run = (all: { l: ReturnType<typeof light>; p: THREE.Vector3[] }[], steps = 2) => tracks.push(...film(S, F, all.flatMap((x) => x.l.moving), () => all.forEach((x) => x.l.set([x.p])), (t) => all.forEach((x) => x.l.set([x.p], t, steps, 1 / F))));
  const ray = (name: string, m: THREE.Material, p: THREE.Vector3[], r = 0.02, drops = 4) => { const l = light(name, 1, p.length - 1, { color: () => m, r, drops, dropR: r * 2.1 }); l.set([p]); return { l, p }; };

  // 1: the prism. The colours are spread about nine times as far as glass really does it.
  { const k = 'prism', side = 1.3, h = side * Math.cos(30 * RAD), low = -0.42, top: D = [0, low + h], left: D = [-side / 2, low], long = 1.25, nL: D = [-Math.cos(30 * RAD), 0.5], nR: D = [Math.cos(30 * RAD), 0.5], inAt = add(left, [top[0] - left[0], top[1] - left[1]], 0.5), way = 21 * RAD, d: D = [Math.cos(way), Math.sin(way)], X = 1.5;
    const shape = new THREE.Shape([new THREE.Vector2(...left), new THREE.Vector2(-left[0], low), new THREE.Vector2(...top)]), g = new THREE.ExtrudeGeometry(shape, { depth: long, bevelEnabled: false }); g.translate(0, 0, -long / 2); const edge = paint('#dff5ff', 0.2), c: D[] = [left, [-left[0], low], top];
    const glass = group(`${k}_glass`, mesh(`${k}_body`, g, clear('#8fd0f0', 0.26)), ...c.flatMap((p, i) => [...[-1, 1].map((z) => stick(`${k}_edge${i}${z}`, P(p, (z * long) / 2), P(c[(i + 1) % 3], (z * long) / 2), 0.013, edge)), stick(`${k}_long${i}`, P(p, -long / 2), P(p, long / 2), 0.013, edge), ...[-1, 1].map((z) => ball(`${k}_tip${i}${z}`, 0.013, edge, P(p, (z * long) / 2), 10))]));
    const w = ray(`${k}_white`, white, [P(add(inAt, d, -1.42)), P(inAt)], 0.034, 4), all = COLOURS.map(([name], i) => { const n = 1.43 + (0.2 * i) / 6, a = bend(d, nL, 1, n), s = (dot(add(top, inAt, -1), nR)) / dot(a, nR), out = add(inAt, a, s), b = bend(a, [-nR[0], -nR[1]], n, 1); return ray(`${k}_${name}`, tones[i], [P(inAt), P(out), P(add(out, b, (X - out[0]) / b[0]))], 0.019, 5); });
    const ends = all.map((x) => x.p[2]), mid = (ends[0].y + ends[6].y) / 2, spots = all.map((x, i) => { const o = ball(`${k}_spot${i}`, 1, tones[i], ends[i].clone(), 16); o.scale.set(0.012, 0.034, 0.17); return o; });
    all.forEach((x, i) => x.l.o.add(spots[i])); scene.add(group('one_prism', glass, w.l.o, ...all.map((x) => x.l.o), group(`${k}_screen`, slab(`${k}_paper`, 0.05, 1.05, 0.95, 0.02, paint('#fbf7ec', 0.8), V(X + 0.03, mid, 0), 0.015)))); run([w, ...all]); }

  // 2: one drop. The light goes in, is thrown back once, and comes out.
  { const k = 'drop', R = 0.68, c: D = [0.8, 0.5], b = 0.861 * R, inAt: D = [c[0] - Math.sqrt(R * R - b * b), c[1] + b], d: D = [1, 0], normal = (p: D): D => [(p[0] - c[0]) / R, (p[1] - c[1]) / R], across = (p: D, a: D): D => add(p, a, -2 * dot([p[0] - c[0], p[1] - c[1]], a)), low = -0.98;
    const all = COLOURS.map(([name], i) => { const n = 1.331 + (0.07 * i) / 6, a = bend(d, normal(inAt), 1, n), back = across(inAt, a), e = turnBack(a, normal(back)), out = across(back, e), nn = normal(out), f = bend(e, [-nn[0], -nn[1]], n, 1); return ray(`${k}_${name}`, tones[i], [P(inAt), P(back), P(out), P(add(out, f, (low - out[1]) / f[1]))], 0.016, 6); });
    const w = ray(`${k}_white`, white, [P([-1.5, inAt[1]]), P(inAt)], 0.034, 4), r = all[0].p, v = all[6].p, water = mesh(`${k}_water`, new THREE.SphereGeometry(R, 64, 40), clear('#7cc6f2', 0.17, { roughness: 0.25 }), P(c)), rim = mesh(`${k}_rim`, new THREE.TorusGeometry(R, 0.014, 10, 96), paint('#cfeeff', 0.2), P(c)), glint = mesh(`${k}_glint`, new THREE.SphereGeometry(1, 20, 12), clear('#ffffff', 0.7), V(c[0] + 0.3, c[1] + 0.42, 0.44)); glint.scale.set(0.09, 0.05, 0.03); glint.rotation.z = -0.6;
    // The level line from which the two angles are counted.
    const from = r[2], level = lay(rod(`${k}_level`, 0.009, bright('#8fa3c8', 0.3), true), from, V(-1.0, from.y, 0));
    scene.add(group(k, group(`${k}_ball`, water, rim, glint), w.l.o, ...all.map((x) => x.l.o), level, sign(`${k}_sign1`, '42°', 0.19, '#ff6a5e', r[2].clone().lerp(r[3], 0.55).add(V(0.24, -0.06, 0))), sign(`${k}_sign2`, '40°', 0.19, '#c98bff', v[2].clone().lerp(v[3], 0.55).add(V(-0.24, 0.12, 0))))); run([w, ...all]); }

  // 3: the bow. Each colour reaches the eye from drops at another height.
  { const k = 'bow', floor = -0.98, size = 0.72, E = V(-0.98, floor + 0.83 * size, 0), far = 1.42, angle = (i: number) => (46 - (10 * i) / 6) * RAD, blue = clear('#9ad6f7', 0.65), roll = dice(11), all: ReturnType<typeof ray>[] = [], suns: ReturnType<typeof ray>[] = [], drops: THREE.Object3D[] = [];
    COLOURS.forEach(([name], i) => { const x = far + (i % 2 ? 0.1 : -0.04), p = V(E.x + x, E.y + x * Math.tan(angle(i)), 0); drops.push(ball(`${k}_drop${i}`, 0.05, blue, p, 18)); all.push(ray(`${k}_${name}`, tones[i], [p, E.clone().add(V(0.1, 0.1 * Math.tan(angle(i)), 0))], 0.012, 3)); if (i % 3 === 0) suns.push(ray(`${k}_sun${i}`, white, [V(-1.62, p.y, 0), p], 0.014, 4)); });
    for (let i = 0; i < 60; i++) { const a = (roll() * 1.1 - 0.05) * PI, r = far * Math.tan((34 + 16 * roll()) * RAD), p = V(E.x + far + (roll() - 0.5) * 0.35, E.y + r * Math.sin(a), r * Math.cos(a)); if (p.y > floor + 0.06 && Math.abs(p.z) > 0.12) { const o = ball(`${k}_rain${i}`, 0.022, blue, p, 10); o.scale.y = 1.5; drops.push(o); } }
    const bows = COLOURS.map((_, i) => { const r = far * Math.tan(angle(i)), a = Math.asin(Math.min(1, (E.y - floor) / r)), pts = Array.from({ length: 65 }, (_, j) => { const u = -a + ((PI + 2 * a) * j) / 64; return V(E.x + far, E.y + r * Math.sin(u), r * Math.cos(u)); }); return mesh(`${k}_ring${i}`, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.036, 8), tones[i]); });
    const kid = child(`${k}_kid`, { shirt: '#f0a92e', legs: '#2f5fa8' }); kid.rotation.y = PI / 2; kid.scale.setScalar(size); kid.position.set(E.x - 0.13, floor, 0); const sun = ball(`${k}_sunball`, 0.2, bright('#ffd23c', 0.9), V(-1.75, E.y + far * Math.tan(angle(3)), 0), 32), level = lay(rod(`${k}_level`, 0.008, bright('#8fa3c8', 0.3), true), E.clone().add(V(0.1, 0, 0)), E.clone().add(V(far + 0.2, 0, 0)));
    const turn = group(`${k}_all`, group(`${k}_child`, kid), group(`${k}_light`, sun, ...suns.map((x) => x.l.o)), group(`${k}_drops`, ...drops), group(`${k}_arc`, ...bows), ...all.map((x) => x.l.o), level, sign(`${k}_sign1`, '42°', 0.17, '#ff6a5e', E.clone().add(V(0.56, 0.2, 0.02)))); turn.rotation.y = 0.5; turn.position.x = 0.15;
    scene.add(group(k, mesh(`${k}_ground`, new THREE.CylinderGeometry(1.72, 1.72, 0.09, 72), paint('#5f9e48', 0.95), V(0.1, floor - 0.046, 0)), turn)); run([...suns, ...all]); }

  // 4: the sky. Air throws blue light about; most of the red goes straight on.
  { const k = 'sky', floor = -0.98, blue = tone('#125cff'), warm = tone('#ff9a5a'), roll = dice(23), eye = V(-0.02, floor + 0.86 * 0.62, 0.14), whites: ReturnType<typeof ray>[] = [], reds: ReturnType<typeof ray>[] = [], blues: ReturnType<typeof ray>[] = [], air: THREE.Object3D[] = [], bit = paint('#ffffff', 0.35);
    const pair = (p: THREE.Vector3, r = 0.045) => { const a = roll() * PI, o = V(Math.cos(a), Math.sin(a), roll() - 0.5).normalize().multiplyScalar(r * 0.7), n = air.length; air.push(ball(`${k}_air${n}`, r, bit, p.clone().add(o), 14), ball(`${k}_air${n + 1}`, r, bit, p.clone().sub(o), 14)); };
    [0.98, 0.56, 0.14].forEach((y, row) => { const xs = [-0.85, -0.1, 0.72].map((x) => x + (row - 1) * 0.14); whites.push(ray(`${k}_white${row}`, white, [V(-1.62, y, 0), V(xs[0], y, 0)], 0.026, 2)); reds.push(ray(`${k}_red${row}`, warm, [V(xs[0], y, 0), V(1.62, y, 0)], 0.02, 5));
      xs.forEach((x, i) => { const p = V(x, y, 0); pair(p); const a0 = roll() * 2; [0, 1, 2].forEach((j) => { const a = a0 + j * 2.2, to = p.clone().add(V(Math.cos(a), Math.sin(a), (roll() - 0.5) * 0.8).normalize().multiplyScalar(0.27)); blues.push(ray(`${k}_blue${row}${i}${j}`, blue, [p, to], 0.011, 1)); }); blues.push(ray(`${k}_eye${row}${i}`, blue, [p, eye.clone().lerp(p, 0.09)], 0.011, 3)); }); });
    for (let i = 0; i < 16; i++) pair(V((roll() - 0.5) * 3, -0.25 + roll() * 1.4, -0.35 - roll() * 0.7), 0.034);
    const kid = child(`${k}_kid`, { girl: true, shirt: '#e2574c' }); kid.scale.setScalar(0.62); kid.position.set(-0.02, floor, 0.02); const hill = mesh(`${k}_hill`, new THREE.SphereGeometry(1, 64, 24, 0, PI * 2, 0, PI / 2), paint('#6fae4e', 0.95), V(0, floor - 0.16, -0.3)); hill.scale.set(1.62, 0.17, 0.95);
    scene.add(group(k, slab(`${k}_panel`, 3.35, 2.4, 0.06, 0.14, paint('#3f9fe0', 0.95), V(0, 0.06, -1.3), 0.02), hill, group(`${k}_child`, kid), group(`${k}_air`, ...air), group(`${k}_white`, ...whites.map((x) => x.l.o)), group(`${k}_red`, ...reds.map((x) => x.l.o)), group(`${k}_blue`, ...blues.map((x) => x.l.o)))); run([...whites, ...reds, ...blues]); }
  return { scene, animations: [new THREE.AnimationClip('Go', S, tracks)] };
};
