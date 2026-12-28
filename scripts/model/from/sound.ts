/** Sound in air. The particles only shake forwards and backwards where they are; the places where they are squeezed together travel. All sounds here are equally fast. */
import * as THREE from 'three';
import { gather } from './record.ts';
import { ball, group, mesh, paint, stick, V } from './shapes.ts';
import { child, clear, film, PI, slab, TINY, turned } from './bench.ts';

const S = 6, WAY = 7.5, T = PI * 2; // A sound goes 7.5 far in one round of 6 seconds.
export default () => {
  const scene = new THREE.Group(), tracks: THREE.KeyframeTrack[] = [], dot = paint('#a9dcff', 0.4), hot = paint('#ff5a3c', 0.4), pale = clear('#ffcf3f', 0.26, { roughness: 1, emissive: '#ffb400', emissiveIntensity: 0.45 }), floorPaint = paint('#33507c', 0.9);
  scene.add(slab('wall', 4.5, 3.1, 0.09, 0.18, paint('#1b2742', 0.9), V(0, 0, -1.0), 0.03));
  const seed = new THREE.SphereGeometry(1, 6, 4);
  /** Air between two places, in thin slices: every slice moves as one. `at` says how far the air at x is pushed at time t. */
  const air = (k: string, from: number, to: number, y: number, R: number, slices: number, each: number, r: number, at: (x: number, t: number) => number, one?: number) => {
    let n = 0; const step = (to - from) / slices, list = Array.from({ length: slices }, (_, i) => { const x = from + (i + 0.5) * step, g = new THREE.Group(); for (let j = 0; j < each; j++) { n++; const a = n * 2.39996, d = R * Math.sqrt(((n * 0.7548) % 1)), o = mesh('p', seed, dot, V((((n * 0.5698) % 1) - 0.5) * step, Math.sin(a) * d, Math.cos(a) * d)); o.scale.setScalar(r); if (one !== undefined && o.position.z > 0 && Math.abs(o.position.y) < 0.09) o.position.y += 0.14; g.add(o); } g.updateMatrixWorld(true); const o = gather([g])[0]; o.name = `${k}_slice${i}`; o.position.set(x, y, 0); return { o, x }; });
    const mark = one === undefined ? null : ball(`${k}_mark`, 0.062, hot, V(one, y, R * 0.9), 18), set = (t?: number) => { list.forEach((s) => { s.o.position.x = s.x + (t === undefined ? 0 : at(s.x, t)); }); if (mark) mark.position.x = one! + (t === undefined ? 0 : at(one!, t)); };
    return { o: group(`${k}_air`, ...list.map((s) => s.o)), mark, set, moving: [...list.map((s) => s.o), ...(mark ? [mark] : [])] };
  };
  /** A loudspeaker that looks to the right. Its cone is at x = 0. */
  const speaker = (k: string, size: number, color: string) => {
    const dark = paint('#20242c', 0.7), cone = group(`${k}_cone`, turned(`${k}_paper`, [[-0.1, 0.075], [0, 0.29]], paint('#cfd6df', 0.6), false), mesh(`${k}_dome`, new THREE.SphereGeometry(0.095, 24, 12).scale(0.6, 1, 1), paint('#f2f4f7', 0.4), V(-0.075, 0, 0))), box = group(`${k}_box`, slab(`${k}_case`, 0.84, 0.92, 0.42, 0.09, paint(color, 0.5), V(), 0.03), mesh(`${k}_hole`, new THREE.CylinderGeometry(0.33, 0.33, 0.02, 40), dark, V(0, 0, 0.206)), mesh(`${k}_ring`, new THREE.TorusGeometry(0.335, 0.028, 12, 48), paint('#e9edf2', 0.35, { metalness: 0.3 }), V(0, 0, 0.215)), ...[-1, 1].flatMap((x) => [-1, 1].map((y) => ball(`${k}_screw${x}${y}`, 0.025, dark, V(x * 0.34, y * 0.38, 0.21), 12))));
    (box.children[1] as THREE.Mesh).rotation.x = PI / 2; box.rotation.y = PI / 2; box.position.x = -0.18; return { o: group(`${k}_speaker`, box, cone), cone, size };
  };
  const wave = (long: number, much: number, x0: number) => { const k = T / long, turns = Math.round(WAY / long); return { long, turns, at: (x: number, t: number) => much * Math.sin(k * (x - x0) - T * turns * t) }; };
  /** The places where the air is squeezed. They go along with the sound and are gone at both ends. */
  const zones = (k: string, w: { long: number; turns: number }, x0: number, from: number, to: number, y: number, R: number) => {
    const n = Math.ceil((to - from) / w.long) + 1, o = Array.from({ length: n }, (_, i) => mesh(`${k}_zone${i}`, new THREE.CylinderGeometry(R, R, w.long * 0.3, 32).rotateZ(PI / 2), pale, V(from, y, 0)));
    // One after the other: each goes the whole way of n waves, so that it ends where the next begins.
    const set = (t?: number) => o.forEach((m, i) => { const all = n * w.long, step = w.long / 10, d = t === undefined ? 0 : (i * w.long + w.long * 0.5 + (x0 - from) + t * w.turns * w.long + all) % all, x = from + d, inside = t === undefined || d > all - step * 1.5 || d < step * 0.5 ? 0 : THREE.MathUtils.smoothstep(d, 0, w.long * 0.3) * (1 - THREE.MathUtils.smoothstep(x, to - w.long * 0.3, to)); m.position.set(t === undefined ? from + ((i + 0.5) * (to - from)) / n : Math.min(x, to + 0.02), y, 0); m.scale.setScalar(Math.max(TINY, inside)); });
    return { o: group(`${k}_zones`, ...o), set, moving: o };
  };
  /** Rings at the ear that come and go when it hears something. */
  const heard = (k: string, p: THREE.Vector3, beats: number, on: (t: number) => number = () => 1) => { const o = [0, 1].map((i) => { const m = mesh(`${k}_ring${i}`, new THREE.TorusGeometry(0.11, 0.013, 8, 36), paint('#ffd45e', 0.4), p); m.rotation.y = PI / 2; return m; }); return { o: group(`${k}_rings`, ...o), moving: o, set: (t?: number) => o.forEach((m, i) => { const u = t === undefined ? 0 : (t * beats + i / 2) % 1; m.scale.setScalar(t === undefined ? TINY : Math.max(TINY, on(t) * Math.sin(PI * u) * (0.6 + 0.8 * u))); }) }; };
  // Ten pictures for each time that it shakes are enough.
  const go = (all: { moving: THREE.Object3D[]; set: (t?: number) => void }[], turns: number) => tracks.push(...film(S, turns * 10, all.flatMap((x) => x.moving), () => all.forEach((x) => x.set()), (t) => all.forEach((x) => x.set(t))));
  const place = (s: ReturnType<typeof speaker>, x: number, y: number) => { s.o.position.set(x, y, 0); s.o.scale.setScalar(s.size); return s; }, push = (s: ReturnType<typeof speaker>, f: (t: number) => number) => ({ moving: [s.cone], set: (t?: number) => { s.cone.position.x = t === undefined ? 0 : f(t) / s.size; } });

  // 1: a loudspeaker, the air, and somebody who hears it.
  { const k = 'travel', y = 0.05, x0 = -1.12, end = 1.13, w = wave(0.9375, 0.085, x0), s = place(speaker(k, 1.08, '#e2574c'), x0, y), a = air(k, x0 + 0.1, end, y, 0.4, 60, 8, 0.022, w.at, 0.06), z = zones(k, w, x0, x0 + 0.08, end - 0.02, y, 0.46), low = -1.02, size = 1.28, kid = child(`${k}_kid`, { girl: true, shirt: '#f0a92e', legs: '#2f5fa8' }), h = heard(k, V(end + 0.02, y - 0.01, 0), 8);
    kid.scale.setScalar(size); kid.position.set(end + 0.32, y - 0.82 * size, 0); const track = group(`${k}_track`, stick(`${k}_line`, V(-0.06, y - 0.12, 0.4), V(0.18, y - 0.12, 0.4), 0.014, hot), ...[-0.06, 0.18].map((x, i) => stick(`${k}_end${i}`, V(x, y - 0.155, 0.4), V(x, y - 0.085, 0.4), 0.014, hot)));
    scene.add(group(k, slab(`${k}_floor`, 3.5, 0.07, 1.3, 0.03, floorPaint, V(0.05, low - 0.035, 0)), slab(`${k}_stand`, 0.3, y - 0.5 - low, 0.55, 0.03, paint('#8a5a34', 0.7), V(x0 - 0.2, (y - 0.5 + low) / 2, 0)), s.o, a.o, group(`${k}_one`, a.mark!, track), z.o, group(`${k}_child`, kid, h.o))); go([a, z, h, push(s, (t) => w.at(x0, t))], w.turns); }

  // 2 and 3: two sounds, one above the other.
  const two = (k: string, rows: [string, number, number, number, string][]) => { const x0 = -1.0, end = 1.55, both: THREE.Object3D[] = [], z: THREE.Object3D[] = []; rows.forEach(([name, long, much, size, color], i) => { const y = i ? -0.56 : 0.56, w = wave(long, much, x0), s = place(speaker(`${k}_${name}`, size, color), x0, y), a = air(`${k}_${name}`, x0 + 0.1, end, y, 0.34, 64, 6, 0.021, w.at), q = zones(`${k}_${name}`, w, x0, x0 + 0.08, end, y, 0.39); both.push(group(`${k}_${name}`, s.o, a.o)); z.push(q.o); go([a, q, push(s, (t) => w.at(x0, t))], w.turns); }); scene.add(group(k, slab(`${k}_shelf1`, 0.66, 0.06, 1.05, 0.02, floorPaint, V(-1.2, 0.03, 0)), slab(`${k}_shelf2`, 0.66, 0.06, 1.05, 0.02, floorPaint, V(-1.2, -1.09, 0)), ...both, group(`${k}_zones`, ...z))); };
  two('pitch', [['shrill', 0.4167, 0.03, 0.62, '#f0a92e'], ['deep', 1.25, 0.09, 1.02, '#3f7fc4']]);
  two('loudness', [['soft', 0.75, 0.018, 0.9, '#46a86c'], ['loud', 0.75, 0.074, 0.9, '#e2574c']]);

  // 4: the same loudspeaker in a glass tube with air and in one without.
  { const k = 'space', x0 = -1.12, end = 1.0, w = wave(0.75, 0.066, x0), all: { moving: THREE.Object3D[]; set: (t?: number) => void }[] = [], parts: THREE.Object3D[] = [], sp: THREE.Object3D[] = [], kids: THREE.Object3D[] = [], glassy = clear('#bfe6f7', 0.13), rim = paint('#cfeeff', 0.3);
    [0.56, -0.56].forEach((y, i) => { const s = place(speaker(`${k}${i}`, 0.72, i ? '#7b6fd0' : '#e2574c'), x0, y), kid = child(`${k}_kid${i}`, i ? { shirt: '#46a86c' } : { girl: true, shirt: '#f0a92e', legs: '#2f5fa8' }); kid.scale.setScalar(0.92); kid.position.set(end + 0.3, y - 0.82 * 0.92, 0); sp.push(s.o); all.push(push(s, (t) => w.at(x0, t)));
      const tube = group(`${k}_tube${i}`, turned(`${k}_glass${i}`, [[x0 - 0.45, 0.42], [end, 0.42]], glassy, false, V(0, y, 0)), ...[x0 - 0.45, end].map((x, j) => { const r = mesh(`${k}_rim${i}${j}`, new THREE.TorusGeometry(0.42, 0.016, 10, 56), rim, V(x, y, 0)); r.rotation.y = PI / 2; return r; }), mesh(`${k}_lid${i}`, new THREE.CylinderGeometry(0.42, 0.42, 0.012, 48).rotateZ(PI / 2), glassy, V(end, y, 0)));
      if (i) parts.push(group(`${k}_empty`, tube)); else { const a = air(k, x0 + 0.08, end - 0.04, y, 0.36, 56, 6, 0.022, w.at), z = zones(k, w, x0, x0 + 0.06, end - 0.02, y, 0.38), h = heard(k, V(end + 0.1, y - 0.01, 0), 8); all.push(a, z, h); parts.push(tube, a.o, z.o); kids.push(h.o); }
      kids.push(kid, slab(`${k}_step${i}`, 0.62, 0.06, 0.6, 0.02, floorPaint, V(end + 0.3, y - 0.82 * 0.92 - 0.03, 0))); });
    scene.add(group(k, group(`${k}_speakers`, ...sp), ...parts, group(`${k}_children`, ...kids))); go(all, w.turns); }

  // 5: one shout. It goes to the wall, is thrown back and comes again. The air at the wall cannot move.
  { const k = 'shout', y = 0.04, x0 = -1.08, L = 1.12, speed = 1.15, wide = 0.15, much = 0.1, low = -1.02, size = 1.28, hump = (u: number) => much * Math.exp(-((u / wide) ** 2)), begin = 0.35, at = (x: number, t: number) => { const d = (t * S - begin) * speed + x0; return hump(x - d) - hump(2 * L - x - d); };
    const a = air(k, x0 + 0.1, L - 0.01, y, 0.4, 60, 8, 0.022, at, 0.0), band = (n: string, m: THREE.Material, back: boolean) => { const o = mesh(`${k}_${n}`, new THREE.CylinderGeometry(0.47, 0.47, 0.2, 36).rotateZ(PI / 2), m, V(back ? L - 0.1 : x0 + 0.1, y, 0)); return { o, moving: [o], set: (t?: number) => { const d = t === undefined ? 0 : (t * S - begin) * speed + 0.1, all = L - x0, u = back ? d - all : d, x = back ? L - u : x0 + u; o.position.x = t === undefined ? (x0 + L) / 2 : Math.min(L - 0.05, Math.max(x0 + 0.05, x)); o.scale.setScalar(t === undefined ? TINY : Math.max(TINY, THREE.MathUtils.smoothstep(u, 0.02, 0.16) * (1 - THREE.MathUtils.smoothstep(u, all - 0.16, all - 0.03)))); } }; };
    const out = band('out', pale, false), back = band('back', clear('#ff6a4a', 0.34, { roughness: 1, emissive: '#ff4a2a', emissiveIntensity: 0.4 }), true), kid = child(`${k}_kid`, { shirt: '#46a86c', left: V(0.1, 0.77, 0.21), right: V(-0.1, 0.77, 0.21) }), h = heard(k, V(x0 + 0.02, y, 0.19), 6, (t) => { const d = (t * S - begin) * speed - 2 * (L - x0); return Math.max(0, 1 - Math.abs(d - 0.15) / 0.5); });
    kid.rotation.y = PI / 2; kid.scale.setScalar(size); kid.position.set(x0 - 0.25, y - 0.8 * size, 0); const bricks = new THREE.Group(), clay = ['#b5573c', '#c56a4a', '#a94c35'].map((c) => paint(c, 0.9)); for (let r = 0; r < 11; r++) for (let c = 0; c < 4; c++) { const long = 0.34, z = (c - 1.5) * long + (r % 2 ? 0.085 : -0.085); bricks.add(mesh('brick', new THREE.BoxGeometry(0.22, 0.155, long - 0.02), clay[(r * 5 + c * 3) % 3], V(L + 0.13, low + 0.09 + r * 0.172, z))); } bricks.updateMatrixWorld(true);
    scene.add(group(k, slab(`${k}_floor`, 3.5, 0.07, 1.5, 0.03, floorPaint, V(0, low - 0.035, 0)), a.o, group(`${k}_one`, a.mark!), group(`${k}_zones`, out.o), group(`${k}_echo`, back.o), group(`${k}_bricks`, slab(`${k}_mortar`, 0.19, 1.88, 1.14, 0.01, paint('#b8a48e', 1), V(L + 0.13, low + 0.945, 0)), ...gather([bricks]).map((m, i) => { m.name = `${k}_brick${i}`; return m; })), group(`${k}_child`, kid, h.o))); go([a, out, back, h], 12); }
  return { scene, animations: [new THREE.AnimationClip('Go', S, tracks)] };
};
