/** The circle three times: with its centre, radius and diameter; as two wheels that each roll once and lay their edge down as a line of 3.14 of their own diameters; and cut into 24 thin pieces that make an almost straight-sided rectangle. */
import * as THREE from 'three';
import { card, ease, one, plate, soft, write } from './glyphs.ts';
import { record } from './record.ts';
import { ball, group, mesh, paint, stick, V } from './shapes.ts';

const TINY = 0.001, PI = Math.PI, PINK = '#e5396d', TEAL = '#0f9a86', PLUM = '#6d4bd1';
export default () => {
  const scene = new THREE.Group(), pink = paint(PINK, 0.4), teal = paint(TEAL, 0.4), plum = paint(PLUM, 0.4), ink = paint('#22304f', 0.5), sky = paint('#a9d6f5', 0.6), moving: THREE.Object3D[] = [], films: ((t: number) => void)[] = [];
  const big = (o: THREE.Object3D, k: number) => o.scale.setScalar(Math.max(TINY, k)), move = <T extends THREE.Object3D>(o: T) => { moving.push(o); return o; }, coin = (name: string, r: number, deep: number, m: THREE.Material, at = V()) => { const x = mesh(name, new THREE.CylinderGeometry(r, r, deep, 96), m, at); x.rotation.x = PI / 2; return x; };
  const rod = (name: string, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => one(name, [stick('s', a, b, r, m), ball('a', r, m, a, 16), ball('b', r, m, b, 16)]);

  // The radius goes round like a pair of compasses and draws the edge. Then a second one swings over: two of them are the diameter.
  {
    const kind = group('disc'), R = 2, Z = 0.2, START = 0.95, N = 72; scene.add(kind);
    kind.add(group('area_c', coin('face', R, 0.24, sky)));
    const rim = Array.from({ length: N }, (_, i) => { const a = START + ((i + 0.5) / N) * 2 * PI, o = move(mesh(`edge${i}`, new THREE.TorusGeometry(R, 0.1, 12, 3, (2 * PI) / N + 0.012), teal)); o.geometry.rotateZ(-PI / N - 0.006); o.geometry.translate(-R, 0, 0); o.position.set(R * Math.cos(a), R * Math.sin(a), 0.06); o.rotation.z = a; return o; }); kind.add(group('rim_c', ...rim));
    const long = group('diameter_c', rod('d_rod', V(-R + 0.06, 0, Z), V(R - 0.06, 0, Z), 0.075, plum), write('d', 'd', 0.52, plum, V(-0.95, -0.42, Z)));
    const arm = move(group('arm', rod('r_rod', V(0, 0, 0), V(R - 0.05, 0, 0), 0.085, pink))), twin = move(group('twin', rod('r_rod2', V(0, 0, 0), V(R - 0.05, 0, 0), 0.085, pink))), r = move(write('r', 'r', 0.42, pink)), r2 = move(write('r2', 'r', 0.42, pink)); arm.position.z = twin.position.z = Z + 0.1;
    kind.add(long, group('radius_c', arm, twin, r, r2), group('centre_c', ball('dot', 0.15, ink, V(0, 0, Z + 0.08))));
    const beside = (o: THREE.Object3D, a: number) => o.position.set(1.1 * Math.cos(a) - 0.33 * Math.sin(a), 1.1 * Math.sin(a) + 0.33 * Math.cos(a), Z + 0.1);
    films.push((t) => {
      const round = ease(t, 0.06, 0.52), down = ease(t, 0.56, 0.62) - ease(t, 0.92, 0.98), a = START + 2 * PI * round - START * down, over = ease(t, 0.66, 0.76), show = ease(t, 0.64, 0.66) - ease(t, 0.89, 0.92); arm.rotation.z = a; beside(r, a); twin.rotation.z = PI * over; big(twin, show); beside(r2, PI * over); r2.position.y = 0.33 + 1.1 * Math.sin(PI * over); big(r2, show);
      rim.forEach((o, i) => big(o, Math.max(1 - ease(t, 0, 0.04), round >= 0.9999 ? 1 : Math.min(1, Math.max(0, (round * N - i) * 1.5)))));
    });
  }

  // Two wheels of different size. The edge comes off as they roll and stays on the ground, so its length can be compared with the blocks, each one diameter long.
  {
    const kind = group('wheels'); kind.position.set(-3.4, -1.9, 0); scene.add(kind); const wood = paint('#b9783f', 0.65), dark = paint('#8a5228', 0.7), stone = paint('#a9cdea', 0.75), N = 48, D = 0.42, T = 0.05, step = (w: number, h: number, y: number, z: number, d: number) => soft('step', w, h, d, stone, V(3.4, y, z), 0.07);
    kind.add(group('steps', one('steps_all', [step(7.6, 0.5, -0.27, 0.45, 1.0), step(7.6, 2.03, 0.495, -0.65, 1.2)])));
    const wheels = group('wheel_all'), edges = group('rim_w'), marks = group('diameter_w'), spokes = group('radius_w'); kind.add(wheels, edges, marks, spokes);
    for (const [n, R, y0, z] of [['big', 1, 1.53, -0.45], ['small', 0.5, 0, 0.55]] as [string, number, number, number][]) {
      const s = R, inner = R - T, w = move(group(`wheel_${n}`)), arm = move(group(`spoke_${n}`)), ring = new THREE.LatheGeometry([[inner - 0.17 * s, -D / 2], [inner, -D / 2], [inner, D / 2], [inner - 0.17 * s, D / 2], [inner - 0.17 * s, -D / 2]].map(([x, y]) => new THREE.Vector2(x, y)), 72); ring.rotateX(PI / 2); ring.computeVertexNormals();
      w.add(mesh(`felly_${n}`, ring.toNonIndexed(), wood), one(`arms_${n}`, Array.from({ length: 7 }, (_, i) => { const a = -PI / 2 + ((i + 1) / 8) * 2 * PI; return stick('a', V(0, 0, 0), V(Math.cos(a) * (inner - 0.1 * s), Math.sin(a) * (inner - 0.1 * s), 0), 0.06 * s, dark); })), one(`hub_${n}`, [coin('h', 0.2 * s, D * 1.1, dark), coin('h2', 0.09 * s, D * 1.25, wood)])); for (const m of w.children) (m as THREE.Mesh).geometry.computeVertexNormals();
      arm.add(one(`arm_${n}`, [stick('a', V(0, 0, D * 0.35), V(0, -inner + 0.02, D * 0.35), 0.065 * s, pink)])); wheels.add(w); spokes.add(arm);
      const list = Array.from({ length: N }, (_, i) => { const o = move(soft(`band_${n}${i}`, (2 * PI * R) / N + 0.012, T, D * 0.98, teal, V(), 0.015, 1)); edges.add(o); return o; }), front = z + (n === 'big' ? 0.4 : 0.4) + 0.02, high = n === 'big' ? 0.42 : 0.3, d = 2 * R;
      // Blocks on the front of the step: 1, 2, 3 whole diameters and the little rest.
      [0, 1, 2, 3].forEach((i) => { const long = i < 3 ? d : d * (PI - 3), m = i === 3 ? paint('#f0a21c', 0.5) : i % 2 ? paint('#a48ff0', 0.5) : plum, x = i * d + long / 2; marks.add(soft(`d_${n}${i}`, long - 0.02, high, 0.08, m, V(x, y0 - 0.05 - high / 2 - T / 2, front), 0.02)); if (i < 3) marks.add(write(`d_${n}${i}_n`, String(i + 1), high * 0.6, paint('#ffffff', 0.5), V(x, y0 - 0.05 - high / 2 - T / 2, front + 0.06))); });
      const end = PI * d; marks.add(write(`d_${n}_end`, '3.14', n === 'big' ? 0.3 : 0.3, ink, V(end + (n === 'big' ? 0.45 : 0.46), y0 - 0.05 - high / 2, front + 0.03)));
      films.push((t) => { const turn = 2 * PI * (ease(t, 0.06, 0.56) - ease(t, 0.8, 0.98)), x = R * turn; for (const o of [w, arm]) { o.position.set(x, y0 + R, z); o.rotation.z = -turn; } list.forEach((o, i) => { const a = ((i + 0.5) / N) * 2 * PI, left = a - turn; if (left <= 0) { o.position.set(R * a, y0 + T / 2 - 0.02, z); o.rotation.z = 0; } else { o.position.set(x + (R - T / 2) * Math.sin(left), y0 + R - (R - T / 2) * Math.cos(left), z); o.rotation.z = left; } }); });
    }
    kind.add(write('pi_w', 'π = 3.14...', 0.5, ink, V(5.3, 0.45, 0.02)));
  }

  // Every other piece is turned over. Half of the edge lies on top and half below, so the length is half the edge, pi times r, and the height is r.
  {
    const kind = group('cutting'), R = 1.6, N = 24, half = PI / N, up = V(0, 1.42, 0), low = -1.55; scene.add(kind); const wedge = new THREE.Shape(); wedge.moveTo(0, 0); wedge.absarc(0, 0, R - 0.03, PI / 2 - half * 0.97, PI / 2 + half * 0.97, false); wedge.lineTo(0, 0);
    const pale = paint('#3a4f7d', 0.7), blue = paint('#2f7fd6', 0.45), light = paint('#8cc4f3', 0.45), c = 2 * R * Math.sin(half), long = PI * R;
    kind.add(coin('place', R + 0.09, 0.08, pale, up.clone().setZ(-0.06)));
    kind.add(group('tray', plate('tray_floor', card(long + 0.62, R + 0.2, 0.09), 0.09, pale, V(0, low, -0.1), 0.02), rod('line_w', V(-long / 2, low - R / 2 - 0.27, 0.05), V(long / 2, low - R / 2 - 0.27, 0.05), 0.05, teal), write('pi_r', 'π r', 0.4, teal, V(0, low - R / 2 - 0.66, 0.05))));
    const side = long / 2 + 0.5; kind.add(group('radius_s', rod('line_h', V(-side, low - R / 2, 0.05), V(-side, low + R / 2, 0.05), 0.05, pink), write('r_s', 'r', 0.36, pink, V(-side - 0.3, low, 0.05)), rod('line_r', up.clone().add(V(0, 0, 0.3)), up.clone().add(V(R * Math.cos(half), R * Math.sin(half), 0.3)), 0.05, pink), write('r_s2', 'r', 0.36, pink, up.clone().add(V(R + 0.36, 0.1, 0.1)))));
    const parts = group('sectors'); kind.add(parts);
    for (let i = 0; i < N; i++) {
      const g = move(group(`cut${i}`, plate(`wedge${i}`, wedge, 0.24, i < N / 2 ? blue : light, V(), 0.012), one(`arc${i}`, [mesh('arc', new THREE.TorusGeometry(R - 0.02, 0.055, 10, 8, half * 1.94), teal, V(0, 0, 0.12))]))); g.children[1].rotation.z = PI / 2 - half * 0.97; parts.add(g);
      // From the upper half, left to right, point down; from the lower half, point up.
      const over = i < N / 2, turn = over ? PI / 2 - (2 * i + 1) * half : -PI / 2 - (2 * i + 1 - N) * half, n = over ? i : N - 1 - i, to = V((n - (N / 2 - 1) / 2) * c + (over ? -c / 4 : c / 4), low + (over ? -R / 2 : R / 2), 0), last = over ? 0 : -PI, order = n / (N / 2) + (over ? 0 : 0.04);
      films.push((t) => { const a = 0.06 + order * 0.26, k = ease(t, a, a + 0.16) - ease(t, 0.8 + order * 0.05, 0.92 + order * 0.05); g.position.lerpVectors(up, to, k); g.position.z = 0.9 * Math.sin(PI * k) + 0.02; g.rotation.z = turn + (last - turn) * k; });
    }
  }
  return { scene, animations: [record('Show', 14, 168, moving, (t) => films.forEach((f) => f(t)))] };
};
