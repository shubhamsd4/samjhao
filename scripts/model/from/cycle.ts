/** What a picture of a life cycle needs around the animals: arrows from one stage to the next, and leaves. */
import * as THREE from 'three';

const paint = (color: string, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
/** An arrow along a ring that is `w` wide and `h` high, clockwise from one angle to another, in degrees. */
export function arrow(w: number, h: number, from: number, to: number, material = paint('#7a4a24')) {
  const at = (d: number) => new THREE.Vector3(Math.cos((d * Math.PI) / 180) * w, Math.sin((d * Math.PI) / 180) * h, 0), points = Array.from({ length: 17 }, (_, i) => at(from + ((to - from) * i) / 16)), g = new THREE.Group(); g.name = 'arrow';
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, 0.026, 10), material)); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 20), material);
  const way = points[16].clone().sub(points[15]).normalize(); tip.position.copy(points[16]).addScaledVector(way, 0.06); tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way); g.add(tip); return g;
}
/** A leaf from its stalk at x = -length/2 to its tip, lying flat, a little bent. */
export function leaf(length: number, width: number, color = '#4f8a34', bend = 0.12) {
  const g = new THREE.PlaneGeometry(1, 1, 40, 14), P = g.attributes.position, C: number[] = [], base = new THREE.Color(color), light = new THREE.Color(color).lerp(new THREE.Color('#d8e8a0'), 0.55), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) + 0.5, v = P.getY(i) * 2, half = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8) * (width / 2) + 0.012, vein = Math.max(0, 1 - Math.abs(v) * 14), side = Math.max(0, Math.cos((u * 9 - Math.abs(v) * 1.6) * Math.PI * 2) - 0.86) * 2.4 * (1 - Math.abs(v));
    P.setXYZ(i, (u - 0.5) * length, Math.abs(v) * half * 0.22 - bend * length * (2 * u - 1) ** 2 - vein * 0.008, -v * half); c.copy(base).lerp(light, Math.min(1, Math.max(vein, side))); C.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide })); m.name = 'leaf'; return m;
}
export function twig(length: number, thick: number) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.5, -0.03], [-0.2, 0.02], [0.1, 0], [0.5, 0.05]].map(([x, y]) => new THREE.Vector3(x * length, y * length, 0))), 32, thick, 12), paint('#6b4a2c', 0.9)); m.name = 'twig'; return m; }
