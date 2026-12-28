/** Fractions as pizza. One pizza in 2, 3, 4, 6 and 8 equal pieces, and three pairs on boards: a half against a quarter, a half beside two quarters, and a quarter plus a half. One movement for all, "Show". */
import * as THREE from 'three';
import { film, one, place, plate, room, round, signs, size, soft, steps, TAU, there } from './kit.ts';
import { dice, group, mesh, paint, V } from './shapes.ts';

/** A slice of something round: its outline (radius, height) goes round from angle a to b, and both cut faces are closed. */
function wedge(line: [number, number][], a: number, b: number) {
  const pts = line.map(([r, y]) => new THREE.Vector2(r, y)), cap = (at: number) => new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateY(at - Math.PI / 2);
  return one([new THREE.LatheGeometry([...pts, pts[0]], Math.max(4, Math.round((b - a) * 14)), a, b - a), cap(a), cap(b)]);
}
const rim = Array.from({ length: 9 }, (_, i): [number, number] => { const a = -0.9 + (i / 8) * 3.6; return [0.94 + 0.085 * Math.cos(a), 0.115 + 0.085 * Math.sin(a)]; });
const BREAD: [number, number][] = [[0.0001, 0], [0.93, 0], ...rim, [0.85, 0.1], [0.0001, 0.1]], SAUCE: [number, number][] = [[0.0001, 0.09], [0.89, 0.09], [0.89, 0.125], [0.0001, 0.125]], CHEESE: [number, number][] = [[0.0001, 0.11], [0.845, 0.11], [0.845, 0.135], [0.82, 0.15], [0.0001, 0.15]];

export default () => {
  const scene = new THREE.Group(), S = 9, tracks: THREE.KeyframeTrack[] = [], sign = signs(['1/2', '1/3', '1/4', '1/6', '1/8', '2/4', '3/4', '=', '+', '?'], { dark: '#1f2a44' }, 160);
  const bread = paint('#b8701f', 0.75), sauce = paint('#c0301c', 0.6), cheese = paint('#eba417', 0.5), red = paint('#d42f22', 0.35), green = paint('#3f9a35', 0.4), olive = paint('#2c2a33', 0.35), paneer = paint('#f7e3b4', 0.6), wood = paint('#8a4f27', 0.65), wood2 = paint('#7b4a27', 0.7), white = paint('#ffffff', 0.6), ghost = paint('#caa074', 0.8), knife = paint('#5a2d12', 0.7);
  /** A piece with its point in the middle of its group. Every kind of topping keeps off the cuts. */
  function piece(id: string, a: number, b: number, seed: number) {
    const roll = dice(seed), spots: [number, number, number][] = [], want = Math.max(2, Math.round((b - a) * 4.2)), g = group(id, mesh(`${id}_bread`, wedge(BREAD, a, b), bread), mesh(`${id}_sauce`, wedge(SAUCE, a, b), sauce), mesh(`${id}_cheese`, wedge(CHEESE, a, b), cheese));
    for (let k = 0; k < 900 && spots.length < want; k++) { const t = a + roll() * (b - a), r = Math.sqrt(0.06 + roll() * 0.46), s = spots.length % 4 === 0 ? 0.105 : 0.075; if (r * Math.sin(Math.min(t - a, b - t, 1.5)) < s + 0.025 || r + s > 0.79) continue; const x = r * Math.sin(t), z = r * Math.cos(t); if (spots.some(([p, q, w]) => Math.hypot(p - x, q - z) < w + s + 0.02)) continue; spots.push([x, z, s]); }
    const by: THREE.BufferGeometry[][] = [[], [], [], []]; spots.forEach(([x, z], i) => { const y = 0.158, turn = new THREE.Euler(0, i * 1.7, 0); by[i % 4].push(i % 4 === 0 ? place(new THREE.CylinderGeometry(0.1, 0.105, 0.026, 22), V(x, y, z)) : i % 4 === 1 ? place(new THREE.TorusGeometry(0.058, 0.018, 8, 20).rotateX(Math.PI / 2), V(x, y + 0.004, z), turn, V(1, 1, 0.82)) : i % 4 === 2 ? place(new THREE.BoxGeometry(0.082, 0.045, 0.082), V(x, y + 0.012, z), turn) : place(new THREE.TorusGeometry(0.04, 0.02, 8, 18).rotateX(Math.PI / 2), V(x, y + 0.004, z))); });
    [red, green, paneer, olive].forEach((m, i) => { if (by[i].length) g.add(mesh(`${id}_top${i}`, one(by[i]), m)); }); return g;
  }
  /** A number on a small white card that lies on the piece, or stands before the board. */
  const card = (id: string, text: string, s = 0.3) => group(id, mesh(`${id}_back`, plate(round(s * 0.86, s * 1.08, s * 0.2), 0.03, 0.01, 6, 2), white), sign(`${id}_sign`, text, s, V(0, 0, 0.004))), lie = (o: THREE.Object3D) => { o.rotation.x = -Math.PI / 2; return o; }, stand = (o: THREE.Object3D, x: number, z: number) => { o.rotation.x = -0.75; o.position.set(x, 0.12, z); return o; };
  const board = (id: string, r: number, x = 0) => group(id, mesh(`${id}_top`, new THREE.LatheGeometry([[0.001, -0.11], [r - 0.05, -0.11], [r, -0.08], [r, -0.03], [r - 0.03, 0], [0.001, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 72), wood, V(x)), mesh(`${id}_ring`, new THREE.TorusGeometry(r - 0.1, 0.012, 8, 72).rotateX(Math.PI / 2), wood2, V(x)));
  const add = (list: THREE.Object3D[], set: (t: number) => void, times: number[]) => { set(0); tracks.push(...film(S, times, list, set)); set(0); }, out = (a: number, d: number) => V(Math.sin(a) * d, 0, Math.cos(a) * d);

  // 1. One pizza, cut. The first piece lies nearest to the learner.
  const SPLIT: [string, number, number][] = [['half', 2, 0.32], ['third', 3, 0.33], ['quarter', 4, 0.34], ['sixth', 6, 0.38], ['eighth', 8, 0.4]];
  for (const [id, n, far] of SPLIT) {
    const w = TAU / n, all = Array.from({ length: n }, (_, i) => { const mid = (n === 2 ? Math.PI / 2 : 0) + i * w, g = group(`${id}_s${i}`), num = lie(card(`${id}_n${i}`, `1/${n}`, n > 4 ? 0.27 : 0.33)); g.add(piece(`${id}_p${i}`, mid - w / 2, mid + w / 2, 5 + i * 7 + n)); num.position.copy(out(mid, n > 4 ? 0.6 : 0.5)).setY(0.235); g.add(num); return { g, mid, i }; });
    scene.add(group(id, board(`${id}_board`, 1.5), group(`${id}_piece`, all[0].g), group(`${id}_others`, ...all.slice(1).map((x) => x.g))));
    add(all.map((x) => x.g), (t) => all.forEach(({ g, mid, i }) => { const go = there(t, 0.05, 0.25, 0.88, 0.98), up = i ? 0 : there(t, 0.32, 0.46, 0.74, 0.86); g.position.copy(out(mid, 0.012 + far * go + (i ? 0 : 0.14 * up))).setY(0.32 * up); }), [...steps(0.05, 0.46, 24), ...steps(0.74, 0.98, 14)]);
  }
  // 2. A half and a quarter, each on its board. The quarter lies on the half: it covers one part of it, then the other. Twice, so the half is larger.
  const L = -1.2, Q = Math.PI / 2, tag = (o: THREE.Object3D, a: number, d = 0.5, y = 0.235) => { lie(o); o.position.copy(out(a, d)).setY(y); return o; };
  {
    const hn = tag(card('compare_hn', '1/2', 0.4), Math.PI * 1.5, 0.42), half = group('compare_h', piece('compare_hp', Math.PI, TAU, 31), hn), q = group('compare_q', piece('compare_qp', Math.PI, Math.PI * 1.5, 12)), n = tag(card('compare_qn', '1/4', 0.36), 0); half.position.set(L + 0.38, 0, 0);
    scene.add(group('compare', board('compare_b1', 1.12, L), board('compare_b2', 1.12, -L), group('compare_half', half), group('compare_quarter', q, n)));
    const from = V(-L + 0.36, 0, 0.36), on = V(L + 0.38, 0.2, 0);
    add([q, n, hn], (t) => { const go = soft(t, 0.06, 0.24) * (1 - soft(t, 0.84, 0.98)), turn = there(t, 0.42, 0.56, 0.84, 0.98), hop = Math.sin(Math.PI * go) * 0.7 + Math.sin(Math.PI * soft(t, 0.42, 0.56)) * 0.35 * (t < 0.7 ? 1 : 0); q.position.copy(from).lerp(on, go).add(V(0, hop)); q.rotation.y = Q * turn; size(hn, 1 - soft(go, 0.6, 0.9)); n.position.copy(q.position).add(out(Math.PI * 1.25 + Q * turn, 0.55)).add(V(0, 0.235)); }, [...steps(0.06, 0.24, 14), ...steps(0.42, 0.56, 10), ...steps(0.84, 0.98, 12)]);
  }
  // 3. A half beside two quarters: laid on top they cover it exactly.
  {
    const half = group('equal_h', piece('equal_hp', Math.PI, TAU, 31)), qs = [0, 1].map((i) => group(`equal_q${i}`, piece(`equal_qp${i}`, Math.PI + i * Q, Math.PI + (i + 1) * Q, 40 + i * 9), tag(card(`equal_n${i}`, '1/4', 0.32), Math.PI * (1.25 + i * 0.5), 0.55))); half.position.set(L + 0.38, 0, 0);
    scene.add(group('equal', board('equal_b1', 1.12, L), board('equal_b2', 1.12, -L), group('equal_half', half), group('equal_quarter', ...qs), stand(card('equal_l', '1/2', 0.5), L, 1.34), stand(card('equal_e', '=', 0.42), 0, 1.34), stand(card('equal_r', '2/4', 0.5), -L, 1.34)));
    add(qs, (t) => qs.forEach((o, i) => { const go = soft(t, 0.06 + i * 0.2, 0.26 + i * 0.2) * (1 - soft(t, 0.84, 0.98)), z = i ? 1 : -1; o.position.set(-L + 0.4, 0, z * 0.03).lerp(V(L + 0.38, 0.2, z * 0.006), go).add(V(0, Math.sin(Math.PI * go) * 0.7)); }), [...steps(0.06, 0.46, 30), ...steps(0.84, 0.98, 12)]);
  }
  // 4. A quarter plus a half. The half gets one more cut, so that all pieces are quarters; then they are counted together: three.
  {
    const X = 2.36, y = 0, quarter = group('add_q', piece('add_qp', Math.PI / 2, Math.PI, 12), tag(card('add_qn', '1/4', 0.34), Math.PI * 0.75, 0.55)), half = group('add_h', piece('add_hp', Math.PI, TAU, 31)), one2 = tag(card('add_hn', '1/2', 0.4), Math.PI * 1.5, 0.42), two = [0, 1].map((i) => tag(card(`add_hq${i}`, '1/4', 0.34), Math.PI * (1.25 + i * 0.5), 0.55)), cut = mesh('add_cut', new THREE.BoxGeometry(1.0, 0.02, 0.03).translate(-0.5, 0, 0), knife, V(0, 0.172, 0)), sum = stand(card('add_r', '3/4', 0.56), X, 1.34), ask = stand(card('add_ask', '?', 0.56), X, 1.34), left = stand(card('add_m', '1/2', 0.5), 0, 1.34), left2 = stand(card('add_m2', '2/4', 0.5), 0, 1.34); half.add(one2, ...two, cut);
    const lines = mesh('add_lines', one([...[0, 1].map((i) => new THREE.BoxGeometry(2, 0.012, 0.03).rotateY(i * Q)), new THREE.TorusGeometry(1.0, 0.016, 8, 72).rotateX(Math.PI / 2)]), ghost, V(X, 0.006, 0));
    scene.add(group('add', board('add_b1', 1.1, -X), board('add_b2', 1.1, 0), board('add_b3', 1.1, X), group('add_quarter', quarter), group('add_half', half), lines, stand(card('add_l', '1/4', 0.5), -X, 1.34), stand(card('add_p', '+', 0.42), -X / 2, 1.34), left, left2, stand(card('add_e', '=', 0.42), X / 2, 1.34), sum, ask, room('add_room', 3.5)));
    add([quarter, half, one2, ...two, cut, sum, ask, left, left2], (t) => {
      const c = there(t, 0.06, 0.16, 0.9, 0.96), go = soft(t, 0.24, 0.42) * (1 - soft(t, 0.86, 0.99)), go2 = soft(t, 0.44, 0.62) * (1 - soft(t, 0.86, 0.99)), done = there(t, 0.62, 0.68, 0.86, 0.92);
      cut.scale.set(Math.max(0.0001, c), c > 0.01 ? 1 : 0.0001, 1); size(one2, 1 - c); two.forEach((o) => size(o, c)); size(left, 1 - c); size(left2, c); size(sum, done); size(ask, 1 - done);
      half.position.set(0.36, y, 0).lerp(V(X - 0.012, 0.01, 0), go).add(V(0, Math.sin(Math.PI * go) * 0.6)); quarter.position.set(-X - 0.36, y, 0.36).lerp(V(X + 0.012, 0.01, -0.0), go2).add(V(0, Math.sin(Math.PI * go2) * 0.8));
    }, [...steps(0.06, 0.16, 8), ...steps(0.24, 0.68, 32), ...steps(0.86, 0.99, 14)]);
  }
  return { scene, animations: [new THREE.AnimationClip('Show', S, tracks)] };
};
