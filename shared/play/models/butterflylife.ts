import { TURNS, ZOOM, type Body } from '../card.ts';

export const BUTTERFLYLIFE: Body = {
  id: 'butterflylife',
  words: ['caterpillar', 'caterpillars', 'chrysalis', 'metamorphosis', 'life butterfly', 'cycle butterfly', 'stages butterfly', 'lifecycle butterfly', 'jeevan titli', 'jivan titli', 'cycle titli', 'illi', 'egg butterfly', 'eggs butterfly', 'anda titli', 'ande titli'],
  stems: ['तितल जीवन', 'इल्ली', 'প্রজাপতি জীবন', 'শুঁয়োপোকা', 'শুঁয়াপোকা', 'பட்டாம்பூச்சி வாழ்க்கை', 'வண்ணத்துப்பூச்சி வாழ்க்கை', 'கம்பளிப்பூச்சி', 'సీతాకోక జీవ', 'గొంగళి', 'फुलपाख जीवन', 'सुरवंट', 'પતંગિય જીવન', 'ઈયળ', 'ಚಿಟ್ಟೆ ಜೀವನ', 'ಕಂಬಳಿಹುಳ', 'ചിത്രശലഭ ജീവിത', 'പൂമ്പാറ്റ ജീവിത', 'ശലഭപ്പുഴു', 'ਤਿਤਲ ਜੀਵਨ', 'ਸੁੰਡੀ', 'ପ୍ରଜାପତି ଜୀବନ', 'ସଁବାଳୁଆ', 'अंड तितल', 'ডিম প্রজাপতি', 'முட்டை பட்டாம்பூச்சி', 'முட்டை வண்ணத்துப்பூச்சி', 'గుడ్డు సీతాకోక', 'अंड फुलपाख', 'ઈંડા પતંગિય', 'ಮೊಟ್ಟೆ ಚಿಟ್ಟೆ', 'മുട്ട ചിത്രശലഭ', 'മുട്ട പൂമ്പാറ്റ', 'ਅੰਡ ਤਿਤਲ', 'ଅଣ୍ଡା ପ୍ରଜାପତି'],
  inside: [], glow: 0.25, view: [0.12, 0.16, 1], best: { egg: { turn: 10, tilt: 14, zoom: 88 }, caterpillar: { turn: 10, tilt: 16, zoom: 88 }, chrysalis: { turn: 10, tilt: 6, zoom: 88 }, adult: { turn: 0, tilt: 8, zoom: 88 } },
  name: 'Titli ka jeevan chakra', ask: 'Anda titli kaise banta hai?', file: '/models/butterflylife.glb', clip: 'Stages',
  credit: 'Henry Luo; wings: The Trustees of the Natural History Museum, London, BMNHE_1084121_53282', source: 'https://github.com/henry-luo/polyanimal', licence: 'MIT, wings CC BY 4.0', changed: 'fits',
  parts: [
    { id: 'egg', name: 'Anda', en: 'egg', nodes: ['egg'] },
    { id: 'caterpillar', name: 'Illi (caterpillar)', en: 'caterpillar', nodes: ['caterpillar'] },
    { id: 'chrysalis', name: 'Pyupa (chrysalis)', en: 'chrysalis', nodes: ['chrysalis'] },
    { id: 'adult', name: 'Titli', en: 'adult butterfly', nodes: ['adult'] },
  ],
  names: {
    hi: ['अंडा', 'इल्ली', 'प्यूपा', 'तितली'],
    bn: ['ডিম', 'শুঁয়োপোকা', 'পিউপা', 'প্রজাপতি'],
    ta: ['முட்டை', 'கம்பளிப்பூச்சி', 'கூட்டுப்புழு', 'பட்டாம்பூச்சி'],
    te: ['గుడ్డు', 'గొంగళి పురుగు', 'ప్యూపా', 'సీతాకోకచిలుక'],
    mr: ['अंडं', 'सुरवंट', 'कोष', 'फुलपाखरू'],
    gu: ['ઈંડું', 'ઈયળ', 'કોશેટો', 'પતંગિયું'],
    kn: ['ಮೊಟ್ಟೆ', 'ಕಂಬಳಿಹುಳು', 'ಪ್ಯೂಪಾ', 'ಚಿಟ್ಟೆ'],
    ml: ['മുട്ട', 'പുഴു', 'പ്യൂപ്പ', 'ചിത്രശലഭം'],
    pa: ['ਅੰਡਾ', 'ਸੁੰਡੀ', 'ਪਿਊਪਾ', 'ਤਿਤਲੀ'],
    od: ['ଅଣ୍ଡା', 'ସଁବାଳୁଆ', 'ପ୍ୟୁପା', 'ପ୍ରଜାପତି'],
  },
  knobs: [...TURNS, ZOOM],
  facts: 'The four stages of a monarch butterfly in a ring, clockwise: the egg at the top, the caterpillar (larva) on the right, the chrysalis (pupa) at the bottom, the adult butterfly on the left, and an arrow from each to the next. This is complete metamorphosis. Egg: laid on a milkweed leaf, opens after about 4 days. Caterpillar: eats milkweed leaves, grows for about 2 weeks and sheds its skin several times. Chrysalis: hangs still for 1 to 2 weeks while the body inside is rebuilt; it does not eat. Adult: comes out, spreads and dries its wings, drinks nectar, and the female lays eggs, so the ring begins again. The times are for warm weather. Sizes are NOT true to life: the real egg is about 1 mm, the caterpillar grows to 4 or 5 cm, the chrysalis is 2 to 3 cm, the wings open to about 10 cm. The model does not show one stage turning into the next, the inside of the chrysalis, or the skin being shed: say so if asked. For the parts of the butterfly there is the model butterfly.',
  tries: ['Chaaron stage dikhao', 'Illi kya khaati hai?', 'Pyupa ke andar kya hota hai?', 'Anda kahan diya jaata hai?'],
};
