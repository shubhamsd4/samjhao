/** A flower with everything a school book names, with a hollow ovary for the cut. */
import * as THREE from 'three';
import { ball, group, mesh, paint, stick, tube, V } from './shapes.ts';

/** A petal that starts at the middle, goes out and up, and curls back at its tip. */
function petal(long: number, wide: number, rise: number, curl: number, from: string, to: string, start = 0.1) {
  const g = new THREE.PlaneGeometry(1, 1, 28, 40), P = g.attributes.position, C: number[] = [], a = new THREE.Color(from), b = new THREE.Color(to), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const v = P.getX(i) * 2, u = P.getY(i) + 0.5, half = (wide / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.93)), 0.75) * (0.5 + 0.6 * u); P.setXYZ(i, v * half, rise * u - curl * u * u * u + 0.16 * wide * v * v * (1 - u * 0.6) + 0.012 * Math.sin(v * 9) * u, start + long * u); c.copy(a).lerp(b, Math.min(1, u * 1.5)); C.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const around = (name: string, n: number, turn: number, make: (i: number) => THREE.Object3D) => { const g = group(name); for (let i = 0; i < n; i++) { const o = group(`${name}_${i}`, make(i)); o.rotation.y = turn + (i / n) * Math.PI * 2; g.add(o); } return g; };

export default () => {
  const scene = new THREE.Group(), skin = (r = 0.6) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, metalness: 0, side: THREE.DoubleSide }), green = paint('#5f9e3d', 0.7), pale = paint('#a9cf6b', 0.6);
  scene.add(around('petals', 5, 0.3, () => mesh('p', petal(1.45, 1.35, 1.0, 0.45, '#b3124f', '#ff7fb0'), skin())), around('sepals', 5, 0.93, () => mesh('s', petal(0.75, 0.42, 0.15, 0.3, '#3f7d2b', '#7cb653', 0.12), skin(0.8), V(0, -0.08, 0))));
  const thread = paint('#ffe3c2', 0.6), bag = paint('#f2a413', 0.8), n = 8, tip = (i: number) => V(Math.sin((i / n) * 6.283 + 0.4) * (0.52 + 0.06 * (i % 2)), 1.12 + 0.1 * (i % 2), Math.cos((i / n) * 6.283 + 0.4) * (0.52 + 0.06 * (i % 2))), foot = (i: number) => V(tip(i).x * 0.42, 0.08, tip(i).z * 0.42);
  scene.add(group('filament', ...Array.from({ length: n }, (_, i) => tube(`f${i}`, [foot(i), foot(i).lerp(tip(i), 0.5).add(V(0, 0.08, 0)), tip(i)], 0.02, thread, 24))));
  scene.add(group('anther', ...Array.from({ length: n }, (_, i) => { const b = mesh(`a${i}`, new THREE.CapsuleGeometry(0.055, 0.12, 6, 14), bag, tip(i).add(V(0, 0.03, 0))); b.rotation.set(0.5, (i / n) * 6.283, 0.9); return b; })));
  // The ovary is hollow, so that a cut shows the ovules in it.
  const shape = (k: number) => new THREE.LatheGeometry([[0.001, -0.1], [0.12, -0.08], [0.2, 0.06], [0.21, 0.2], [0.15, 0.36], [0.05, 0.47], [0.001, 0.48]].map(([x, y]) => new THREE.Vector2(x * k, (y - 0.18) * k + 0.18)), 40);
  scene.add(group('ovary', mesh('wall', shape(1), pale), mesh('room', shape(0.8), paint('#e6f2c4', 0.7))));
  scene.add(group('ovules', ...[[0.075, 0.08], [-0.075, 0.08], [0.085, 0.2], [-0.085, 0.2], [0.06, 0.31], [-0.06, 0.31]].map(([x, y], i) => { const o = ball(`o${i}`, 0.05, paint('#ffffff', 0.4), V(x, y, -0.02), 20); o.scale.set(1, 0.8, 1); return o; })));
  scene.add(stick('style', V(0, 0.45, 0), V(0, 1.42, 0), 0.04, pale, 0.03)); scene.add(group('stigma', ...[[0, 0, 0], [0.06, -0.02, 0], [-0.06, -0.02, 0], [0, -0.02, 0.06], [0, -0.02, -0.06]].map(([x, y, z], i) => ball(`g${i}`, 0.065, paint('#c43a6e', 0.5), V(x, 1.47 + y, z), 20))));
  scene.add(group('receptacle', mesh('cup', new THREE.CylinderGeometry(0.24, 0.07, 0.2, 32), green, V(0, -0.19, 0))), tube('stem', [V(0, -0.27, 0), V(0.03, -0.8, 0), V(0, -1.35, 0)], 0.055, green));
  return { scene, animations: [] };
};
