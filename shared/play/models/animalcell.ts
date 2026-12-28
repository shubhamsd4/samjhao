import { MOMENT, OPEN, SPEED, TURNS, ZOOM, type Body } from '../card.ts';

export const ANIMALCELL: Body = {
  id: 'animalcell', words: [], stems: [], inside: ['membrane', 'cytoplasm', 'nucleus', 'nucleolus', 'chromatin', 'rer', 'ser', 'ribosome', 'golgi', 'mito', 'lysosome', 'centriole', 'vesicle'],
  name: 'Jantu koshika', ask: 'Koshika ke andar kaun kya kaam karta hai?', file: '/models/animalcell.glb',
  credit: 'BEXONIA / Carlos Daniel Canon C., Learn Biology', source: 'https://github.com/bexonia/learn-biology', licence: 'MIT', changed: 'fits',
  cutaway: { goes: ['membrane_goes', 'nucleus_goes', 'mito_goes', 'lysosome_goes'], comes: [] },
  parts: ['membrane', 'cytoplasm', 'nucleus', 'nucleolus', 'chromatin', 'rer', 'ser', 'ribosome', 'golgi', 'mito', 'lysosome', 'centriole', 'vesicle'].map((x) => ({ id: x, name: x, en: x, nodes: [x] })),
  names: {} as Body['names'], knobs: [OPEN, SPEED, MOMENT, ...TURNS, ZOOM], facts: '', tries: [],
};
