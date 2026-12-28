/** The car engine of https://github.com/w2576179344/engine-lab (MIT, commit c18b223). --source needs its kit.js and model.js. */
import * as THREE from 'three';
import { join, record, script } from './record.ts';

/** Its 16 metals: red, green, blue, shine, roughness. */
const METALS = [[72, 79, 88, 0.68, 0.52], [139, 146, 151, 0.75, 0.43], [188, 191, 192, 0.87, 0.33], [216, 222, 229, 0.97, 0.17], [37, 45, 54, 0.48, 0.45], [198, 125, 64, 0.88, 0.32], [253, 95, 20, 0.52, 0.38], [234, 169, 69, 0.76, 0.29], [33, 38, 44, 0.18, 0.58], [10, 15, 22, 0.08, 0.65], [45, 106, 141, 0.7, 0.31], [207, 132, 72, 0.74, 0.43], [156, 94, 59, 0.81, 0.53], [225, 222, 204, 0.19, 0.31], [208, 51, 17, 0.46, 0.32], [49, 176, 160, 0.5, 0.35]];
export default async () => {
  await script('kit.js'); await script('model.js');
  const made = (globalThis as any).Motor.create(), metals = METALS.map(([r, g, b, metalness, roughness]) => new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace), metalness: metalness * 0.75, roughness }));
  const scene = new THREE.Group(), of = (id: string) => scene.children.find((x) => x.name === id) ?? scene.add(Object.assign(new THREE.Group(), { name: id })).children.at(-1)!, count: Record<string, number> = {};
  // Its pieces: 0 is always there, 1 covers the inside, 2 is the face of the cut.
  const pairs = made.batches.map((b: any) => { const kind = `${b.idKey}_${['', 'goes_', 'comes_'][b.show]}`, g = new THREE.Group(); g.name = `${kind}${(count[kind] = (count[kind] ?? 0) + 1)}`; join(b.children, (m) => metals[m.mat]).forEach((m, i) => { m.name = `${g.name}_${i}`; g.add(m); }); of(b.idKey).add(g); return [b, g] as const; });
  // Every link of the chain looks the same. One that is sent back to the start would fly through the engine, so each keeps going round.
  const links = pairs.filter(([b]: any) => b.idKey === 'timing' && b.moves).map(([b]: any) => b).slice(0, -2) as any[], LOOP = 720;
  const set = (t: number) => {
    const angle = t * LOOP; made.apply({ angle, explosion: 0, spool: t * Math.PI * 8, hidden: new Set(), solo: false, selected: '' });
    const at = links.map((l) => ({ p: l.position.toArray(), q: l.quaternion.toArray() })), gone = Math.floor((angle / 360) * 9 + 1e-9);
    for (const [b, g] of pairs) { const i = links.indexOf(b), from = i < 0 ? { p: b.position.toArray(), q: b.quaternion.toArray() } : at[(((i - gone) % links.length) + links.length) % links.length]; g.position.fromArray(from.p); g.quaternion.fromArray(from.q); g.scale.fromArray(b.scale.toArray()); }
  };
  return { scene, animations: [record('Four strokes', 4, 72, pairs.filter(([b]: any) => b.moves).map(([, g]: any) => g), set)] };
};
