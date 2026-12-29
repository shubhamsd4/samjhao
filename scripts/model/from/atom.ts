/** A carbon atom as school books draw it: six protons, six neutrons, two electrons on the inner shell and four on the outer one. */
import * as THREE from 'three';
import { record } from './record.ts';
import { ball, dice, group, mesh, paint, V } from './shapes.ts';

export default () => {
  const scene = new THREE.Group(), roll = dice(11), spots: THREE.Vector3[] = [];
  // Twelve balls pushed together until they touch.
  for (let i = 0; i < 12; i++) spots.push(V(roll() - 0.5, roll() - 0.5, roll() - 0.5));
  for (let k = 0; k < 600; k++) { for (const a of spots) a.multiplyScalar(0.985); for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) { const d = spots[i].clone().sub(spots[j]), l = d.length(); if (l < 0.25) { d.multiplyScalar((0.25 - l) / l / 2); spots[i].add(d); spots[j].sub(d); } } }
  scene.add(group('protons', ...spots.slice(0, 6).map((p, i) => ball(`p${i}`, 0.14, paint('#e5392f', 0.35), p))), group('neutrons', ...spots.slice(6).map((p, i) => ball(`n${i}`, 0.14, paint('#7f8fa6', 0.35), p))));
  const lean = [new THREE.Euler(-1.05, 0.25, 0), new THREE.Euler(-1.05, -0.12, 0)], ring = (name: string, r: number, e: THREE.Euler) => { const m = mesh(name, new THREE.TorusGeometry(r, 0.011, 8, 160), paint('#3a5a8c', 0.7)); m.rotation.copy(e); return m; };
  scene.add(ring('innershell', 0.95, lean[0]), ring('outershell', 1.7, lean[1]));
  const e = Array.from({ length: 6 }, (_, i) => ({ o: ball(`e${i}`, 0.095, paint('#1f6fe0', 0.3)), inner: i < 2, start: i < 2 ? i / 2 : (i - 2) / 4 + 0.08 })); scene.add(group('electrons', ...e.map((x) => x.o)));
  const set = (t: number) => { for (const x of e) { const a = (x.start + t * (x.inner ? 3 : 1)) * Math.PI * 2, r = x.inner ? 0.95 : 1.7; x.o.position.copy(V(Math.cos(a) * r, Math.sin(a) * r, 0).applyEuler(lean[x.inner ? 0 : 1])); } };
  return { scene, animations: [record('Orbit', 9, 144, e.map((x) => x.o), set)] };
};
