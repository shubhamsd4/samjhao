/** Planets for models made by code: their pictures, the night half painted on, lines round them, and turning. */
import * as THREE from 'three';

export const RAD = Math.PI / 180;
const TILE = new THREE.SphereGeometry(1, 64, 40);
/** A picture of the --source folder, made smaller. `shift` moves the map east by that share of its width; `edit` may change its points. */
export async function picture(name: string, w: number, h: number, o: { shift?: number; /** Smooths the poles, where a map is pinched into a star. */ poles?: boolean; edit?: (d: Uint8ClampedArray) => void } = {}): Promise<THREE.CanvasTexture> {
  const i = new Image(); i.src = `/given/${name}`; await i.decode().catch(() => { throw new Error(`${name} is not in the --source folder.`); });
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; const x = Math.round(THREE.MathUtils.euclideanModulo(o.shift ?? 0, 1) * w); g.drawImage(i, x, 0, w, h); if (x) g.drawImage(i, x - w, 0, w, h);
  if (o.poles) {
    const d = g.getImageData(0, 0, w, h), a = d.data; for (let y = 0; y < h; y++) { const k = 1 - THREE.MathUtils.smoothstep(Math.min(y, h - 1 - y) / h, 0.02, 0.16); if (!k) continue; const m = [0, 0, 0]; for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) m[c] += a[(y * w + x) * 4 + c] / w; for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { const i = (y * w + x) * 4 + c; a[i] += (m[c] - a[i]) * k; } }
    g.putImageData(d, 0, 0);
  }
  if (o.edit) { const d = g.getImageData(0, 0, w, h); o.edit(d.data); g.putImageData(d, 0, 0); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export const group = (name: string, ...inside: THREE.Object3D[]) => { const g = new THREE.Group(); g.name = name; if (inside.length) g.add(...inside); return g; };
export const mesh = (name: string, g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); x.name = name; return x; };
export const matt = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
/** A ball with a picture on it. */
export const planet = (name: string, r: number, map: THREE.Texture) => { const m = mesh(name, TILE, matt({ map, name })); m.scale.setScalar(r); return m; };
/** Something that shines by itself, so that no lamp makes a dark side on it. */
export const sun = (name: string, r: number, map: THREE.Texture) => { const m = mesh(name, TILE, matt({ color: '#000000', roughness: 1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 1.25, name })); m.scale.setScalar(r); return m; };
/** Paints every corner: `c` gives red, green, blue (as light, 0 to 1) and how solid it is. */
export function tint(g: THREE.BufferGeometry, c: (p: THREE.Vector3) => number[]): THREE.BufferGeometry {
  const a = g.attributes.position, p = new THREE.Vector3(), all: number[] = []; let size = 3; for (let i = 0; i < a.count; i++) { const x = c(p.fromBufferAttribute(a, i)); size = x.length; all.push(...x); }
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(all), size)); return g;
}
/** The dark half of a ball of size 1, for a Sun that stands at -x. The lamps of the viewer light every side, so night has to be painted on. */
export function night(name: string, r: number, dark: number): THREE.Mesh {
  const g = tint(TILE.clone(), (p) => [0.006, 0.009, 0.03, dark * THREE.MathUtils.smoothstep(p.x, -0.06, 0.2)]), a = g.attributes.color, old = Array.from(g.index!.array), keep: number[] = [];
  for (let i = 0; i < old.length; i += 3) if ([0, 1, 2].some((n) => a.getW(old[i + n]) > 0)) keep.push(old[i], old[i + 1], old[i + 2]);
  g.setIndex(keep); const m = mesh(name, g, matt({ vertexColors: true, transparent: true, roughness: 1, envMapIntensity: 0, name: 'night' })); m.scale.setScalar(r * 1.012); return m;
}
/** A thin line round the axis at height y, all the way or from one angle to another, as SphereGeometry counts them. */
export function line(name: string, r: number, thick: number, m: THREE.Material, o: { y?: number; from?: number; to?: number; steps?: number } = {}): THREE.Mesh {
  const from = o.from ?? 0, to = o.to ?? Math.PI * 2, whole = to - from > 6.28, n = o.steps ?? 160;
  const path = new THREE.CatmullRomCurve3(Array.from({ length: whole ? n : n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return new THREE.Vector3(-Math.cos(a) * r, o.y ?? 0, Math.sin(a) * r); }), whole);
  return mesh(name, new THREE.TubeGeometry(path, n, thick, 6, whole), m);
}
/** Turns something round its own upright axis for ever; a time below zero turns it the other way. Four steps are enough, and each thing gets an animation of its own length, so none of them jumps. */
export function turning(o: THREE.Object3D, seconds: number, start = 0): THREE.AnimationClip {
  const long = Math.abs(seconds), up = new THREE.Vector3(0, 1, 0), q = [0, 1, 2, 3, 4].map((i) => new THREE.Quaternion().setFromAxisAngle(up, start + (Math.sign(seconds) * i * Math.PI) / 2)); o.quaternion.copy(q[0]);
  return new THREE.AnimationClip(`${o.name} turns`, long, [new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, q.map((_, i) => (i * long) / 4), q.flatMap((x) => x.toArray()))]);
}
