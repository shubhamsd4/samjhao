/** Four small molecules as balls and sticks: water, carbon dioxide, oxygen and methane. Bond angles are true; the colours are the usual ones. */
import * as THREE from 'three';
import { ball, group, paint, stick, V } from './shapes.ts';

export default () => {
  const scene = new THREE.Group(), O = paint('#e0302a', 0.3), H = paint('#f7f7f2', 0.35), C = paint('#3b3f46', 0.35), S = paint('#9aa0a8', 0.5), RAD = Math.PI / 180;
  const link = (n: string, a: THREE.Vector3, b: THREE.Vector3, times = 1) => { const side = b.clone().sub(a).cross(V(0, 0, 1)).normalize(); return times === 1 ? [stick(n, a, b, 0.055, S)] : [-1, 1].map((k) => stick(`${n}${k}`, a.clone().addScaledVector(side, k * 0.085), b.clone().addScaledVector(side, k * 0.085), 0.045, S)); };
  const place = (g: THREE.Group, x: number, y: number) => { g.position.set(x, y, 0); scene.add(g); };
  const h = [-1, 1].map((k) => V(Math.sin(k * 52.25 * RAD) * 0.72, -Math.cos(52.25 * RAD) * 0.72, 0)); place(group('water', ball('w_o', 0.36, O), ...h.flatMap((p, i) => [ball(`w_h${i}`, 0.23, H, p), ...link(`w_b${i}`, V(), p)])), -1.25, 1.15);
  place(group('co2', ball('c_c', 0.34, C), ...[-1, 1].flatMap((k) => [ball(`c_o${k}`, 0.33, O, V(k * 0.95)), ...link(`c_b${k}`, V(), V(k * 0.95), 2)])), 1.35, 0.95);
  place(group('oxygen', ...[-1, 1].map((k) => ball(`o_${k}`, 0.36, O, V(k * 0.5))), ...link('o_b', V(-0.5), V(0.5), 2)), -1.25, -0.95);
  const four = [V(0, 1, 0), ...[90, 210, 330].map((d) => V(Math.cos(d * RAD) * 0.943, -0.333, Math.sin(d * RAD) * 0.943))].map((p) => p.multiplyScalar(0.8)); place(group('methane', ball('m_c', 0.34, C), ...four.flatMap((p, i) => [ball(`m_h${i}`, 0.23, H, p), ...link(`m_b${i}`, V(), p)])), 1.35, -0.95);
  return { scene, animations: [] };
};
