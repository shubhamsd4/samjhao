/** The American bullfrog of https://github.com/henry-luo/polyanimal (MIT). --source needs its american-bullfrog.lod0.glb. */
import { animal, split } from './bones.ts';

export default async () => {
  const { scene, animations } = await animal('american-bullfrog.lod0.glb');
  // Its eyes, eardrums, nostrils and lips are pieces of their own, always in pairs, and known by where they sit.
  split(scene, ({ bone, island: { middle: m, triangles: n } }) => (/^Fore/.test(bone) ? 'frontlegs' : /^Hind.*(Foot|Ankle)$/.test(bone) ? 'feet' : /^Hind/.test(bone) ? 'hindlegs' : n > 5000 ? (bone === 'Skull' ? 'head' : bone === 'Gular' ? 'throat' : 'body') : m.x > 0.06 ? 'nostrils' : m.y > 0.06 ? 'eyes' : n > 500 ? 'eardrum' : m.x > 0.035 ? 'mouth' : 'head'));
  return { scene, animations };
};
