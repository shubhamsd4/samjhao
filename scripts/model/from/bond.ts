/** How atoms join. Salt: the outer electron of sodium goes over to chlorine, and the two ions pull together. The salt crystal. Two hydrogen atoms and a water molecule, which share electrons. Two movements, the same for all four: "Join" and "Break". */
import * as THREE from 'three';
import { film, mix, plate, RAD, room, signs, size, soft, steps, TAU, there } from './kit.ts';
import { ball, group, mesh, paint, V } from './shapes.ts';

const SKIN = { Na: '#6f3fd0', Cl: '#14944a', H: '#f3f6fb', O: '#d62a20' } as Record<string, string>;
type Rest = () => void;
export default () => {
  const scene = new THREE.Group(), sign = signs(['Na', 'Cl', 'H', 'O', '+', '−'], { white: '#ffffff', dark: '#22304d' }), clips: Record<'Join' | 'Break', THREE.KeyframeTrack[]> = { Join: [], Break: [] }, LONG = { Join: 9, Break: 9 };
  const skin = Object.fromEntries(Object.entries(SKIN).map(([k, c]) => [k, paint(c, 0.28)])), cloud = Object.fromEntries(Object.entries({ ...SKIN, H: '#5c84b8' }).map(([k, c]) => [k, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.2, depthWrite: false, roughness: 0.9 })]));
  const line = paint('#33466b', 0.5), blue = paint('#1b62d8', 0.25), gold = paint('#ff9d00', 0.25, { emissive: '#7a3d00', emissiveIntensity: 0.35 }), red = paint('#d8352a', 0.35), navy = paint('#1f55c4', 0.35), flash = new THREE.MeshStandardMaterial({ color: '#ff8c00', emissive: '#ff5a00', emissiveIntensity: 0.35, roughness: 0.4 });
  /** An atom that moves as one: nucleus with its letter, a pale disc as wide as its outer shell, rings and electrons. The names of the groups are what the card calls the parts. */
  const PART: Record<string, string> = { Na: 'sodium', Cl: 'chlorine', H: 'hydrogen', O: 'oxygen' };
  function atom(id: string, el: string, core: number, shells: number[], outer: { at: number; bond?: boolean }[], inner: number[]) {
    const top = group(id), wide = shells.at(-1)!, disc = mesh(`${id}_disc`, new THREE.CylinderGeometry(wide, wide, 0.02, 72).rotateX(Math.PI / 2), cloud[el], V(0, 0, -0.03)), rings = shells.map((r, i) => mesh(`${id}_ring${i}`, new THREE.TorusGeometry(r, 0.017, 10, 96), line));
    const letter = sign(`${id}_letter`, el, core * (el.length > 1 ? 1.15 : 1.3), V(0, 0, core * 1.02), el === 'H' ? 'dark' : 'white'), small = (name: string, r: number, a: number, m: THREE.Material) => ball(name, m === gold ? 0.12 : 0.092, m, V(r * Math.cos(a * RAD), r * Math.sin(a * RAD), 0.02), 18);
    const e = outer.map((x, i) => small(`${id}_o${i}`, wide, x.at, x.bond ? gold : blue)), still = [...inner.map((n, s) => Array.from({ length: n }, (_, i) => small(`${id}_i${s}_${i}`, shells[s], (i / n) * 360 + (s ? 22.5 : 90), blue))).flat(), ...e.filter((_, i) => !outer[i].bond)];
    top.add(group(`${id}_${PART[el]}`, ball(`${id}_core`, core, skin[el], V(), 32), letter, disc), group(`${id}_shells`, ...rings)); if (still.length) top.add(group(`${id}_electrons`, ...still)); return { top, disc, rings, e };
  }
  /** Lightning that comes into the bond, or out of it: energy. */
  function bolts(id: string, at: [number, number, number?, number?][]) {
    const s = new THREE.Shape(([[0.1, 0.5], [-0.2, -0.06], [-0.02, -0.06], [-0.1, -0.5], [0.2, 0.08], [0.02, 0.08]] as [number, number][]).map(([x, y]) => new THREE.Vector2(x, y))), g = plate(s, 0.12, 0.02, 4, 2), list = at.map(([x, y, tx = 0, ty = 0], i) => { const o = mesh(`${id}_bolt${i}`, g, flash, V(x, y, 0.3)); size(o, 0); return { o, x, y, tx, ty }; });
    return { list: list.map((l) => l.o), /** 0 is far away, 1 in the bond. */ set: (u: number, s: number) => list.forEach(({ o, x, y, tx, ty }) => { size(o, s * 0.85); o.position.set(mix(x, tx, u), mix(y, ty, u), 0.3); }) };
  }
  /** Bolts go in, it comes apart, waits, comes together again, and bolts come out. */
  const pull = (t: number) => ({ apart: soft(t, 0.3, 0.46) * (1 - soft(t, 0.64, 0.8)), shake: there(t, 0.14, 0.26, 0.3, 0.4), u: t < 0.5 ? soft(t, 0.03, 0.26) : 1 - soft(t, 0.8, 0.98), s: t < 0.5 ? there(t, 0.01, 0.06, 0.22, 0.27) : there(t, 0.78, 0.83, 0.94, 0.99) });
  const add = (what: 'Join' | 'Break', list: THREE.Object3D[], set: (t: number) => void, rest: Rest, times = steps(0, 1, 90)) => { clips[what].push(...film(LONG[what], times, list, set)); rest(); };

  // 1. Sodium and chlorine. The gap in the outer shell of chlorine looks at sodium.
  {
    const eight = [82, 98, 172, 188, 262, 278, 352, 8], na = atom('salt_na', 'Na', 0.3, [0.5, 0.78, 1.06], [{ at: 0, bond: true }], [2, 8]), cl = atom('salt_cl', 'Cl', 0.3, [0.5, 0.78, 1.06], eight.filter((a) => a !== 172).map((at) => ({ at })), [2, 8]), go = na.e[0], X = 1.5, near = (0.78 + 1.13) / 2 + 0.07;
    const badge = (id: string, text: string, m: THREE.Material, at: THREE.Vector3) => { const g = group(id, mesh(`${id}_back`, new THREE.CylinderGeometry(0.2, 0.2, 0.08, 40).rotateX(Math.PI / 2), m), sign(`${id}_sign`, text, 0.34, V(0, 0, 0.05), 'white')); g.position.copy(at); size(g, 0); return g; }, plus = badge('salt_plus', '+', red, V(0.56, 0.72, 0.16)), minus = badge('salt_minus', '−', navy, V(0.86, 0.86, 0.16)); na.top.children[0].add(plus); cl.top.children[0].add(minus);
    const flying = group('salt_bonding', go), power = bolts('salt', [[-0.6, 2.1], [0.6, -2.1], [0.7, 2.0]]); scene.add(group('salt', na.top, cl.top, flying, ...power.list, room('salt_room', 2.62)));
    const ion = (k: number, x: number) => { na.top.position.set(-x, 0, 0); cl.top.position.set(x, 0, 0); size(na.rings[2], 1 - k); const s = mix(1, 0.78 / 1.06, k); na.disc.scale.set(s, s, 1); const c = mix(1, 1.13 / 1.06, k); cl.rings[2].scale.set(c, c, 1); cl.disc.scale.set(c, c, 1); size(plus, k); size(minus, k); }, hole = () => V(cl.top.position.x + 1.13 * Math.cos(172 * RAD), 1.13 * Math.sin(172 * RAD), 0.02), rest = () => { ion(0, X); go.position.set(-X + 1.06, 0, 0.02); go.scale.setScalar(1); power.set(0, 0); }, list = [na.top, cl.top, na.rings[2], na.disc, cl.rings[2], cl.disc, plus, minus, go, ...power.list];
    rest();
    add('Join', list, (t) => { const over = soft(t, 0.1, 0.36), k = soft(t, 0.36, 0.48), near2 = soft(t, 0.5, 0.68), back = soft(t, 0.94, 1); power.set(0, 0); ion(k * (1 - back), mix(mix(X, near, near2), X, back)); const from = V(-X + 1.06, 0, 0.02), to = hole(), up = V(0, 0.55 * Math.sin(over * Math.PI), 0.25 * Math.sin(over * Math.PI)); go.position.copy(from.lerp(to, over * (1 - back)).add(up)); go.scale.setScalar(1 + 0.5 * Math.sin(over * Math.PI)); }, rest);
    add('Break', list, (t) => { const p = pull(t); ion(1, near + p.apart * (X - near + 0.12) + 0.035 * p.shake * Math.sin(t * 300)); go.scale.setScalar(1); go.position.copy(hole()); power.set(p.u, p.s); }, rest);
  }
  // 2. The crystal: sodium ions sit in the gaps between the larger chloride ions. True sizes to each other: 102 and 181 picometres.
  {
    const N = 4, d = 0.6, r = { Na: (0.6 * 102) / 283, Cl: (0.6 * 181) / 283 }, shape = { Na: new THREE.SphereGeometry(r.Na, 20, 14), Cl: new THREE.SphereGeometry(r.Cl, 28, 20) }, ions: { o: THREE.Object3D; at: THREE.Vector3; n: number }[] = [], home = { Na: group('crystal_sodium'), Cl: group('crystal_chlorine') };
    for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const el = (x + y + z) % 2 ? 'Cl' : 'Na', id = `ion${x}${y}${z}`, at = V(x, y, z).subScalar((N - 1) / 2).multiplyScalar(d), o = group(id, mesh(`${id}_ball`, shape[el], skin[el])), R = r[el] * 1.015, text = el === 'Na' ? '+' : '−', high = el === 'Na' ? 0.3 : 0.42;
      if (z === N - 1) o.add(sign(`${id}_f`, text, high, V(0, 0, R), 'white')); if (x === N - 1) { const s = sign(`${id}_r`, text, high, V(R, 0, 0), 'white'); s.rotation.y = Math.PI / 2; o.add(s); } if (y === N - 1) { const s = sign(`${id}_t`, text, high, V(0, R, 0), 'white'); s.rotation.x = -Math.PI / 2; o.add(s); }
      o.position.copy(at); home[el].add(o); ions.push({ o, at, n: ions.length });
    }
    const power = bolts('crystal', [[-1.9, 1.5], [1.9, -1.4], [1.7, 1.7]]); power.list.forEach((b) => (b.position.z = 1.3)); const cube = group('crystal', home.Na, home.Cl, ...power.list, room('crystal_room', 2.35)); cube.rotation.set(0.14, -0.3, 0); scene.add(cube);
    const rest = () => { ions.forEach((i) => { i.o.position.copy(i.at); i.o.scale.setScalar(1); }); power.set(0, 0); }; rest();
    // They come from all sides, layer by layer, and each finds a place among ions of the other kind.
    for (const { o, at, n } of ions) { const from = 0.04 + (n / 64) * 0.56, a = n * 2.4, far = V(Math.cos(a) * 1.3, 0.9 + 0.5 * Math.sin(n * 1.7), Math.sin(a) * 1.3).normalize().multiplyScalar(2.25); clips.Join.push(...film(LONG.Join, [...steps(from, from + 0.2, 10), 0.95, 0.975, 0.995], [o], (t) => { const u = soft(t, from, from + 0.2), away = soft(t, 0.95, 0.995); o.position.copy(far).lerp(at, u); size(o, Math.min(1, u * 4) * (1 - away)); if (t < 0.0001) size(o, 0); })); }
    rest(); add('Break', [...ions.map((i) => i.o), ...power.list], (t) => { const p = pull(t); ions.forEach(({ o, at, n }) => o.position.copy(at).multiplyScalar(1 + 0.5 * p.apart).add(V(Math.sin(t * 260 + n), Math.sin(t * 231 + n * 2), Math.sin(t * 280 + n * 3)).multiplyScalar(0.03 * p.shake))); power.set(p.u, p.s); power.list.forEach((b) => (b.position.z = 1.3)); }, rest, steps(0, 1, 60));
  }
  // 3. Two hydrogen atoms, and in the end the two electrons belong to both.
  {
    const r = 0.95, a = atom('hydrogen_a', 'H', 0.3, [r], [{ at: 125, bond: true }], []), b = atom('hydrogen_b', 'H', 0.3, [r], [{ at: -55, bond: true }], []), power = bolts('hydrogen', [[-0.5, 2.0], [0.5, -2.0], [0.7, 1.9]]), pair = [a.e[0], b.e[0]]; scene.add(group('hydrogen', a.top, b.top, group('hydrogen_bonding', ...pair), ...power.list, room('hydrogen_room', 2.35)));
    // At first each electron goes round its own atom, later both go round in the place where the shells overlap.
    const X = 1.3, near = 0.62, set = (k: number, turn: number, shake = 0) => { const x = mix(X, near, k) + shake; [a, b].forEach((h, i) => { const s = i ? 1 : -1; h.top.position.set(s * x, 0, i * 0.012); const own = ((i ? -55 : 125) * RAD) + turn, alone = V(s * x + r * Math.cos(own), r * Math.sin(own), 0.03), both = V(0.17 * Math.cos(turn * 1 + (i ? 0 : Math.PI) + Math.PI / 2), 0.36 * Math.sin(turn + (i ? 0 : Math.PI) + Math.PI / 2), 0.03); pair[i].position.copy(alone.lerp(both, k)); }); }, rest = () => { set(0, 0); power.set(0, 0); }, list = [a.top, b.top, ...pair, ...power.list]; rest();
    add('Join', list, (t) => { power.set(0, 0); set(soft(t, 0.2, 0.42) * (1 - soft(t, 0.93, 1)), TAU * 3 * t); }, rest, steps(0, 1, 140)); add('Break', list, (t) => { const p = pull(t); set(1 - p.apart, TAU * 3 * t, 0.03 * p.shake * Math.sin(t * 300)); power.set(p.u, p.s); }, rest, steps(0, 1, 140));
  }
  // 4. Water: oxygen shares one pair with each hydrogen. The angle between the two is the measured one, 104.5 degrees.
  {
    const R = 0.98, r = 0.72, half = 104.5 / 2, ways = [-90 - half, -90 + half], O = atom('water_o', 'O', 0.32, [0.55, R], [{ at: ways[0] + 0, bond: true }, { at: ways[1], bond: true }, { at: 122 }, { at: 140 }, { at: 40 }, { at: 58 }], [2]), hs = ways.map((w, i) => atom(`water_h${i}`, 'H', 0.24, [r], [{ at: w + 180, bond: true }], [])), power = bolts('water', [[-2.0, 1.0, -0.68, 0.02], [2.0, 1.0, 0.68, 0.02]]), mine = O.e.slice(0, 2), theirs = hs.map((h) => h.e[0]), up = 0.55;
    O.top.position.y = up; scene.add(group('water', O.top, ...hs.map((h) => h.top), group('water_bonding', ...mine, ...theirs), ...power.list, room('water_room', 2.3, V(0, -0.15, 0))));
    const near = R + r - 0.42, set = (k: number, turn: number, shake = 0) => ways.forEach((w, i) => { const d = V(Math.cos(w * RAD), Math.sin(w * RAD)), side = V(-d.y, d.x), far = mix(near + 0.95, near, k) + shake, c = V(0, up).addScaledVector(d, far), mid = V(0, up).addScaledVector(d, R - 0.19); hs[i].top.position.copy(c).setZ(0.012); const s = Math.sin(turn) * 0.07; mine[i].position.copy(V(0, up).addScaledVector(d, R)).lerp(mid.clone().addScaledVector(side, 0.17).addScaledVector(d, s), k).setZ(0.03); theirs[i].position.copy(c.clone().addScaledVector(d, -r)).lerp(mid.clone().addScaledVector(side, -0.17).addScaledVector(d, -s), k).setZ(0.03); }), rest = () => { set(0, 0); power.set(0, 0); }, list = [...hs.map((h) => h.top), ...mine, ...theirs, ...power.list]; rest();
    add('Join', list, (t) => { power.set(0, 0); set(soft(t, 0.15, 0.4) * (1 - soft(t, 0.93, 1)), TAU * 4 * t); }, rest, steps(0, 1, 110)); add('Break', list, (t) => { const p = pull(t); set(1 - p.apart, TAU * 4 * t, 0.03 * p.shake * Math.sin(t * 300)); power.set(p.u, p.s); }, rest, steps(0, 1, 110));
  }
  return { scene, animations: [new THREE.AnimationClip('Join', LONG.Join, clips.Join), new THREE.AnimationClip('Break', LONG.Break, clips.Break)] };
};
