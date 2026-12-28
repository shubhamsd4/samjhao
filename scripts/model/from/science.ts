/** Small tools for the models after https://github.com/RuHRabin/Science (MIT, Rakib Ul Hasan Rabin): its lesson pages build their shapes in the page itself, so their numbers are taken over here and built with our three.js. */
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const mat = (name: string, color: string, roughness = 0.4, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...more });
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, at = V()) => { const o = new THREE.Mesh(g, m); o.position.copy(at); return o; };
/** A named group: what the card calls a part. */
export const group = (name: string, to: THREE.Object3D, ...list: THREE.Object3D[]) => { const g = new THREE.Group(); g.name = name; list.forEach((o, i) => { o.name ||= `${name}_${i}`; g.add(o); }); to.add(g); return g; };
export const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, n = 14) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), n), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
export const tube = (pts: THREE.Vector3[], r: number, m: THREE.Material, closed = false, steps = 60, around = 10) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), steps, r, around, closed), m);
/** An arrow of length 1 along x from its middle. */
export function arrow(r: number, m: THREE.Material, long = 1) { const g = new THREE.Group(), h = Math.min(long * 0.45, r * 6); g.add(mesh(new THREE.CylinderGeometry(r, r, long - h, 14).rotateZ(-Math.PI / 2), m, V(-h / 2)), mesh(new THREE.ConeGeometry(r * 2.4, h, 20).rotateZ(-Math.PI / 2), m, V(long / 2 - h / 2))); return g; }
/** A picture with letters on it. */
export function letters(text: string, ink: string, paper: string, w: number, h: number, size: number, at = [0.5]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.fillStyle = paper; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.font = `700 ${size}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of at) g.fillText(text, x * w, h * 0.53);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
