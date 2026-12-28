import { OPEN, TURNS, ZOOM, type Body } from '../card.ts';

export const PLANTCELL: Body = {
  id: 'plantcell', words: [], stems: [], inside: ['wall', 'membrane', 'cytoplasm', 'nucleus', 'nucleolus', 'chromatin', 'rer', 'ribosome', 'golgi', 'mito', 'vacuole', 'chloroplast'],
  name: 'Paudhe ki koshika', ask: 'Koshika ke andar kaun kya kaam karta hai?', file: '/models/plantcell.glb',
  credit: 'BEXONIA / Carlos Daniel Canon C., Learn Biology', source: 'https://github.com/bexonia/learn-biology', licence: 'MIT', changed: 'fits',
  cutaway: { goes: ['wall_goes', 'membrane_goes', 'nucleus_goes', 'mito_goes', 'chloroplast_goes'], comes: [] },
  parts: ['wall', 'membrane', 'cytoplasm', 'nucleus', 'nucleolus', 'chromatin', 'rer', 'ribosome', 'golgi', 'mito', 'vacuole', 'chloroplast'].map((x) => ({ id: x, name: x, en: x, nodes: [x] })),
  names: {} as Body['names'], knobs: [OPEN, ...TURNS, ZOOM], facts: '', tries: [],
};
