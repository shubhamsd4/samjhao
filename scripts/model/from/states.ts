/** The same particles as a solid, a liquid and a gas, in a glass box. */
import * as THREE from 'three';
import { record } from './record.ts';
import { ball, dice, group, paint, stick, V } from './shapes.ts';

export default () => {
  const scene = new THREE.Group(), roll = dice(5), W = 1, H = 1.15, D = 0.7, r = 0.115, edge = paint('#5b7486', 0.4), corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => V(x * W, y * H, z * D))));
  scene.add(group('box', ...corners.flatMap((a, i) => corners.slice(i + 1).filter((b) => [a.x !== b.x, a.y !== b.y, a.z !== b.z].filter(Boolean).length === 1).map((b, j) => stick(`edge${i}_${j}`, a, b, 0.018, edge))), ...corners.map((c, i) => ball(`corner${i}`, 0.018, edge, c, 12))));
  const blue = paint('#2f7fd6', 0.3), all = Array.from({ length: 48 }, (_, i) => ({ o: ball(`dot${i}`, r, blue, V(), 20), i, x: i % 4, z: Math.floor(i / 4) % 3, y: Math.floor(i / 12), a: roll(), b: roll(), c: roll(), k: [1 + Math.floor(roll() * 3), 1 + Math.floor(roll() * 3), 1 + Math.floor(roll() * 3)] }));
  scene.add(group('particles', ...all.map((x) => x.o))); const S = Math.sin, T = Math.PI * 2, floor = -H + r + 0.02, step = r * 2.02, bounce = (t: number) => 1 - 4 * Math.abs((((t % 1) + 1) % 1) - 0.5), row = (x: (typeof all)[0]) => V((x.x - 1.5) * step, floor + x.y * step, (x.z - 1) * step);
  const solid = (t: number, much = 0.022) => all.forEach((x) => x.o.position.copy(row(x)).add(V(S(T * (t * 9 + x.a)), S(T * (t * 11 + x.b)), S(T * (t * 10 + x.c))).multiplyScalar(much)));
  // They stay close together and on the floor, but wander past each other.
  const liquid = (t: number) => all.forEach((x) => { const u = ((x.i * 0.618) % 1) * 2 - 1, v = ((x.i * 0.382 + x.a * 0.1) % 1) * 2 - 1, w = Math.floor(x.i / 16); x.o.position.set(THREE.MathUtils.clamp(u * 0.86 + 0.3 * S(T * (t * x.k[0] + x.a)), -W + r, W - r), floor + 0.02 + w * r * 1.95 + 0.07 * (1 + S(T * (t * x.k[1] * 2 + x.b))), THREE.MathUtils.clamp(v * 0.55 + 0.22 * S(T * (t * x.k[2] + x.c)), -D + r, D - r)); });
  const gas = (t: number) => all.forEach((x) => x.o.position.set(bounce(t * x.k[0] * 2 + x.a) * (W - r), bounce(t * x.k[1] * 2 + x.b) * (H - r), bounce(t * x.k[2] * 2 + x.c) * (D - r)));
  const o = all.map((x) => x.o), animations = [record('Solid', 4, 160, o, (t) => solid(t)), record('Liquid', 12, 96, o, liquid), record('Gas', 10, 160, o, gas)]; solid(0, 0); return { scene, animations };
};
