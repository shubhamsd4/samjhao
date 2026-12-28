import { APART, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [{ id: 'fly', file: 'hover', en: 'it flies', turn: 37, tilt: 37 }, { id: 'sit', file: 'idle', en: 'it sits and opens and shuts its wings a little', turn: 37, tilt: 37 }];
export const BUTTERFLY: Body = {
  id: 'butterfly', words: ['butterfly', 'butterflies', 'titli', 'titliyan', 'titliyaan', 'titliyon'], stems: ['तितल', 'बटरफ्लाई', 'প্রজাপতি', 'பட்டாம்பூச்சி', 'வண்ணத்துப்பூச்சி', 'సీతాకోక', 'फुलपाख', 'પતંગિય', 'ಚಿಟ್ಟೆ', 'ചിത്രശലഭ', 'പൂമ്പാറ്റ', 'ਤਿਤਲ', 'ପ୍ରଜାପତି'],
  inside: [], view: [0.75, 0.95, 1], best: { legs: { turn: 60, tilt: 4 }, tongue: { turn: 62, tilt: 8, zoom: 120 }, head: { turn: 48, tilt: 24 }, eyes: { turn: 52, tilt: 22, zoom: 125 }, thorax: { turn: 25, tilt: 58 }, abdomen: { turn: 140, tilt: 50 } },
  name: 'Titli', ask: 'Titli ke pankh kitne hote hain?', file: '/models/butterfly.glb', clips: CLIPS,
  credit: 'Henry Luo; wings: The Trustees of the Natural History Museum, London, BMNHE_1084121_53282', source: 'https://github.com/henry-luo/polyanimal', licence: 'MIT, wings CC BY 4.0', changed: 'fits',
  parts: [
    { id: 'head', name: 'Sir', en: 'head', nodes: ['head'] },
    { id: 'eyes', name: 'Aankhein', en: 'compound eyes', nodes: ['eyes'] },
    { id: 'antennae', name: 'Antenna', en: 'antennae', nodes: ['antennae'] },
    { id: 'tongue', name: 'Nali jaisi jeebh', en: 'proboscis', nodes: ['tongue'] },
    { id: 'thorax', name: 'Chhaati (thorax)', en: 'thorax', nodes: ['thorax'] },
    { id: 'abdomen', name: 'Pet (abdomen)', en: 'abdomen', nodes: ['abdomen'] },
    { id: 'forewings', name: 'Aage ke pankh', en: 'forewings', nodes: ['forewings'] },
    { id: 'hindwings', name: 'Peeche ke pankh', en: 'hindwings', nodes: ['hindwings'] },
    { id: 'legs', name: 'Pair', en: 'legs', nodes: ['legs'] },
  ],
  names: {
    hi: ['सिर', 'आँखें', 'एंटीना', 'नली जैसी जीभ', 'वक्ष', 'पेट', 'आगे के पंख', 'पीछे के पंख', 'पैर'],
    bn: ['মাথা', 'চোখ', 'শুঁড়', 'নলের মতো জিভ', 'বুক', 'পেট', 'সামনের ডানা', 'পিছনের ডানা', 'পা'],
    ta: ['தலை', 'கண்கள்', 'உணர்கொம்புகள்', 'உறிஞ்சு குழல்', 'மார்பு', 'வயிறு', 'முன் இறக்கைகள்', 'பின் இறக்கைகள்', 'கால்கள்'],
    te: ['తల', 'కళ్ళు', 'స్పర్శకాలు', 'గొట్టం లాంటి నాలుక', 'వక్షం', 'పొట్ట', 'ముందు రెక్కలు', 'వెనక రెక్కలు', 'కాళ్ళు'],
    mr: ['डोकं', 'डोळे', 'मिशा', 'नळीसारखी सोंड', 'छाती', 'पोट', 'पुढचे पंख', 'मागचे पंख', 'पाय'],
    gu: ['માથું', 'આંખો', 'એન્ટેના', 'નળી જેવી જીભ', 'છાતી', 'પેટ', 'આગળની પાંખો', 'પાછળની પાંખો', 'પગ'],
    kn: ['ತಲೆ', 'ಕಣ್ಣುಗಳು', 'ಮೀಸೆಗಳು', 'ಕೊಳವೆಯಂಥ ನಾಲಿಗೆ', 'ಎದೆ', 'ಹೊಟ್ಟೆ', 'ಮುಂದಿನ ರೆಕ್ಕೆಗಳು', 'ಹಿಂದಿನ ರೆಕ್ಕೆಗಳು', 'ಕಾಲುಗಳು'],
    ml: ['തല', 'കണ്ണുകൾ', 'സ്പർശിനികൾ', 'കുഴൽ പോലുള്ള നാവ്', 'ഉരസ്സ്', 'ഉദരം', 'മുൻചിറകുകൾ', 'പിൻചിറകുകൾ', 'കാലുകൾ'],
    pa: ['ਸਿਰ', 'ਅੱਖਾਂ', 'ਐਂਟੀਨਾ', 'ਨਲੀ ਵਰਗੀ ਜੀਭ', 'ਛਾਤੀ', 'ਪੇਟ', 'ਅਗਲੇ ਖੰਭ', 'ਪਿਛਲੇ ਖੰਭ', 'ਲੱਤਾਂ'],
    od: ['ମୁଣ୍ଡ', 'ଆଖି', 'ଶୁଙ୍ଗ', 'ନଳୀ ଭଳି ଜିଭ', 'ଛାତି', 'ପେଟ', 'ଆଗ ଡେଣା', 'ପଛ ଡେଣା', 'ଗୋଡ଼'],
  },
  knobs: [{ ...MOVE(CLIPS), value: 1 }, APART, SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'A monarch butterfly, an insect: three body parts (head, thorax, abdomen), six legs, two antennae, four wings. Wings and legs all grow from the thorax. It flies in one place here; one beat takes about 0.8 seconds, several times slower than in life. In flight moment 4 has the wings high up and moment 12 low down. The coiled tube under the head is the proboscis: it uncoils to drink nectar from flowers. The antennae smell and help with balance. The wings are covered with tiny scales, which give the colour. The two front legs are small and folded near the head, so it seems to have four legs: count carefully. The orange warns birds that it tastes bad, because the caterpillar ate milkweed. The monarch lives mostly in the Americas; in India the plain tiger and the striped tiger look much like it. The model shows no organs inside, no single scales, and does not drink or uncoil its tongue: say so if asked. It has one stage only, the adult; for egg, caterpillar and chrysalis there is the model butterflylife.',
  tries: ['Titli ke pair kahan se nikalte hain?', 'Pankh dheere chalao', 'Titli ras kaise peeti hai?', 'Upar se dikhao'],
};
