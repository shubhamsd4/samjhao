/** The car engine of https://github.com/w2576179344/engine-lab (MIT, commit c18b223). --source needs its kit.js and model.js. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { join, paint, record, script } from './record.ts';

/** Its 16 metals: red, green, blue, shine, roughness. */
const METALS = [[72, 79, 88, 0.68, 0.52], [139, 146, 151, 0.75, 0.43], [188, 191, 192, 0.87, 0.33], [216, 222, 229, 0.97, 0.17], [37, 45, 54, 0.48, 0.45], [198, 125, 64, 0.88, 0.32], [253, 95, 20, 0.52, 0.38], [234, 169, 69, 0.76, 0.29], [33, 38, 44, 0.18, 0.58], [10, 15, 22, 0.08, 0.65], [45, 106, 141, 0.7, 0.31], [207, 132, 72, 0.74, 0.43], [156, 94, 59, 0.81, 0.53], [225, 222, 204, 0.19, 0.31], [208, 51, 17, 0.46, 0.32], [49, 176, 160, 0.5, 0.35]];
export default async () => {
  await script('kit.js');
  // Small round things need fewer corners: a bolt is a few pixels wide on a phone.
  const kit = (globalThis as any).EngineKit, { Cylinder, Torus, Tube } = kit, few = (r: number, n: number) => Math.min(n, Math.max(6, Math.round(14 + r * 70)));
  kit.Cylinder = function (a: number, b: number, h: number, n: number, ...x: any[]) { return new Cylinder(a, b, h, few(Math.max(a, b), n), ...x); };
  kit.Torus = function (r: number, t: number, across: number, n: number, ...x: any[]) { return new Torus(r, t, t < 0.02 ? 4 : across, few(r, n), ...x); };
  kit.Tube = function (c: any, n: number, r: number, across: number, ...x: any[]) { return r < 0.015 && n > 60 ? new Tube(c, 54, r, 4, ...x) : new Tube(c, n, r, across, ...x); };
  await script('model.js');
  const made = (globalThis as any).Motor.create(), metals = METALS.map(([r, g, b, metalness, roughness]) => new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace), metalness: metalness * 0.75, roughness }));
  const scene = new THREE.Group(), of = (id: string) => scene.children.find((x) => x.name === id) ?? scene.add(Object.assign(new THREE.Group(), { name: id })).children.at(-1)!, count: Record<string, number> = {};
  // Its pieces: 0 is always there, 1 covers the inside, 2 is the face of the cut.
  const painted = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.62, roughness: 0.3 }), small = ['piston', 'rod', 'valves', 'timing', 'turbo'];
  // Two faces of the rod lie at exactly the same depth and would flicker.
  for (const b of made.batches) if (b.idKey === 'rod') for (const m of b.children) if (m.position.z === 0.036) m.position.z = 0.041;
  // Every second link of the chain takes the one after it along: half as many pieces to move, and nobody can tell.
  const chain = made.batches.filter((b: any) => b.idKey === 'timing' && b.moves).slice(0, -2) as any[], odd = new Set(chain.filter((_, i) => i % 2));
  made.apply({ angle: 0, explosion: 0, spool: 0, hidden: new Set(), solo: false, selected: '' });
  const next = (b: any) => { const i = chain.indexOf(b); if (i < 0) return []; const at = (x: any) => new THREE.Matrix4().compose(new THREE.Vector3().fromArray(x.position.toArray()), new THREE.Quaternion().fromArray(x.quaternion.toArray()), new THREE.Vector3(1, 1, 1)); return [at(chain[40]).invert().multiply(at(chain[41]))]; };
  const pairs = made.batches.filter((b: any) => !odd.has(b)).map((b: any) => { const kind = `${b.idKey}_${['', 'goes_', 'comes_'][b.show]}`, g = new THREE.Group(); g.name = `${kind}${(count[kind] = (count[kind] ?? 0) + 1)}`; const metal = (m: any) => metals[m.mat]; (b.moves && small.includes(b.idKey) ? [paint(b.children, metal, painted)] : join(b.children, metal)).forEach((m, i) => { m.name = `${g.name}_${i}`; g.add(m); });
    for (const more of next(b)) { const m = g.children[0] as THREE.Mesh; m.geometry = mergeGeometries([m.geometry, m.geometry.clone().applyMatrix4(more)])!; }
    of(b.idKey).add(g); return [b, g] as const; });
  // Every link of the chain looks the same. One that is sent back to the start would fly through the engine, so each keeps going round.
  const LOOP = 720;
  const set = (t: number) => {
    const angle = t * LOOP; made.apply({ angle, explosion: 0, spool: t * Math.PI * 8, hidden: new Set(), solo: false, selected: '' });
    const at = chain.map((l) => ({ p: l.position.toArray(), q: l.quaternion.toArray() })), gone = Math.floor((angle / 360) * 9 + 1e-9);
    for (const [b, g] of pairs) { const i = chain.indexOf(b), from = i < 0 ? { p: b.position.toArray(), q: b.quaternion.toArray() } : at[(((i - gone) % chain.length) + chain.length) % chain.length]; g.position.fromArray(from.p); g.quaternion.fromArray(from.q); g.scale.fromArray(b.scale.toArray()); }
  };
  return { scene, animations: [record('Four strokes', 4, 72, pairs.filter(([b]: any) => b.moves).map(([, g]: any) => g), set)] };
};
