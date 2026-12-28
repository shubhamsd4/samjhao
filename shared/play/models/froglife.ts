import { SPEED, TURNS, ZOOM, type Body } from '../card.ts';

export const FROGLIFE: Body = {
  id: 'froglife',
  words: ['tadpole', 'tadpoles', 'froglet', 'life frog', 'cycle frog', 'stages frog', 'lifecycle frog', 'metamorphosis frog', 'jeevan mendhak', 'jivan mendhak', 'cycle mendhak', 'jeevan mendak'],
  stems: ['मेंढक जीवन', 'मेढक जीवन', 'टैडपोल', 'ব্যাঙ জীবন', 'ব্যাঙাচি', 'தவளை வாழ்க்கை', 'தலைப்பிரட்டை', 'కప్ప జీవ', 'తోకకప్ప', 'बेडूक जीवन', 'बेडक जीवन', 'टॅडपोल', 'દેડક જીવન', 'ટેડપોલ', 'ಕಪ್ಪೆ ಜೀವನ', 'ಗೊದಮೊಟ್ಟೆ', 'തവള ജീവിത', 'വാൽമാക്രി', 'ਡੱਡੂ ਜੀਵਨ', 'ਟੈਡਪੋਲ', 'ବେଙ୍ଗ ଜୀବନ', 'ବେଙ୍ଗଫୁଲା'],
  inside: [], glow: 0.25, view: [0.08, 0.14, 1], best: { eggs: { turn: 6, tilt: 10, zoom: 88 }, tadpole: { turn: 0, tilt: 10, zoom: 88 }, legs: { turn: 0, tilt: 14, zoom: 88 }, froglet: { turn: 0, tilt: 14, zoom: 88 }, adult: { turn: 0, tilt: 10, zoom: 88 } },
  name: 'Mendhak ka jeevan chakra', ask: 'Tadpole mendhak kaise banta hai?', file: '/models/froglife.glb', clip: 'Stages',
  credit: 'Henry Luo, PolyAnimal', source: 'https://github.com/henry-luo/polyanimal', licence: 'MIT', changed: 'fits',
  parts: [
    { id: 'eggs', name: 'Ande', en: 'eggs', nodes: ['eggs'] },
    { id: 'tadpole', name: 'Tadpole', en: 'tadpole', nodes: ['tadpole'] },
    { id: 'legs', name: 'Pair wala tadpole', en: 'tadpole with legs', nodes: ['legs'] },
    { id: 'froglet', name: 'Chhota mendhak', en: 'froglet', nodes: ['froglet'] },
    { id: 'adult', name: 'Bada mendhak', en: 'adult frog', nodes: ['adult'] },
  ],
  names: {
    hi: ['अंडे', 'टैडपोल', 'पैर वाला टैडपोल', 'छोटा मेंढक', 'बड़ा मेंढक'],
    bn: ['ডিম', 'ব্যাঙাচি', 'পা-ওয়ালা ব্যাঙাচি', 'ছোট ব্যাঙ', 'বড় ব্যাঙ'],
    ta: ['முட்டைகள்', 'தலைப்பிரட்டை', 'கால் முளைத்த தலைப்பிரட்டை', 'இளம் தவளை', 'வளர்ந்த தவளை'],
    te: ['గుడ్లు', 'తోకకప్ప', 'కాళ్ళు వచ్చిన తోకకప్ప', 'పిల్ల కప్ప', 'పెద్ద కప్ప'],
    mr: ['अंडी', 'टॅडपोल', 'पाय फुटलेला टॅडपोल', 'छोटा बेडूक', 'मोठा बेडूक'],
    gu: ['ઈંડાં', 'ટેડપોલ', 'પગવાળો ટેડપોલ', 'નાનો દેડકો', 'મોટો દેડકો'],
    kn: ['ಮೊಟ್ಟೆಗಳು', 'ಗೊದಮೊಟ್ಟೆ', 'ಕಾಲು ಬಂದ ಗೊದಮೊಟ್ಟೆ', 'ಮರಿ ಕಪ್ಪೆ', 'ದೊಡ್ಡ ಕಪ್ಪೆ'],
    ml: ['മുട്ടകൾ', 'വാൽമാക്രി', 'കാലുള്ള വാൽമാക്രി', 'കുഞ്ഞു തവള', 'വലിയ തവള'],
    pa: ['ਅੰਡੇ', 'ਟੈਡਪੋਲ', 'ਲੱਤਾਂ ਵਾਲਾ ਟੈਡਪੋਲ', 'ਛੋਟਾ ਡੱਡੂ', 'ਵੱਡਾ ਡੱਡੂ'],
    od: ['ଅଣ୍ଡା', 'ବେଙ୍ଗଫୁଲା', 'ଗୋଡ଼ ଥିବା ବେଙ୍ଗଫୁଲା', 'ଛୋଟ ବେଙ୍ଗ', 'ବଡ଼ ବେଙ୍ଗ'],
  },
  knobs: [SPEED, ...TURNS, ZOOM],
  facts: 'Five stages of a bullfrog in a ring, clockwise: eggs at the top, tadpole at the upper right, tadpole with hind legs at the lower right, froglet at the lower left, adult frog at the upper left, and an arrow from each to the next. This change is called metamorphosis. Eggs: laid in water in clumps; each dark ball is the young one, in clear jelly that protects it. Tadpole: has a tail and no legs, swims, breathes with gills, eats mostly tiny water plants. Tadpole with legs: the hind legs come first, then the front legs. Froglet: has four legs, breathes with lungs, and its tail is shrinking away: a small stump is left. Adult: no tail, lives on land and in water, and the female lays eggs, so the ring begins again. For many frogs all this takes 2 to 4 months; a bullfrog may stay a tadpole for a year or longer. Sizes are NOT true to life: an egg is only a few millimetres. The gills are inside the body and cannot be seen here, and the model does not show one stage turning into the next: say so if asked. For the parts of the frog there is the model frog.',
  tries: ['Saare stage dikhao', 'Tadpole saans kaise leta hai?', 'Pehle kaunse pair aate hain?', 'Poonchh kahan chali jaati hai?'],
};
