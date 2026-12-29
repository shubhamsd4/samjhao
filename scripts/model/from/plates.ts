/** Two plates of the Earth's crust on the hot mantle, and the ways they move: against each other, one under the other, apart, and past each other. */
import * as THREE from 'three';
import { record } from './record.ts';
import { ball, dice, group, hold, mesh, paint, stick, V } from './shapes.ts';

const TINY = 0.001, Z = 0.9, THICK = 0.36;
/** Forward most of the time, a short stop, and quickly back to the beginning. */
const there = (t: number) => (t < 0.82 ? t / 0.82 : t < 0.94 ? 1 : 1 - (t - 0.94) / 0.06);
export default () => {
  const scene = new THREE.Group(), box = (n: string, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z = 0) => mesh(n, new THREE.BoxGeometry(w, h, d), m, V(x, y, z)), hot = paint('#ff7a1a', 0.5, { emissive: '#ff4d00', emissiveIntensity: 0.7 }), roll = dice(9);
  const land = (k: string, s: number, z: number, rock: string, grass: string) => group(`${k}plate`, box(`${k}_low`, 2.4, THICK * 0.5, z * 2, paint(rock, 0.95), s * 1.2, -THICK * 0.75), box(`${k}_high`, 2.4, THICK * 0.38, z * 2, paint('#a98362', 0.95), s * 1.2, -THICK * 0.31), box(`${k}_grass`, 2.4, THICK * 0.12, z * 2, paint(grass, 0.95), s * 1.2, -THICK * 0.06), box(`${k}_road`, 2.4, 0.012, 0.16, paint('#3d4148', 0.8), s * 1.2, 0.006, 0.35), ...Array.from({ length: 6 }, (_, i) => box(`${k}_dash${i}`, 0.16, 0.004, 0.02, paint('#ffffff', 0.8), s * (0.2 + i * 0.4), 0.014, 0.35)));
  const left = land('left', -1, Z, '#7b5b45', '#7fa650'), right = land('right', 1, Z - 0.004, '#6a5148', '#98b560'); scene.add(left, right);
  scene.add(group('mantle', box('mantle_top', 5.2, 0.45, Z * 2, paint('#d9531e', 0.85), 0, -THICK - 0.23), box('mantle_low', 5.2, 0.5, Z * 2, paint('#b83a1a', 0.85), 0, -THICK - 0.705)));
  const hills = Array.from({ length: 9 }, (_, i) => { const h = 0.62 + 0.4 * roll(), r = 0.36 + roll() * 0.1, x = (roll() - 0.5) * 0.5, z = -0.78 + (i / 8) * 1.56, cut = Math.min(r, Z - Math.abs(z) + 0.12); return group(`hill${i}`, mesh(`hill${i}_rock`, new THREE.ConeGeometry(cut, h, 7), paint(i % 2 ? '#8a7565' : '#776355', 0.95), V(x, h / 2, z)), mesh(`hill${i}_snow`, new THREE.ConeGeometry(cut * 0.36, h * 0.34, 7), paint('#ffffff', 0.7), V(x, h * 0.835, z))); });
  const mountains = group('mountains', ...hills); mountains.scale.setScalar(TINY); scene.add(mountains);
  // The sea floor: a flat piece, and a piece that goes down from the edge of the land and gets longer.
  const floor = paint('#4a5568', 0.85), flat = box('ocean_flat', 2.6, 0.22, Z * 2 - 0.02, floor, 1.35, -0.25), down = group('ocean_down', box('ocean_slab', 1.5, 0.22, Z * 2 + 0.05, floor, -0.75, 0)); down.position.set(0.06, -0.25, 0); down.rotation.z = 0.62; const ocean = group('oceanplate', flat, down); ocean.scale.setScalar(TINY); scene.add(ocean);
  const sea = group('sea', box('water', 2.38, 0.11, Z * 2 - 0.03, paint('#2f8fd0', 0.2, { transparent: true, opacity: 0.6, depthWrite: false }), 1.2, -0.08)); sea.scale.setScalar(TINY); scene.add(sea);
  const cone = (i: number, z: number) => mesh(`volcano${i}`, new THREE.CylinderGeometry(0.07, 0.3, 0.45, 20), paint('#5b4a44', 0.95), V(-0.85, 0.22, z)), smoke = [0, 1].flatMap((i) => Array.from({ length: 4 }, (_, k) => ({ o: ball(`smoke${i}_${k}`, 0.1, paint('#8b8784', 1), V(), 12), z: i ? 0.45 : -0.4, k: k / 4 }))), volcanoes = group('volcanoes', cone(0, -0.4), cone(1, 0.45), stick('feeder', V(-0.85, -0.95, Z + 0.005), V(-0.85, -0.02, Z + 0.005), 0.05, hot), ...smoke.map((x) => x.o)); volcanoes.scale.setScalar(TINY); scene.add(volcanoes);
  const fresh = group('fresh', box('fresh_magma', 1, THICK - 0.05, Z * 2 - 0.01, hot, 0, -THICK / 2 - 0.03)); fresh.scale.setScalar(TINY); scene.add(group('newcrust', fresh));
  const S = 9, show = (c: THREE.AnimationClip, ...list: THREE.Object3D[]) => { for (const o of list) { const s = o.scale.clone(); o.scale.setScalar(1); c.tracks.push(hold(o, 'scale', S)); o.scale.copy(s); } return c; }, both = [left, right];
  const collide = record('Collide', S, 72, [...both, mountains], (t) => { const u = there(t); left.position.x = 0.32 * u; right.position.x = -0.32 * u; mountains.scale.set(0.8 + 0.2 * u, 0.3 + 0.7 * u, 1); }); left.position.x = right.position.x = 0; mountains.scale.setScalar(TINY);
  const puffs = (t: number) => { for (const x of smoke) { const u = (t * 4 + x.k) % 1; x.o.position.set(-0.85 + 0.15 * u, 0.48 + 0.5 * u, x.z); x.o.scale.setScalar(Math.max(TINY, Math.min(1, u * 5, (1 - u) * 4) * (0.6 + u))); } };
  const under = show(record('Subduct', S, 108, [flat, down, ...smoke.map((x) => x.o)], (t) => { const u = there(t); flat.position.x = 1.35 - 0.3 * u; down.scale.x = 0.65 + 0.35 * u; puffs(t); }), ocean, sea, volcanoes); right.scale.setScalar(TINY); under.tracks.push(hold(right, 'scale', S)); right.scale.setScalar(1);
  const apart = record('Apart', S, 72, [...both, fresh], (t) => { const w = 0.14 + 0.62 * there(t); left.position.x = -w / 2; right.position.x = w / 2; fresh.scale.set(w, 1, 1); }); left.position.x = right.position.x = 0; fresh.scale.setScalar(TINY);
  // They stick, and then jump: each jump is an earthquake.
  const jump = (u: number) => [0.28, 0.58, 0.88].reduce((s, a) => s + THREE.MathUtils.smoothstep(u, a, a + 0.035) / 3, 0), slide = record('Slide', S, 216, both, (t) => { const u = jump(there(t)); left.position.z = 0.42 * u; right.position.z = -0.42 * u; }); left.position.z = right.position.z = 0;
  return { scene, animations: [collide, under, apart, slide] };
};
