/** The brain in its lobes and deep parts. See human-atlas.ts for where the shapes come from. */
import * as THREE from 'three';
import { atlas, clay, part, split } from './human-atlas.ts';

export default async () => {
  const { shape } = await atlas(), scene = new THREE.Group(), both = (names: string) => new RegExp(`^((Left|Right) )?(${names})$`);
  // The band above the corpus callosum belongs to the frontal lobe in front and to the parietal lobe behind.
  const [bandFront, bandBack] = split(await shape(both('cingulate gyrus')), (p) => p.z + 0.02);
  const frontal = clay('#c4707c', 0.5), parietal = clay('#5f93b0', 0.5);
  part(scene, 'frontal', [await shape(both('superior frontal gyrus|middle frontal gyrus|inferior frontal gyrus|precentral gyrus|Orbital gyrus')), frontal], [bandFront, frontal]);
  part(scene, 'parietal', [await shape(both('postcentral gyrus|superior parietal lobule|supramarginal gyrus|angular gyrus')), parietal], [bandBack, parietal]);
  part(scene, 'temporal', [await shape(/superior temporal gyrus$|(middle|inferior) temporal gyrus$|fusiform gyrus$|parahippocampal gyrus$/), clay('#6f9d6a', 0.5)]);
  part(scene, 'occipital', [await shape(/occipital lobe$/), clay('#8a72ad', 0.5)]);
  part(scene, 'cerebellum', [await shape(/^Cerebellum$/), clay('#b08a68', 0.55)]);
  part(scene, 'brainstem', [await shape(/^(Midbrain|Peduncle of midbrain|Pons|Medulla oblongata)$|(superior|inferior) colliculus$/), clay('#c9a877', 0.5)]);
  part(scene, 'callosum', [await shape(/^Corpus callosum$/), clay('#d8cbb0', 0.5)]);
  part(scene, 'thalamus', [await shape(both('thalamus')), clay('#a14b5b', 0.5)]);
  part(scene, 'hypothalamus', [await shape(/^(Hypothalamus|Tuber cinereum|Mammillary body)$/), clay('#3f8f86', 0.5)]);
  part(scene, 'pituitary', [await shape(/^Pituitary gland$/), clay('#7c4fa0', 0.45)]);
  part(scene, 'hippocampus', [await shape(both('hippocampus')), clay('#4a78b8', 0.5)]);
  part(scene, 'whitematter', [await shape(/^White matter of/), clay('#d9cdb9', 0.6)]);
  part(scene, 'others', [await shape(/fornix of forebrain$|^Septum of telencephalon$|^Optic chiasm$|^(Left|Right) optic tract$|^Pineal body$/), clay('#c7b79c', 0.6)]);
  return { scene, animations: [] };
};
