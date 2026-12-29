/** Simple shapes for models of our own. */
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const paint = (color: string, roughness = 0.55, more: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...more });
export const mesh = (name: string, g: THREE.BufferGeometry, m: THREE.Material, at = V()) => { const x = new THREE.Mesh(g, m); x.name = name; x.position.copy(at); return x; };
export const ball = (name: string, r: number, m: THREE.Material, at = V(), fine = 32) => mesh(name, new THREE.SphereGeometry(r, fine, fine / 2), m, at);
export const group = (name: string, ...inside: THREE.Object3D[]) => { const g = new THREE.Group(); g.name = name; if (inside.length) g.add(...inside); return g; };
/** A stick from one point to another. */
export function stick(name: string, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, r2 = r) { const x = mesh(name, new THREE.CylinderGeometry(r2, r, a.distanceTo(b), 16), m, a.clone().lerp(b, 0.5)); x.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return x; }
export const tube = (name: string, points: THREE.Vector3[], r: number, m: THREE.Material, steps = 64, closed = false) => mesh(name, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), steps, r, 12, closed), m);
/** A place that holds for a whole movement, for something that is elsewhere at rest. */
export const hold = (o: THREE.Object3D, what: 'quaternion' | 'scale' | 'position', seconds: number) => { const v = o[what].toArray() as number[]; return what === 'quaternion' ? new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, [0, seconds], [...v, ...v]) : new THREE.VectorKeyframeTrack(`${o.name}.${what}`, [0, seconds], [...v, ...v]); };
/** Numbers that look random and are the same every time. */
export const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** A picture from the --source folder, made smaller. */
export async function picture(name: string, width: number) {
  const i = await new THREE.ImageLoader().loadAsync(`/given/${name}.webp`), c = document.createElement('canvas'); c.width = width; c.height = Math.max(8, Math.round((width * i.height) / i.width)); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
