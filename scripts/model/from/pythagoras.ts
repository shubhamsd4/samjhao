/** The 3-4-5 triangle three times: with a square of tiles on each side, as a ladder against a house, and four times in a frame, where moving the triangles turns one hole of 25 into two of 9 and 16. One tile, one rod and one unit are the same length everywhere. */
import * as THREE from 'three';
import { ease, one, plate, soft, write } from './glyphs.ts';
import { record } from './record.ts';
import { ball, group, mesh, paint, stick, V } from './shapes.ts';

const TINY = 0.001, PINK = '#e5396d', TEAL = '#12927f', PLUM = '#6d4bd1', PI = Math.PI;
export default () => {
  const scene = new THREE.Group(), pink = paint(PINK, 0.4), teal = paint(TEAL, 0.4), plum = paint(PLUM, 0.4), cream = paint('#fbf6ea', 0.5), ink = paint('#22304f', 0.5), moving: THREE.Object3D[] = [], films: ((t: number) => void)[] = [];
  const big = (o: THREE.Object3D, k: number) => o.scale.setScalar(Math.max(TINY, k)), move = <T extends THREE.Object3D>(o: T) => { moving.push(o); return o; };

  // The triangle and its squares. Its right angle is at 0, 3 goes to the right and 4 goes up.
  {
    const kind = group('squares'), at = V(-1.5, -2, 0); kind.position.copy(at); scene.add(kind);
    const right = one('right_a', [stick('r1', V(0.7, 0, 0.43), V(0.7, 0.7, 0.43), 0.055, ink), stick('r2', V(0, 0.7, 0.43), V(0.7, 0.7, 0.43), 0.055, ink), ball('r3', 0.055, ink, V(0.7, 0.7, 0.43), 12)]);
    kind.add(plate('triangle_a', [[0, 0], [3, 0], [0, 4]], 0.4, cream), group('angle_a', soft('corner_a', 0.66, 0.66, 0.05, paint('#7fb2ea', 0.5), V(0.36, 0.36, 0.42), 0.015), right));
    const rod = (a: THREE.Vector3, b: THREE.Vector3, m: THREE.Material, n: string) => one(n, [stick('s', a, b, 0.1, m), ball('a', 0.1, m, a, 16), ball('b', 0.1, m, b, 16)]);
    kind.add(group('side3_a', rod(V(0.02, 0, 0.42), V(2.98, 0, 0.42), pink, 'rod3_a'), write('n3_a', '3', 0.56, pink, V(1.55, 0.46, 0.42))), group('side4_a', rod(V(0, 0.02, 0.42), V(0, 3.98, 0.42), teal, 'rod4_a'), write('n4_a', '4', 0.56, teal, V(0.42, 2.15, 0.42))), group('side5_a', rod(V(2.98, 0.02, 0.42), V(0.02, 3.98, 0.42), plum, 'rod5_a'), write('n5_a', '5', 0.56, plum, V(1.25, 1.5, 0.42))));
    /** A shallow tray for n times n tiles, with a mark for each. */
    const tray = (n: number, name: string, color: string, mark: string) => {
      const g = group(name), m = paint(color, 0.6), h = n / 2, w = 0.13; g.add(soft(`${name}_floor`, n, n, 0.12, m, V(0, 0, 0.06), 0.03));
      g.add(one(`${name}_rim`, [[0, h, n, 0], [0, -h, n, 0], [h, 0, n, 1], [-h, 0, n, 1]].map(([x, y, l, up]) => soft('rim', up ? w : l + w, up ? l + w : w, 0.32, m, V(x, y, 0.16), 0.05))));
      const flat = paint(mark, 0.7); g.add(one(`${name}_places`, Array.from({ length: n * n }, (_, i) => soft('place', 0.84, 0.84, 0.03, flat, V((i % n) - h + 0.5, Math.floor(i / n) - h + 0.5, 0.125), 0.012, 2)), flat)); kind.add(g); return g;
    };
    const s3 = tray(3, 'tray3', '#f3a9bf', '#f9cfdb'), s4 = tray(4, 'tray4', '#86cfc3', '#b9e4dc'), s5 = tray(5, 'tray5', '#8f76df', '#cfc4f4'), up = V(0, 0, 1);
    s3.position.set(1.5, -1.6, 0); s4.position.set(-2.1, 2, 0); s5.position.set(3.5 + 0.08, 3.5 + 0.06, 0); s5.rotation.z = Math.atan2(4, -3) - PI / 2;
    const spots = (g: THREE.Object3D, n: number) => Array.from({ length: n * n }, (_, i) => V((i % n) - n / 2 + 0.5, Math.floor(i / n) - n / 2 + 0.5, 0.3).applyAxisAngle(up, g.rotation.z).add(g.position)), all = spots(s5, 5);
    // The sixteen fill a square of 4 in one corner, the nine go round it as an L.
    const corner = all.filter((_, i) => i % 5 < 4 && i < 20), round = all.filter((_, i) => i % 5 === 4 || i >= 20), tiles3 = group('tiles3'), tiles4 = group('tiles4'); kind.add(tiles3, tiles4);
    const fly = [...spots(s4, 4).map((from, i) => ({ from, to: corner[i], n: i, g: tiles4, m: teal })), ...spots(s3, 3).map((from, i) => ({ from, to: round[i], n: i + 17, g: tiles3, m: pink }))].map((x) => { const o = move(soft(`tile${x.n}`, 0.88, 0.88, 0.3, x.m, x.from.clone(), 0.07)); x.g.add(o); return { ...x, o }; }), turn = s5.rotation.z;
    films.push((t) => fly.forEach((x) => { const a = 0.05 + x.n * 0.0165, k = ease(t, a, a + 0.12) - ease(t, 0.84 + x.n * 0.0015, 0.94 + x.n * 0.0015); x.o.position.lerpVectors(x.from, x.to, k); x.o.position.z += 1.9 * Math.sin(PI * k); x.o.rotation.z = turn * k; }));
    kind.add(write('n9', '9', 0.95, pink, V(3.75, -1.6, 0.16), true, 1.7), write('n16', '16', 0.95, teal, V(-2.1, 4.85, 0.16), true, 1.7), write('n25', '25', 0.95, plum, V(1.0, 6.15, 0.16), true, 1.7));
  }

  // A ladder of 5 against a wall of 4, with its foot 3 away.
  {
    const kind = group('ladderscene'); kind.position.set(-0.05, -2.1, 0); kind.rotation.y = -0.38; scene.add(kind);
    const wall = paint('#f0e4d2', 0.85), dark = paint('#c9785a', 0.8), wood = paint('#a9713f', 0.7), glass = paint('#8ec9e8', 0.2), frame = paint('#3d6ea5', 0.5), D = 2.2, Z = -0.35;
    kind.add(group('house', soft('walls', 3.2, 4, D, wall, V(-1.6, 2, Z), 0.05), one('bands', [soft('plinth', 3.3, 0.35, D + 0.1, dark, V(-1.65, 0.175, Z), 0.04), soft('top_f', 3.2, 0.22, 0.06, dark, V(-1.6, 3.1, Z + D / 2), 0.02), soft('top_b', 3.2, 0.22, 0.06, dark, V(-1.6, 3.1, Z - D / 2), 0.02)]), one('frames', [soft('door_f', 0.95, 1.75, 0.08, frame, V(-2.35, 1.2, Z + D / 2 + 0.01), 0.03), soft('win_f', 1.0, 1.0, 0.08, frame, V(-1.2, 1.75, Z + D / 2 + 0.01), 0.03)]), soft('door', 0.75, 1.62, 0.1, wood, V(-2.35, 1.16, Z + D / 2 + 0.02), 0.03), one('panes', [-1, 1].flatMap((x) => [-1, 1].map((y) => soft('pane', 0.38, 0.38, 0.1, glass, V(-1.2 + x * 0.22, 1.75 + y * 0.22, Z + D / 2 + 0.02), 0.02))))));
    kind.add(group('floor', mesh('grass', new THREE.CylinderGeometry(3.75, 3.85, 0.25, 72), paint('#86b556', 0.95), V(-0.1, -0.13, 0)), mesh('path', new THREE.CylinderGeometry(3.6, 3.6, 0.02, 72), paint('#9cc668', 0.95), V(-0.1, 0, 0))));
    // A kite on the roof, the reason for the ladder.
    const kite = one('kite', [plate('k', [[0, -0.55], [0.42, 0.1], [0, 0.5], [-0.42, 0.1]], 0.05, paint('#e5396d', 0.5), V(), 0.015)]); kite.position.set(-0.95, 4.62, 0.1); kite.rotation.set(-0.2, 0.3, 0.3); const tail = one('tail', [0, 1, 2].map((i) => ball('t', 0.07, paint('#2f7fd6', 0.5), V(-1.3 - i * 0.17, 4.2 - i * 0.06, 0.16), 12))); kind.add(group('toy', kite, tail));
    const foot = V(3, 0, 0), top = V(0, 4, 0), dir = top.clone().sub(foot).normalize(), out = V(0.8, 0.6, 0), rail = (z: number) => stick('rail', foot.clone().addScaledVector(dir, 0.02).add(V(0, 0, z)), top.clone().addScaledVector(dir, 0.18).add(V(0, 0, z)), 0.065, wood);
    kind.add(group('ladder', one('ladder_all', [rail(-0.42), rail(0.42), ...Array.from({ length: 12 }, (_, i) => { const p = foot.clone().addScaledVector(dir, 0.35 + i * 0.4); return stick('rung', p.clone().setZ(-0.42), p.clone().setZ(0.42), 0.045, wood); })])));
    const rod = (name: string, a: THREE.Vector3, b: THREE.Vector3, m: THREE.Material) => { const d = b.clone().sub(a).normalize(), p = a.clone().addScaledVector(d, 0.09), q = b.clone().addScaledVector(d, -0.09), c = a.clone().lerp(b, 0.5), x = one(name, [stick('s', p, q, 0.075, m), ball('a', 0.075, m, p, 14), ball('b', 0.075, m, q, 14)]); x.geometry.translate(-c.x, -c.y, -c.z); x.position.copy(c); return move(x); };
    const F = 0.85, ground = [0, 1, 2].map((i) => rod(`g${i}`, V(i, 0.09, F), V(i + 1, 0.09, F), pink)), high = [0, 1, 2, 3].map((i) => rod(`h${i}`, V(0.09, i, 0.68), V(0.09, i + 1, 0.68), teal)), lean = [0, 1, 2, 3, 4].map((i) => rod(`l${i}`, foot.clone().addScaledVector(dir, i).addScaledVector(out, 0.1).setZ(0.6), foot.clone().addScaledVector(dir, i + 1).addScaledVector(out, 0.1).setZ(0.6), plum));
    const n3 = write('n3_b', '3', 0.62, pink, V(1.5, 0.6, 0.85)), n4 = write('n4_b', '4', 0.62, teal, V(-0.42, 2.75, Z + D / 2 + 0.06)), ask = move(write('ask', '?', 0.75, plum, V(2.7, 2.75, 0), true)), five = move(write('n5_b', '5', 0.75, plum, V(2.7, 2.75, 0), true));
    kind.add(group('side3_b', ...ground, n3), group('side4_b', ...high, n4), group('side5_b', ...lean, ask, five)); kind.add(group('angle_b', one('right_b', [stick('r1', V(0.5, 0.05, 0.68), V(0.5, 0.5, 0.68), 0.035, ink), stick('r2', V(0.05, 0.5, 0.68), V(0.5, 0.5, 0.68), 0.035, ink), ball('r3', 0.035, ink, V(0.5, 0.5, 0.68), 12)])));
    n3.rotation.y = 0.38;
    films.push((t) => { const end = 1 - ease(t, 0.93, 0.985), back = ease(t, 0.95, 1); ground.forEach((o, i) => big(o, Math.max(t === 0 ? 1 : 1 - ease(t, 0, 0.03), back, ease(t, 0.06 + i * 0.05, 0.1 + i * 0.05)))); high.forEach((o, i) => big(o, Math.max(t === 0 ? 1 : 1 - ease(t, 0, 0.03), back, ease(t, 0.25 + i * 0.05, 0.29 + i * 0.05)))); const known = ease(t, 0.5, 0.55) * end; big(five, known); big(ask, 1 - known); lean.forEach((o, i) => big(o, ease(t, 0.55 + i * 0.05, 0.59 + i * 0.05) * end)); });
  }

  // Four triangles in a frame of 7 by 7. What they leave free is 25 at first, and 9 and 16 after they have moved.
  {
    const kind = group('proof'); kind.position.set(-3.5, -3.5, 0); scene.add(kind); const edge = paint('#33456b', 0.5);
    kind.add(group('frame', soft('frame_back', 7.3, 7.3, 0.12, paint('#8fa3c2', 0.8), V(3.5, 3.5, -0.08), 0.05), one('frame_rim', [[3.5, 7.13, 0], [3.5, -0.13, 0], [7.13, 3.5, 1], [-0.13, 3.5, 1]].map(([x, y, u]) => soft('rim', u ? 0.24 : 7.5, u ? 7.5 : 0.24, 0.55, edge, V(x, y, 0.13), 0.08)))));
    const floor = (name: string, n: number, color: string, at: THREE.Vector3, turn: number, text: string) => { const m = paint(color, 0.6), g = group(name, one(`${name}_t`, Array.from({ length: n * n }, (_, i) => soft('t', 0.95, 0.95, 0.06, m, V((i % n) - n / 2 + 0.5, Math.floor(i / n) - n / 2 + 0.5, 0), 0.02, 2)))); const w = write(`${name}_n`, text, n * 0.24, paint('#ffffff', 0.5), V(0, 0, 0.07)); w.rotation.z = -turn; g.add(w); g.position.copy(at); g.rotation.z = turn; return move(g); };
    const c = floor('hole25', 5, PLUM, V(3.5, 3.5, 0.03), Math.atan2(4, -3) - PI / 2, '25'), a = floor('hole9', 3, PINK, V(1.5, 5.5, 0.03), 0, '9'), b = floor('hole16', 4, TEAL, V(5, 2, 0.03), 0, '16'); kind.add(group('holes', a, b), group('hole', c));
    const shapes: [number[][], number, number][] = [[[[0, 0], [3, 0], [0, 4]], 0, 0], [[[7, 0], [7, 3], [3, 0]], 0, 4], [[[7, 7], [4, 7], [7, 3]], -4, -3], [[[0, 7], [0, 4], [4, 7]], 3, 0]];
    const four = shapes.map(([p, x, y], i) => { const mid = V((p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3), inner = p.map(([u, v]) => V(u, v).lerp(mid, 0.12)), bar = (s: string, a: THREE.Vector3, b: THREE.Vector3, m: THREE.Material) => one(`${s}_${i}`, [stick('s', a.clone().setZ(0.4), b.clone().setZ(0.4), 0.06, m), ball('a', 0.06, m, a.clone().setZ(0.4), 12), ball('b', 0.06, m, b.clone().setZ(0.4), 12)]); return { o: move(group(`tri${i}`, plate(`tri_body${i}`, p, 0.34, cream, V(0, 0, 0.06), 0.035), bar('p3', inner[0], inner[1], pink), bar('p4', inner[0], inner[2], teal), bar('p5', inner[1], inner[2], plum))), x, y }; }); kind.add(group('triangles', ...four.map((f) => f.o)));
    const when = [[0, 0, 0, 0], [0.31, 0.39, 0.76, 0.83], [0.08, 0.19, 0.89, 0.97], [0.2, 0.3, 0.83, 0.9]];
    films.push((t) => { four.forEach((f, i) => { const k = i ? ease(t, when[i][0], when[i][1]) - ease(t, when[i][2], when[i][3]) : 0; f.o.position.set(f.x * k, f.y * k, 0); }); const gone = ease(t, 0.04, 0.08) - ease(t, 0.97, 1), two = ease(t, 0.39, 0.44) - ease(t, 0.72, 0.76); big(c, 1 - gone); big(a, two); big(b, two); });
  }
  return { scene, animations: [record('Show', 16, 160, moving, (t) => films.forEach((f) => f(t)))] };
};
