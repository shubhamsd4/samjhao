/** Five stages of the American bullfrog of https://github.com/henry-luo/polyanimal (MIT) in a ring. The arrows are ours. --source needs egg-, tadpole- and metamorph-american-bullfrog.lod0.glb, froglet- and american-bullfrog.lod1.glb. */
import * as THREE from 'three';
import { animal, place, still, together } from './bones.ts';
import { arrow } from './cycle.ts';

export default async () => {
  const egg = await animal('egg-american-bullfrog.lod0.glb'), tadpole = await animal('tadpole-american-bullfrog.lod0.glb', 'tadpole'), legs = await animal('metamorph-american-bullfrog.lod0.glb', 'legs'), froglet = await animal('froglet-american-bullfrog.lod1.glb', 'froglet'), adult = await animal('american-bullfrog.lod1.glb', 'adult'), scene = new THREE.Group();
  // Frogs lay eggs in clumps, so one egg becomes many.
  const one = still(egg.scene), clump = new THREE.Group(), wide = new THREE.Box3().setFromObject(one).getSize(new THREE.Vector3()).x * 0.8;
  for (const [x, y, z] of [[0, 0, 0.5], [1, 0.1, 0.2], [-1, 0, 0.2], [0.5, 0.85, 0.1], [-0.5, 0.88, 0.2], [0.5, -0.86, 0.2], [-0.5, -0.84, 0.1], [1.5, 0.9, -0.4], [-1.5, 0.8, -0.4], [1.5, -0.8, -0.4], [-1.5, -0.85, -0.3], [0, 1.6, -0.5], [0, -1.6, -0.4]]) { const c = one.clone(); c.position.set(x * wide, y * wide, z * wide); c.rotation.set(x * 0.5, y + x, z); clump.add(c); }
  const at = (d: number): [number, number, number] => [Math.cos((d * Math.PI) / 180) * 1.75, Math.sin((d * Math.PI) / 180) * 1.4, 0], side: [number, number, number] = [0.85, 0, 0.5];
  scene.add(place(clump, 'eggs', 0.85, at(90)), place(tadpole.scene, 'tadpole', 1.3, at(18), side, [0, 1, 0.12]), place(legs.scene, 'legs', 1.3, at(-54), side, [0, 1, 0.12]), place(froglet.scene, 'froglet', 0.95, at(-126), side, [0, 1, 0.2]), place(adult.scene, 'adult', 1.45, at(162), side, [0, 1, 0.2]));
  for (const from of [68, -5, -76, -147, -222]) scene.add(arrow(1.62, 1.3, from, from - 22));
  const move = (a: typeof egg, name: string) => a.animations.find((c) => c.name === name)!;
  return { scene, animations: [together('Stages', 7, [[move(tadpole, 'swim'), 4], [move(legs, 'swim'), 4], [move(froglet, 'idle'), 2], [move(adult, 'idle'), 2]])] };
};
