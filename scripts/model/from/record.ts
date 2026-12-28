/** Helpers for models that are made by code. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Loads a script of the model's own repository from the --source folder. */
export const script = (name: string) => new Promise<void>((ok, no) => { const s = document.createElement('script'); s.src = `/given/${name}`; s.onload = () => ok(); s.onerror = () => no(new Error(`${name} is not in the --source folder.`)); document.head.append(s); });

/** Many small shapes as one for each material: a phone draws ten shapes far faster than a thousand. Takes shapes of any three.js version. */
export function join(list: any[], material: (m: any) => THREE.Material): THREE.Mesh[] {
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const m of list) {
    m.updateMatrix(); const g = new THREE.BufferGeometry(), n = m.geometry.attributes.position.count, made = material(m); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.normal.array), 3));
    g.setIndex(m.geometry.index ? Array.from(m.geometry.index.array as Uint16Array) : Array.from({ length: n }, (_, i) => i)); g.applyMatrix4(new THREE.Matrix4().fromArray(m.matrix.elements)); by.set(made, [...(by.get(made) ?? []), g]);
  }
  return [...by].map(([m, gs]) => new THREE.Mesh(mergeGeometries(gs)!, m));
}

/** The same shapes as one single mesh, with their colours painted on. For the many small things that move: `like` gives the shine of them all. */
export function paint(list: any[], material: (m: any) => THREE.MeshStandardMaterial, like: THREE.MeshStandardMaterial): THREE.Mesh {
  const all = join(list, material).map((m) => { const g = m.geometry, c = (m.material as THREE.MeshStandardMaterial).color, n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(Array.from({ length: n }, () => [c.r, c.g, c.b].map((x) => Math.round(x * 65535))).flat()), 3, true)); return g; });
  return new THREE.Mesh(mergeGeometries(all)!, like);
}

/** Films the movement: `set(t)` puts everything where it is at t, from 0 to 1. Only what moves is kept. */
export function record(name: string, seconds: number, frames: number, list: THREE.Object3D[], set: (t: number) => void): THREE.AnimationClip {
  const times = Array.from({ length: frames + 1 }, (_, i) => (i / frames) * seconds), all = list.map(() => ({ position: [] as number[], quaternion: [] as number[], scale: [] as number[] }));
  for (let i = 0; i <= frames; i++) { set(i / frames); list.forEach((o, n) => { all[n].position.push(...o.position.toArray()); all[n].quaternion.push(...o.quaternion.toArray()); all[n].scale.push(...o.scale.toArray()); }); }
  set(0); const moves = (a: number[], n: number) => a.some((x, i) => Math.abs(x - a[i % n]) > 1e-5);
  return new THREE.AnimationClip(name, seconds, list.flatMap((o, n) => [moves(all[n].position, 3) && new THREE.VectorKeyframeTrack(`${o.name}.position`, times, all[n].position), moves(all[n].quaternion, 4) && new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, times, all[n].quaternion), moves(all[n].scale, 3) && new THREE.VectorKeyframeTrack(`${o.name}.scale`, times, all[n].scale)].filter((x) => !!x)));
}

/** Everything under `list`, as one mesh for each material, with its pictures, placed as it is in the world and then by `at`. For files that come in hundreds of pieces. */
export function gather(list: THREE.Object3D[], at = new THREE.Matrix4()): THREE.Mesh[] {
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const o of list) o.traverse((x) => {
    const m = x as THREE.Mesh; if (!m.isMesh || !m.visible) return; const from = m.geometry, n = from.attributes.position.count, g = new THREE.BufferGeometry(), mat = [m.material].flat()[0], map = Object.values(mat).some((v) => v instanceof THREE.Texture);
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) { const a = from.attributes[name] as THREE.BufferAttribute | undefined, to = new Float32Array(n * size); if (a) for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) to[i * size + c] = a.getComponent(i, c); if (name !== 'uv' || map) g.setAttribute(name, new THREE.BufferAttribute(to, size)); }
    const place = at.clone().multiply(m.matrixWorld), index = from.index ? Array.from(from.index.array) : Array.from({ length: n }, (_, i) => i); if (place.determinant() < 0) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    g.setIndex(index); g.applyMatrix4(place); by.set(mat, [...(by.get(mat) ?? []), g]);
  });
  return [...by].map(([m, gs]) => new THREE.Mesh(mergeGeometries(gs)!, m));
}
