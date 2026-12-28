/** A cell, a switch, a bulb and the wires between them. At rest the switch is open. In "On" it is shut, the bulb shines, and electrons go from the minus end round to the plus end. */
import * as THREE from 'three';
import { record } from './record.ts';
import { ball, group, hold, mesh, paint, stick, tube, V } from './shapes.ts';

export default () => {
  const scene = new THREE.Group(), W = 1.7, H = 1, copper = paint('#c77b3b', 0.4), metal = paint('#b9c0c7', 0.3, { metalness: 0.5 }), black = paint('#2b2e33', 0.6);
  // The round, clockwise from the minus end of the cell on the left of it. The bulb sits in the middle of the top, the switch in the right side.
  const c = 0.22, round = new THREE.CurvePath<THREE.Vector3>(), line = (a: number[], b: number[]) => round.add(new THREE.LineCurve3(V(...a), V(...b))), bend = (a: number[], m: number[], b: number[]) => round.add(new THREE.QuadraticBezierCurve3(V(...a), V(...m), V(...b)));
  line([-0.62, -H], [-W + c, -H]); bend([-W + c, -H], [-W, -H], [-W, -H + c]); line([-W, -H + c], [-W, H - c]); bend([-W, H - c], [-W, H], [-W + c, H]); line([-W + c, H], [W - c, H]); bend([W - c, H], [W, H], [W, H - c]); line([W, H - c], [W, 0.36]); line([W, 0.36], [W, -0.36]); line([W, -0.36], [W, -H + c]); bend([W, -H + c], [W, -H], [W - c, -H]); line([W - c, -H], [0.68, -H]);
  const piece = (name: string, from: number, to: number) => { const list = round.curves.slice(from, to).flatMap((k) => k.getPoints(10)); return tube(name, list.filter((p, i) => !i || p.distanceTo(list[i - 1]) > 1e-4), 0.03, copper, 160); }; scene.add(group('wire', piece('wire_a', 0, 7), piece('wire_b', 8, 11)));
  const lying = (o: THREE.Mesh) => { o.rotation.z = Math.PI / 2; return o; }, plus = (x: number, y: number, z: number) => [mesh('plus_a', new THREE.BoxGeometry(0.16, 0.04, 0.02), paint('#ffffff'), V(x, y, z)), mesh('plus_b', new THREE.BoxGeometry(0.04, 0.16, 0.02), paint('#ffffff'), V(x, y, z))];
  scene.add(group('battery', lying(mesh('cell_black', new THREE.CylinderGeometry(0.24, 0.24, 0.8, 40), black, V(-0.2, -H, 0))), lying(mesh('cell_gold', new THREE.CylinderGeometry(0.24, 0.24, 0.36, 40), paint('#d98e2b', 0.35), V(0.38, -H, 0))), lying(mesh('cap', new THREE.CylinderGeometry(0.09, 0.09, 0.12, 24), metal, V(0.62, -H, 0))), ...plus(0.38, -H, 0.245), mesh('minus', new THREE.BoxGeometry(0.16, 0.04, 0.02), paint('#ffffff'), V(-0.38, -H, 0.245))));
  const lever = group('lever', stick('blade', V(0, 0, 0), V(0, 0.74, 0), 0.04, metal), ball('knob', 0.085, paint('#d2342c', 0.4), V(0, 0.74, 0))); lever.position.set(W, -0.36, 0); lever.rotation.z = -0.62;
  scene.add(group('switch', mesh('board', new THREE.BoxGeometry(0.42, 1.0, 0.06), paint('#8a5a34', 0.8), V(W, 0, -0.1)), ball('post_a', 0.07, metal, V(W, -0.36, 0)), ball('post_b', 0.07, metal, V(W, 0.36, 0)), lever));
  const shine = ball('shine', 0.62, new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffc21a', emissiveIntensity: 0.9, transparent: true, opacity: 0.38, roughness: 1, depthWrite: false }), V(0, H + 0.62, 0)); shine.scale.setScalar(0.001);
  const hot = tube('filament', [V(-0.12, H + 0.3, 0), V(-0.14, H + 0.6, 0), V(-0.07, H + 0.7, 0), V(0, H + 0.6, 0), V(0.07, H + 0.7, 0), V(0.14, H + 0.6, 0), V(0.12, H + 0.3, 0)], 0.016, paint('#7a4b1c', 0.4)), light = tube('filament_hot', [V(-0.14, H + 0.6, 0), V(-0.07, H + 0.7, 0), V(0, H + 0.6, 0), V(0.07, H + 0.7, 0), V(0.14, H + 0.6, 0)], 0.034, paint('#fff3b0', 0.4, { emissive: '#ffe27a', emissiveIntensity: 1 })); light.scale.setScalar(0.001);
  scene.add(group('bulb', mesh('glass', new THREE.LatheGeometry([[0.13, 0.22], [0.17, 0.32], [0.33, 0.5], [0.38, 0.68], [0.33, 0.88], [0.18, 1.02], [0.001, 1.06]].map(([x, y]) => new THREE.Vector2(x, y)), 48), new THREE.MeshStandardMaterial({ color: '#dff1f7', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }), V(0, H, 0)), mesh('socket', new THREE.CylinderGeometry(0.15, 0.13, 0.3, 32), metal, V(0, H + 0.1, 0)), hot, light, shine));
  const N = 32, e = Array.from({ length: N }, (_, i) => ball(`e${i}`, 0.058, paint('#1f6fe0', 0.3), V(), 16)); scene.add(group('electrons', ...e));
  // The curve ends at the plus end and starts at the minus end: in between they are inside the cell.
  const set = (t: number) => e.forEach((o, i) => o.position.copy(round.getPointAt(((i + 0.5) / N + (t * 3) / N) % 1))); const seconds = 6, flow = record('On', seconds, 90, e, set);
  const open = lever.rotation.z; lever.rotation.z = 0; flow.tracks.push(hold(lever, 'quaternion', seconds)); lever.rotation.z = open; for (const o of [shine, light]) { o.scale.setScalar(1); flow.tracks.push(hold(o, 'scale', seconds)); o.scale.setScalar(0.001); }
  // With the switch open there is nothing in the gap: they wait in the wires on both sides of it.
  const long = round.getCurveLengths(), all = long[10], from = (long[6] + 0.07) / all, to = (long[7] - 0.07) / all; e.forEach((o, i) => { const u = ((i + 0.5) / N) * (1 - (to - from)); o.position.copy(round.getPointAt(u < from ? u : u + to - from)); });
  return { scene, animations: [flow] };
};
