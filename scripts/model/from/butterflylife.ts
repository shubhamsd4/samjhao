/** The four stages of the monarch of https://github.com/henry-luo/polyanimal (MIT; the wing picture: Natural History Museum, London, CC BY 4.0) in a ring. The leaves, the twig and the arrows are ours. --source needs egg-monarch-140.lod1.glb, larva-monarch.lod1.glb, pupa-jade.lod0.glb and monarch.lod1.glb. */
import * as THREE from 'three';
import { animal, place, still, together } from './bones.ts';
import { arrow, leaf, twig } from './cycle.ts';

export default async () => {
  const egg = await animal('egg-monarch-140.lod1.glb'), larva = await animal('larva-monarch.lod1.glb', 'larva'), pupa = await animal('pupa-jade.lod0.glb'), adult = await animal('monarch.lod1.glb', 'adult'), scene = new THREE.Group();
  const under = leaf(1.12, 0.6), bed = leaf(2, 0.7), hold = twig(1.1, 0.045); under.position.set(0, 1.12, 0); under.rotation.set(0.35, -0.3, 0); bed.position.set(1.72, -0.28, 0); bed.rotation.set(0.3, 0.45, 0); hold.position.set(0, -0.72, 0);
  scene.add(place(still(egg.scene), 'egg', 0.62, [0, 1.42, 0]), place(larva.scene, 'caterpillar', 1.45, [1.72, 0.02, 0], [0.88, 0, 0.47]), place(still(pupa.scene), 'chrysalis', 1.05, [0, -1.27, 0]), place(adult.scene, 'adult', 1.9, [-1.72, 0, 0], [0.3, 0.88, -0.3], [-0.12, 0.38, 0.9]), under, bed, hold);
  for (const [from, to] of [[60, 28], [-30, -62], [-118, -150], [152, 122]]) scene.add(arrow(1.3, 1.15, from, to));
  const move = (a: typeof larva) => a.animations.find((c) => c.name === 'idle')!;
  return { scene, animations: [together('Stages', 6.4, [[move(larva), 1], [move(adult), 2]])] };
};
