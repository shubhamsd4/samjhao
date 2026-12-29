import { APART, MOMENT, SPEED, TURNS, ZOOM, type Body } from '../card.ts';

export const HONEYBEE: Body = {
  id: 'honeybee', words: ['bee', 'bees', 'honeybee', 'honeybees', 'madhumakkhi', 'madhumakhi', 'madhumakkhiyan', 'madhumakkhiyon', 'pollen carry', 'pollen carries'], stems: ['मधुमक्ख', 'मधु मक्ख', 'মৌমাছি', 'தேனீ', 'తేనెటీగ', 'मधमाश', 'મધમાખ', 'ಜೇನುನೊಣ', 'ಜೇನ್ನೊಣ', 'ಜೇನುಹುಳ', 'തേനീച്ച', 'ਮਧੂ ਮੱਖੀ', 'ਮਧੂਮੱਖੀ', 'ମହୁମାଛି', 'மகரந்த எடுத்து', 'ಪರಾಗ ಹೋಗು', 'ପରାଗରେଣୁ ନେଇ', 'ਸ਼ਹਿਦ ਮੱਖੀ'],
  inside: [], view: [0.95, 0.55, 1], best: { head: { turn: 48, tilt: 18 }, eyes: { turn: 60, tilt: 18 }, antennae: { turn: 48, tilt: 28 }, thorax: { turn: 50, tilt: 40 }, abdomen: { turn: 105, tilt: 24 }, forewings: { turn: 40, tilt: 48 }, hindwings: { turn: 150, tilt: 48 }, legs: { turn: 65, tilt: 4 }, pollenlegs: { turn: 95, tilt: 0, zoom: 62 } },
  name: 'Madhumakkhi', ask: 'Madhumakkhi phoolon se kya le jaati hai?', file: '/models/honeybee.glb', clip: 'hover',
  credit: 'Henry Luo, PolyAnimal', source: 'https://github.com/henry-luo/polyanimal', licence: 'MIT', changed: 'fits',
  parts: [
    { id: 'head', name: 'Sir', en: 'head', nodes: ['head'] },
    { id: 'eyes', name: 'Aankhein', en: 'compound eyes', nodes: ['eyes'] },
    { id: 'antennae', name: 'Antenna', en: 'antennae', nodes: ['antennae'] },
    { id: 'thorax', name: 'Chhaati (thorax)', en: 'thorax', nodes: ['thorax'] },
    { id: 'abdomen', name: 'Pet (abdomen)', en: 'abdomen', nodes: ['abdomen'] },
    { id: 'forewings', name: 'Aage ke pankh', en: 'forewings', nodes: ['forewings'] },
    { id: 'hindwings', name: 'Peeche ke pankh', en: 'hindwings', nodes: ['hindwings'] },
    { id: 'legs', name: 'Aage aur beech ke pair', en: 'front and middle legs', nodes: ['legs'] },
    { id: 'pollenlegs', name: 'Paraag wale pichhle pair', en: 'hind legs that carry pollen', nodes: ['pollenlegs'] },
  ],
  names: {
    hi: ['सिर', 'आँखें', 'एंटीना', 'वक्ष', 'पेट', 'आगे के पंख', 'पीछे के पंख', 'आगे और बीच के पैर', 'पराग वाले पिछले पैर'],
    bn: ['মাথা', 'চোখ', 'শুঁড়', 'বুক', 'পেট', 'সামনের ডানা', 'পিছনের ডানা', 'সামনের ও মাঝের পা', 'পরাগ বওয়া পিছনের পা'],
    ta: ['தலை', 'கண்கள்', 'உணர்கொம்புகள்', 'மார்பு', 'வயிறு', 'முன் இறக்கைகள்', 'பின் இறக்கைகள்', 'முன், நடுக் கால்கள்', 'மகரந்தம் சுமக்கும் பின் கால்கள்'],
    te: ['తల', 'కళ్ళు', 'స్పర్శకాలు', 'వక్షం', 'పొట్ట', 'ముందు రెక్కలు', 'వెనక రెక్కలు', 'ముందు, మధ్య కాళ్ళు', 'పుప్పొడి మోసే వెనక కాళ్ళు'],
    mr: ['डोकं', 'डोळे', 'मिशा', 'छाती', 'पोट', 'पुढचे पंख', 'मागचे पंख', 'पुढचे आणि मधले पाय', 'पराग वाहणारे मागचे पाय'],
    gu: ['માથું', 'આંખો', 'એન્ટેના', 'છાતી', 'પેટ', 'આગળની પાંખો', 'પાછળની પાંખો', 'આગળના અને વચલા પગ', 'પરાગ લઈ જતા પાછલા પગ'],
    kn: ['ತಲೆ', 'ಕಣ್ಣುಗಳು', 'ಮೀಸೆಗಳು', 'ಎದೆ', 'ಹೊಟ್ಟೆ', 'ಮುಂದಿನ ರೆಕ್ಕೆಗಳು', 'ಹಿಂದಿನ ರೆಕ್ಕೆಗಳು', 'ಮುಂದಿನ, ಮಧ್ಯದ ಕಾಲುಗಳು', 'ಪರಾಗ ಹೊರುವ ಹಿಂಗಾಲುಗಳು'],
    ml: ['തല', 'കണ്ണുകൾ', 'സ്പർശിനികൾ', 'ഉരസ്സ്', 'ഉദരം', 'മുൻചിറകുകൾ', 'പിൻചിറകുകൾ', 'മുന്നിലെയും നടുവിലെയും കാലുകൾ', 'പൂമ്പൊടി ചുമക്കുന്ന പിൻകാലുകൾ'],
    pa: ['ਸਿਰ', 'ਅੱਖਾਂ', 'ਐਂਟੀਨਾ', 'ਛਾਤੀ', 'ਪੇਟ', 'ਅਗਲੇ ਖੰਭ', 'ਪਿਛਲੇ ਖੰਭ', 'ਅਗਲੀਆਂ ਤੇ ਵਿਚਕਾਰਲੀਆਂ ਲੱਤਾਂ', 'ਪਰਾਗ ਵਾਲੀਆਂ ਪਿਛਲੀਆਂ ਲੱਤਾਂ'],
    od: ['ମୁଣ୍ଡ', 'ଆଖି', 'ଶୁଙ୍ଗ', 'ଛାତି', 'ପେଟ', 'ଆଗ ଡେଣା', 'ପଛ ଡେଣା', 'ଆଗ ଓ ମଝି ଗୋଡ଼', 'ପରାଗ ବୋହୁଥିବା ପଛ ଗୋଡ଼'],
  },
  knobs: [APART, SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'A western honeybee, a worker, flying in one place. It is the kind most kept for honey, in India too; the wild Indian honeybee is a little smaller with the same parts. An insect: head, thorax, abdomen, six legs, four wings, two antennae. All wings and legs grow from the thorax. The wings are clear, with fine veins; in life they beat more than 200 times a second, here very much slower so that they can be seen. Workers are all female. A bee drinks nectar and carries it in a honey stomach inside the abdomen; pollen sticks to its hairs and it packs the pollen onto its broad hind legs. By going from flower to flower it brings pollen along: this is pollination, which many fruits and seeds need. The antennae smell and feel. The sting is at the end of the abdomen, hidden inside. The model does not show the sting, the tongue in use, a load of pollen, a flower, the hive, or organs inside: say so if asked. Bees sting mostly to defend themselves: tell children to stay calm and keep away from a hive.',
  tries: ['Madhumakkhi ke kitne pankh hote hain?', 'Paraag kahan rakhti hai?', 'Upar se dikhao', 'Pankh dheere chalao'],
};
