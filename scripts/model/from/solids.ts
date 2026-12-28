/** Seven solid shapes with their edges drawn. */
import * as THREE from 'three';
import { ball, group, mesh, paint, stick, V } from './shapes.ts';

export default () => {
  const scene = new THREE.Group(), dark = paint('#26313d', 0.6), e = 0.022, turn = new THREE.Euler(0.32, -0.55, 0);
  const ring = (n: string, r: number, y: number) => { const m = mesh(n, new THREE.TorusGeometry(r, e, 10, 96), dark, V(0, y, 0)); m.rotation.x = Math.PI / 2; return m; };
  const put = (name: string, x: number, y: number, ...inside: THREE.Object3D[]) => { const g = group(name, ...inside); g.position.set(x, y, 0); g.rotation.copy(turn); scene.add(g); };
  /** A solid with flat faces, from its corners. */
  const flat = (id: string, color: string, corners: THREE.Vector3[], faces: number[][]) => {
    const p = faces.flatMap((f) => f.slice(2).flatMap((_, i) => [f[0], f[i + 1], f[i + 2]])).flatMap((i) => corners[i].toArray()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
    const edges = new Map<string, [number, number]>(); for (const f of faces) f.forEach((a, i) => { const b = f[(i + 1) % f.length]; edges.set([a, b].sort().join(), [a, b]); }); return [mesh(`${id}_faces`, g, paint(color, 0.5)), ...[...edges.values()].map(([a, b], i) => stick(`${id}_edge${i}`, corners[a], corners[b], e, dark)), ...corners.map((c, i) => ball(`${id}_corner${i}`, e * 1.9, dark, c, 14))];
  };
  const box = (w: number, h: number, d: number) => [V(-w, -h, d), V(w, -h, d), V(w, h, d), V(-w, h, d), V(-w, -h, -d), V(w, -h, -d), V(w, h, -d), V(-w, h, -d)], SIX = [[0, 1, 2, 3], [5, 4, 7, 6], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0]];
  put('cube', -2.55, 0.95, ...flat('cu', '#e4572e', box(0.5, 0.5, 0.5), SIX)); put('cuboid', -0.85, 0.95, ...flat('cb', '#f3a712', box(0.68, 0.36, 0.4), SIX));
  put('prism', 0.9, 0.95, ...flat('pr', '#76b041', [V(-0.55, -0.42, 0.55), V(0.55, -0.42, 0.55), V(0, 0.53, 0.55), V(-0.55, -0.42, -0.55), V(0.55, -0.42, -0.55), V(0, 0.53, -0.55)], [[0, 1, 2], [4, 3, 5], [1, 4, 5, 2], [3, 0, 2, 5], [3, 4, 1, 0]]));
  put('pyramid', 2.55, 0.95, ...flat('py', '#17bebb', [V(-0.55, -0.45, 0.55), V(0.55, -0.45, 0.55), V(0.55, -0.45, -0.55), V(-0.55, -0.45, -0.55), V(0, 0.6, 0)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]]));
  put('sphere', -1.75, -0.95, ball('ball', 0.6, paint('#d1495b', 0.35), V(), 64)); put('cylinder', 0, -0.95, mesh('cy_side', new THREE.CylinderGeometry(0.46, 0.46, 1.1, 64), paint('#4f7cac', 0.45)), ring('cy_top', 0.46, 0.55), ring('cy_bottom', 0.46, -0.55));
  put('cone', 1.75, -0.95, mesh('co_side', new THREE.ConeGeometry(0.52, 1.15, 64), paint('#9b5de5', 0.45)), ring('co_bottom', 0.52, -0.575), ball('co_tip', e * 1.9, dark, V(0, 0.575, 0), 14));
  return { scene, animations: [] };
};
