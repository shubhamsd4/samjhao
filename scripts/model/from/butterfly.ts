/** The monarch of https://github.com/henry-luo/polyanimal (MIT; the wing picture: Natural History Museum, London, CC BY 4.0). --source needs its monarch.lod0.glb. */
import { animal, slower, split } from './bones.ts';

export default async () => {
  const { scene, animations } = await animal('monarch.lod0.glb');
  split(scene, ({ bone, material, island }) => (/^Leg/.test(bone) ? 'legs' : /^Forewing/.test(bone) ? 'forewings' : /^Hindwing/.test(bone) ? 'hindwings' : /^Gaster/.test(bone) ? 'abdomen' : /^(Scape|Flagellum)/.test(bone) ? 'antennae' : bone !== 'Head' ? 'thorax' : material === 'eye' ? 'eyes' : material === 'shell' && island.size.z < 0.0005 ? 'tongue' : 'head'));
  // Its wings beat three times a second: too fast to see, and restless beside a teacher who is speaking.
  slower(animations, 'hover', 2.5);
  return { scene, animations };
};
