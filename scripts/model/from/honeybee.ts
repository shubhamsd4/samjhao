/** The honeybee of https://github.com/henry-luo/polyanimal (MIT; two photographs it was coloured from are CC0). --source needs its honeybee.lod0.glb. */
import { animal, slower, split } from './bones.ts';

export default async () => {
  const { scene, animations } = await animal('honeybee.lod0.glb');
  split(scene, ({ bone, material }) => (/^Leg[LR]2/.test(bone) ? 'pollenlegs' : /^Leg/.test(bone) ? 'legs' : material === 'foreFilm' ? 'forewings' : material === 'hindFilm' ? 'hindwings' : /^Abdomen/.test(bone) ? 'abdomen' : /^(Scape|Club)/.test(bone) ? 'antennae' : bone !== 'Head' ? 'thorax' : material === 'facets' ? 'eyes' : 'head'));
  slower(animations, 'hover', 4);
  return { scene, animations };
};
