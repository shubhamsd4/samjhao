/** The electric motor of https://github.com/RuHRabin/Science (MIT), Physics/electric-motor: its coil, split ring, brushes, magnets and forces. The battery with its wires, the letters and the rounded magnets are ours.
 *  The current runs into the left half of the ring, back along the left side of the coil and to the front along the right side. The field points from N (left) to S (right), so the right side is pushed up: F = I L x B. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gather, record } from './record.ts';
import { arrow, group, letters, mat, mesh, rod, tube, V } from './science.ts';

const HX = 0.95, HZ = 1.0, RING = 1.62;
export default async () => {
  const scene = new THREE.Group(), copper = mat('copper', '#d9803f', 0.28, 0.75), steel = mat('steel', '#c3cad3', 0.28, 0.85), brass = mat('brass', '#e8b64a', 0.25, 0.8), black = mat('carbon', '#2b2f36', 0.55), red = mat('red', '#d8382a', 0.35), blue = mat('blue', '#2a62d4', 0.35), grey = mat('stand', '#59636f', 0.5, 0.3);
  const solid = (name: string, to: THREE.Object3D, list: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...list); g.updateMatrixWorld(true); return group(name, to, ...gather([g])); };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r = 0.05) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m, V(x, y, z));
  for (const [name, m, x, letter, paper] of [['north', red, -1.78, 'N', '#d8382a'], ['south', blue, 1.78, 'S', '#2a62d4']] as const) {
    const sign = new THREE.MeshStandardMaterial({ name: `letter ${letter}`, map: letters(letter, '#ffffff', paper, 128, 128, 104), roughness: 0.35 });
    solid(name, scene, [box(0.7, 2.1, 2.2, m, x, 0, 0, 0.07), mesh(new THREE.PlaneGeometry(0.58, 0.58), sign, V(x, 0.45, 1.104)), mesh(new THREE.PlaneGeometry(0.58, 0.58).rotateX(-Math.PI / 2), sign, V(x, 1.054, 0.3))]);
  }
  solid('stand', scene, [box(4.3, 0.2, 4.05, grey, 0, -1.16, 0.85, 0.06), ...[-1.12, 1.98].flatMap((z) => [box(0.3, 1.06, 0.1, steel, 0, -0.54, z, 0.03), mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 32).rotateX(Math.PI / 2), steel, V(0, 0, z))])]);

  // Arrows of the field, from north to south.
  const pale = mat('field', '#5fb4f0', 0.5, 0, { transparent: true, opacity: 0.55 }), lines: THREE.Object3D[] = [];
  for (const y of [-0.7, -0.23, 0.23, 0.7]) for (const z of [-0.75, 0, 0.75]) { const a = arrow(0.022, pale, 2.72); a.position.set(0, y, z); lines.push(a); } solid('field', scene, lines);

  // What turns, round the z axis.
  const rotor = group('rotor', scene), wire: THREE.Object3D[] = [];
  for (let i = 0; i < 7; i++) { const o = (i - 3) * 0.058, a = HX - 0.014 * (i % 2), b = HZ - 0.014 * (i % 2), c = 0.12; wire.push(tube([[-a, -b + c], [-a, b - c], [-a + c, b], [a - c, b], [a, b - c], [a, -b + c], [a - c, -b], [-a + c, -b]].map(([x, z]) => V(x, o, z)), 0.03, copper, true, 110)); }
  for (const s of [-1, 1]) wire.push(tube([V(s * 0.16, 0, RING - 0.15), V(s * 0.2, 0, 1.3), V(s * 0.34, 0, 1.14), V(s * 0.42, 0, 0.99)], 0.032, copper, false, 24));
  solid('coil', rotor, wire); solid('axle', rotor, [mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.5, 24).rotateX(Math.PI / 2), steel, V(0, 0, 0.45))]);
  // Two half rings with a gap between them, thick enough to be seen from the end.
  const half = new THREE.Shape(), gap = 0.24; half.absarc(0, 0, 0.23, -Math.PI / 2 + gap, Math.PI / 2 - gap, false); half.absarc(0, 0, 0.13, Math.PI / 2 - gap * 1.6, -Math.PI / 2 + gap * 1.6, true); half.closePath();
  const ring = new THREE.ExtrudeGeometry(half, { depth: 0.4, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, RING - 0.2); solid('commutator', rotor, [mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.4, 32).rotateX(Math.PI / 2), black, V(0, 0, RING)), mesh(ring, brass), mesh(ring.clone().rotateZ(Math.PI), brass)]);

  // Brushes stand still and press on the ring.
  solid('brushes', scene, [-1, 1].flatMap((s) => [mesh(new RoundedBoxGeometry(0.2, 0.17, 0.24, 2, 0.02), black, V(s * 0.335, 0, RING)), mesh(new RoundedBoxGeometry(0.1, 0.24, 0.3, 2, 0.02), brass, V(s * 0.47, 0, RING)), rod(V(s * 0.47, -0.1, RING), V(s * 0.47, -1.08, RING), 0.03, steel)]));
  // + on the left, so the current comes into the left half of the ring.
  const by = -0.76, bz = 2.45, end = (s: number) => V(s * 0.8, by, bz), plus = (x: number, s: string, paper: string, ink: string) => mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshStandardMaterial({ name: `sign ${s}`, map: letters(s, ink, paper, 64, 64, 64), roughness: 0.4 }), V(x, by, bz + 0.302));
  solid('battery', scene, [mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.42, 40).rotateZ(Math.PI / 2), mat('battery plus', '#d98a35', 0.35, 0.3), V(-0.47, by, bz)), mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.94, 40).rotateZ(Math.PI / 2), mat('battery', '#23262c', 0.35), V(0.21, by, bz)), mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 24).rotateZ(Math.PI / 2), steel, V(-0.72, by, bz)), mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24).rotateZ(Math.PI / 2), steel, V(0.69, by, bz)), plus(-0.47, '+', '#d98a35', '#ffffff'), plus(0.42, '–', '#23262c', '#ffffff')]);
  solid('wires', scene, ([[-1, red], [1, black]] as const).map(([s, m]) => tube([end(s).setX(s * 0.7), V(s * 1.0, by, bz - 0.03), V(s * 1.12, by + 0.05, bz - 0.3), V(s * 1.0, -0.45, 1.85), V(s * 0.72, -0.05, RING + 0.03), V(s * 0.52, 0, RING)], 0.035, m, false, 60)));

  // Pushes on the two long sides, and the way of the current in them. While the gap of the ring passes the brushes there is no current: there the arrows are gone and change over.
  const pink = mat('force', '#ff3fa0', 0.45), yellow = mat('current', '#ffc400', 0.4), up = [1, -1].map((s) => { const a = arrow(0.062, pink, 0.85); a.rotation.z = (s * Math.PI) / 2; return { s, g: group(`force_${s > 0 ? 'right' : 'left'}`, scene, ...gather([wrap(a)])) }; }), flow = [1, -1].map((s) => { const a = arrow(0.05, yellow, 0.95); a.rotation.y = (-s * Math.PI) / 2; return { s, g: group(`current_${s > 0 ? 'right' : 'left'}`, scene, ...gather([wrap(a)])) }; });
  const TURN = Math.PI / 2;
  const set = (t: number) => {
    const th = t * Math.PI * 2 + TURN / 2, c = Math.cos(th), side = Math.sign(c) || 1, x = HX * Math.abs(c), y = HX * Math.sin(th) * side, on = Math.max(0.001, Math.min(1, (Math.abs(c) - 0.12) * 5)); rotor.rotation.z = th;
    for (const { s, g } of up) { g.position.set(s * x, s * y + s * 0.5, 0); g.scale.setScalar(on); }
    for (const { s, g } of flow) { const out = 0.27; g.position.set(s * (x + out * Math.abs(c)), s * y * (1 + out / HX), 0.05); g.scale.setScalar(on); }
  };
  const moving = [rotor, ...up.map((x) => x.g), ...flow.map((x) => x.g)], animations = [record('One turn', 6, 72, moving, set)]; set(0);
  return { scene, animations };
};
function wrap(o: THREE.Object3D) { const g = new THREE.Group(); g.add(o); g.updateMatrixWorld(true); return g; }
