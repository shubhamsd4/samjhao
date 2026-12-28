/** Helpers for a living thing that comes as one shape moved by bones: cuts it into parts by the bone each triangle hangs on. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Where a triangle belongs. An island is a piece that touches nothing else, such as an eyeball. Sizes are in the file's own units, as it was made, before any movement. */
export interface Where { bone: string; material: string; island: { middle: THREE.Vector3; size: THREE.Vector3; triangles: number }; at: THREE.Vector3 }
/** Loads a .glb from the --source folder. A name in front of every bone keeps two animals in one file apart. */
export async function animal(file: string, front = '') {
  const f = await new GLTFLoader().loadAsync(`/given/${file}`); if (!front) return { scene: f.scene as THREE.Object3D, animations: f.animations };
  f.scene.traverse((o) => { if (o.name) o.name = `${front}_${o.name}`; }); for (const c of f.animations) for (const t of c.tracks) t.name = `${front}_${t.name}`;
  return { scene: f.scene as THREE.Object3D, animations: f.animations };
}

/** Every shape is cut into the parts that `part` names. They stay on the same bones, so they move as before. A part of several materials is a group. */
export function split(scene: THREE.Object3D, part: (w: Where) => string) {
  const all: THREE.SkinnedMesh[] = [], groups = new Map<string, THREE.Group>(); scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) all.push(o as THREE.SkinnedMesh); });
  for (const m of all) {
    const g = m.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index!, material = (m.material as THREE.Material).name, v = (i: number) => new THREE.Vector3().fromBufferAttribute(P, i);
    // Corners at the same place are one corner: a shape is often cut along the edges of its picture.
    const place = new Map<string, number>(), spot = Array.from({ length: P.count }, (_, i) => { const k = v(i).toArray().map((x) => Math.round(x * 1e6)).join(); if (!place.has(k)) place.set(k, place.size); return place.get(k)!; }), up = Array.from({ length: place.size }, (_, i) => i);
    const root = (x: number) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }; for (let i = 0; i < I.count; i += 3) for (const c of [1, 2]) up[root(spot[I.getX(i + c)])] = root(spot[I.getX(i)]);
    const boxes = new Map<number, { box: THREE.Box3; n: number }>(); for (let i = 0; i < I.count; i++) { const r = root(spot[I.getX(i)]); if (!boxes.has(r)) boxes.set(r, { box: new THREE.Box3(), n: 0 }); const b = boxes.get(r)!; b.box.expandByPoint(v(I.getX(i))); b.n++; }
    const island = new Map([...boxes].map(([r, b]) => [r, { middle: b.box.getCenter(new THREE.Vector3()), size: b.box.getSize(new THREE.Vector3()), triangles: b.n / 3 }])), lists = new Map<string, number[]>();
    for (let i = 0; i < I.count; ) {
      // Two triangles that make one square stay together, or the edge of a part would be a saw.
      const corners = (n: number) => [0, 1, 2].map((c) => I.getX(n + c)), first = corners(i), next = i + 3 < I.count ? corners(i + 3) : [], square = next.filter((x) => first.some((y) => spot[y] === spot[x])).length === 2, some = square ? [...first, ...next] : first; i += square ? 6 : 3;
      const pull = new Map<number, number>(); for (const x of some) for (let c = 0; c < 4; c++) pull.set(J.getComponent(x, c), (pull.get(J.getComponent(x, c)) ?? 0) + W.getComponent(x, c));
      const bone = m.skeleton.bones[[...pull].sort((a, b) => b[1] - a[1])[0][0]].name, at = some.reduce((s, x) => s.add(v(x)), new THREE.Vector3()).divideScalar(some.length), name = part({ bone, material, island: island.get(root(spot[first[0]]))!, at }); if (!lists.has(name)) lists.set(name, []); lists.get(name)!.push(...some);
    }
    for (const [name, list] of lists) {
      const used = new Map<number, number>(); for (const x of list) if (!used.has(x)) used.set(x, used.size); const small = new THREE.BufferGeometry();
      for (const [n, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const b = new THREE.BufferAttribute(new (a.array.constructor as any)(used.size * a.itemSize), a.itemSize, a.normalized); for (const [from, to] of used) for (let c = 0; c < a.itemSize; c++) b.setComponent(to, c, a.getComponent(from, c)); small.setAttribute(n, b); }
      small.setIndex(list.map((x) => used.get(x)!)); const s = new THREE.SkinnedMesh(small, m.material); s.position.copy(m.position); s.quaternion.copy(m.quaternion); s.scale.copy(m.scale);
      if (!groups.has(name)) { const g = new THREE.Group(); g.name = name; groups.set(name, g); m.parent!.add(g); }
      groups.get(name)!.add(s); s.updateMatrixWorld(true); s.bind(m.skeleton, m.bindMatrix);
    }
  }
  all.forEach((m) => m.removeFromParent()); return scene;
}

/** Makes one of its movements last longer. Say in the card's facts that it is slower than in life. */
export function slower(animations: THREE.AnimationClip[], name: string, times: number) { for (const c of animations) if (c.name === name) { const done = new Set<ArrayLike<number>>(); for (const t of c.tracks) if (!done.has(t.times)) { done.add(t.times); t.scale(times); } c.resetDuration(); } }

/** Something that never moves needs no bones. */
export function still(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true); const out = new THREE.Group(), to = scene.matrixWorld.clone().invert();
  scene.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; const g = m.geometry.clone(), P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { m.getVertexPosition(i, v); P.setXYZ(i, v.x, v.y, v.z); } g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); out.add(new THREE.Mesh(g.applyMatrix4(to.clone().multiply(m.matrixWorld)), m.material)); });
  return out;
}
/** Puts something into a scene of our own: its longest side becomes `size`, its middle goes to `at`. `x` and `y` say where its own right and up are to point. */
export function place(o: THREE.Object3D, name: string, size: number, at: [number, number, number], x: [number, number, number] = [1, 0, 0], y: [number, number, number] = [0, 1, 0]) {
  const g = new THREE.Group(), X = new THREE.Vector3(...x).normalize(), Z = X.clone().cross(new THREE.Vector3(...y)).normalize(); g.name = name; g.add(o); g.updateMatrixWorld(true); const own = new THREE.Box3().setFromObject(g, true).getSize(new THREE.Vector3());
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Z.clone().cross(X), Z)); g.scale.setScalar(size / Math.max(own.x, own.y, own.z)); g.updateMatrixWorld(true); const c = new THREE.Box3().setFromObject(g, true).getCenter(new THREE.Vector3()); g.position.set(...at).sub(c); return g;
}
/** One movement out of several that run side by side: each is repeated so often that all begin again together. */
export function together(name: string, seconds: number, list: [THREE.AnimationClip, number][]) {
  return new THREE.AnimationClip(name, seconds, list.flatMap(([clip, rounds]) => clip.tracks.map((t) => {
    const n = t.getValueSize(), last = t.times.length - 1, part = seconds / rounds / clip.duration, times: number[] = [], values: number[] = [];
    for (let r = 0; r < rounds; r++) for (let i = r ? 1 : 0; i <= last; i++) { times.push((r * clip.duration + t.times[i]) * part); values.push(...Array.from(t.values.slice(i * n, (i + 1) * n))); }
    return new (t.constructor as any)(t.name, times, values);
  })));
}
