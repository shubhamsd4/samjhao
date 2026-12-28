/** A volcano with a quarter cut out of it, so that both the mountain and its inside can be seen. In "Erupt" magma rises, lava runs down and ash goes up. */
import * as THREE from 'three';
import { record } from './record.ts';
import { ball, dice, group, hold, mesh, paint, stick, V } from './shapes.ts';

const PI = Math.PI, H = 1.5, R = 1.8, TOP = 0.26, LAND = 2.3, DEEP = -1.5, TINY = 0.001;
export default () => {
  const scene = new THREE.Group(), roll = dice(3), two = { side: THREE.DoubleSide }, v = (a: number[][]) => a.map(([x, y]) => new THREE.Vector2(x, y)), hot = paint('#ff6a13', 0.5, { emissive: '#ff4a00', emissiveIntensity: 0.75 }), bright = paint('#ffd23c', 0.5, { emissive: '#ffb000', emissiveIntensity: 0.9 });
  /** Turned round the middle, without the quarter that faces the learner. */
  const turned = (name: string, p: number[][], color: string) => mesh(name, new THREE.LatheGeometry(v(p), 72, PI / 2, PI * 1.5), paint(color, 0.9, two));
  /** A flat shape on both faces of the cut. */
  const face = (name: string, p: number[][], color: string, lift: number) => [0, 1].map((k) => { const m = mesh(`${name}${k}`, new THREE.ShapeGeometry(new THREE.Shape(v(p))), paint(color, 0.95, two)); if (k) { m.rotation.y = -PI / 2; m.position.x = lift; } else m.position.z = lift; return m; });
  const slope = (x: number) => H * (1 - (x - TOP) / (R - TOP));
  scene.add(group('crust', turned('wall', [[LAND, DEEP], [LAND, 0]], '#7a5a42'), turned('floor', [[0.001, DEEP], [LAND, DEEP]], '#5d4433'), turned('grass', [[R - 0.05, 0], [LAND, 0]], '#7fa650'), ...[['#5f4636', DEEP, -1], ['#80604a', -1, -0.5], ['#a07c5c', -0.5, 0]].flatMap(([c, a, b], i) => face(`rock${i}_`, [[0, +a], [LAND, +a], [LAND, +b], [0, +b]], String(c), 0.001))));
  // Every eruption left a coat of ash and lava on the mountain.
  const coats = Array.from({ length: 6 }, (_, i) => { const s = 1 - i * 0.15; return face(`coat${i}_`, [[0, 0], [R * s, 0], [TOP * s + 0.03, H * s - 0.02], [0, H * s - 0.16]], i % 2 ? '#8d8078' : '#5b4a44', 0.002 + i * 0.001); });
  scene.add(group('layers', ...coats.flat())); scene.add(turned('cone', [[R, 0], [(R + TOP) / 2 + 0.02, H * 0.47], [TOP, H]], '#6f5b50'));
  scene.add(turned('crater', [[TOP, H], [TOP - 0.03, H + 0.015], [0.13, H - 0.17], [0.11, H - 0.2]], '#3a2c28'));
  const room = ball('chamber_ball', 1, hot, V(0, -1, 0), 40); room.scale.set(0.8, 0.36, 0.8); scene.add(group('chamber', room));
  const from = V(0, 0.42, 0), side = V(0.8, slope(0.8) + 0.02, 0); scene.add(stick('vent', V(0, -0.8, 0), V(0, H - 0.18, 0), 0.105, paint('#8f2d12', 0.7)), group('sidevent', stick('side_pipe', from, side, 0.05, paint('#8f2d12', 0.7)), mesh('side_cone', new THREE.CylinderGeometry(0.06, 0.2, 0.2, 24), paint('#4c3b35', 0.9), side.clone().add(V(0.03, 0, 0)))));
  const column = stick('column', V(0, -0.8, 0), V(0, H - 0.1, 0), 0.112, hot); column.scale.setScalar(TINY); const rising = Array.from({ length: 6 }, (_, i) => ball(`rise${i}`, 0.085, bright, V(0, -0.7, 0), 16)); for (const o of rising) o.scale.setScalar(TINY); scene.add(group('magma', column, ...rising));
  // Streams beside the cut, where the learner can see them.
  const angles = [-0.35, -1.0, PI / 2 + 0.35, PI / 2 + 1.0], point = (a: number, s: number, up = 0.03) => { const x = TOP + (R + 0.22 - TOP) * s, y = x < R ? slope(x) + 0.05 * Math.sin(PI * s) * -0.4 : 0, w = a + 0.09 * Math.sin(s * 7 + a * 5); return V(Math.sin(w) * x, y + up, Math.cos(w) * x); };
  const streams = angles.map((a, i) => { const m = mesh(`stream${i}`, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, k) => point(a, k / 13, 0))), 60, 0.075, 10), hot); m.scale.setScalar(TINY); return m; }), drops = angles.flatMap((a, i) => Array.from({ length: 5 }, (_, k) => ({ o: ball(`drop${i}_${k}`, 0.062, bright, point(a, 0), 14), a, k: k / 5 }))); for (const d of drops) d.o.scale.setScalar(TINY); scene.add(group('lava', ...streams, ...drops.map((d) => d.o)));
  const ash = Array.from({ length: 22 }, (_, i) => ({ o: ball(`puff${i}`, 0.3, paint(['#8b8784', '#6f6b69', '#a5a09c'][i % 3], 1), V(0, H, 0), 16), k: i / 22, x: roll() - 0.5, z: roll() - 0.5, r: 0.8 + roll() * 0.5 })), puff = (p: (typeof ash)[0], u: number) => p.o.position.set(p.x * (0.15 + 1.5 * u * u) + 0.25 * u, H + 0.05 + 1.35 * u, p.z * (0.15 + 1.5 * u * u)); for (const p of ash) { puff(p, p.k); p.o.scale.setScalar(TINY); } scene.add(group('ash', ...ash.map((p) => p.o)));
  const S = 9, moving = [...rising, ...drops.map((d) => d.o), ...ash.map((p) => p.o)], grow = (u: number, a = 0.12) => Math.max(TINY, Math.min(1, u / a, (1 - u) / a));
  const film = record('Erupt', S, 108, moving, (t) => { rising.forEach((o, i) => { const u = (t * 3 + i / 6) % 1; o.position.set(0, -0.75 + u * (H + 0.6), 0); o.scale.set(grow(u) * 1.35, grow(u) * 1.7, grow(u) * 1.35); }); for (const d of drops) { const u = (t + d.k) % 1; d.o.position.copy(point(d.a, u, 0.03)); d.o.scale.setScalar(grow(u)); } for (const p of ash) { const u = (t * 2 + p.k) % 1; puff(p, u); p.o.scale.setScalar(Math.max(TINY, grow(u, 0.18) * (0.4 + 0.9 * u) * p.r)); } });
  for (const o of [column, ...streams]) { o.scale.setScalar(1); film.tracks.push(hold(o, 'scale', S)); o.scale.setScalar(TINY); }
  for (const p of ash) { puff(p, p.k); p.o.scale.setScalar(TINY); } for (const o of rising) { o.position.set(0, -0.7, 0); o.scale.setScalar(TINY); } for (const d of drops) d.o.scale.setScalar(TINY);
  return { scene, animations: [film] };
};
