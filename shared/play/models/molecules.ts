import { TURNS, ZOOM, type Body } from '../card.ts';

export const MOLECULES: Body = {
  id: 'molecules', near: 0.2, glow: 0.2, inside: [], view: [0, 0.12, 1],
  words: ['molecule', 'molecules', 'molecular', 'covalent bond', 'covalent bonds', 'chemical bond', 'chemical bonds', 'chemical bonding', 'covalent bonding', 'h2o', 'h₂o', 'अणु', 'अणुओं', 'রেণু', 'অণু', 'অণুর', 'అణువు', 'అణువులు', 'અણુ', 'ಅಣು', 'ಅಣುಗಳು', 'ਅਣੂ', 'ଅଣୁ'],
  stems: ['सहसंयोजक', 'रेणू', 'সমযোজী', 'மூலக்கூறு', 'సమయోజనీయ', 'સહસંયોજક', 'ಸಹವೇಲೆನ್ಸಿ', 'തന്മാത്ര', 'ਸਹਿਸੰਯੋਜਕ', 'ସହଯୋଜ'],
  not: ['protein', 'gastronomy'],
  name: 'Anu (molecules)', ask: 'Paani ka anu kaisa dikhta hai?', file: '/models/molecules.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'water', name: 'Paani (H2O)', en: 'water (H2O)', nodes: ['water'] },
    { id: 'carbondioxide', name: 'Carbon dioxide (CO2)', en: 'carbon dioxide (CO2)', nodes: ['co2'] },
    { id: 'oxygen', name: 'Oxygen (O2)', en: 'oxygen (O2)', nodes: ['oxygen'] },
    { id: 'methane', name: 'Methane (CH4)', en: 'methane (CH4)', nodes: ['methane'] },
  ],
  names: {
    hi: ['पानी', 'कार्बन डाइऑक्साइड', 'ऑक्सीजन', 'मीथेन'],
    bn: ['জল', 'কার্বন ডাই অক্সাইড', 'অক্সিজেন', 'মিথেন'],
    ta: ['நீர்', 'கார்பன் டை ஆக்சைடு', 'ஆக்சிஜன்', 'மீத்தேன்'],
    te: ['నీరు', 'కార్బన్ డయాక్సైడ్', 'ఆక్సిజన్', 'మీథేన్'],
    mr: ['पाणी', 'कार्बन डायऑक्साइड', 'ऑक्सिजन', 'मिथेन'],
    gu: ['પાણી', 'કાર્બન ડાયોક્સાઇડ', 'ઓક્સિજન', 'મિથેન'],
    kn: ['ನೀರು', 'ಕಾರ್ಬನ್ ಡೈಆಕ್ಸೈಡ್', 'ಆಮ್ಲಜನಕ', 'ಮೀಥೇನ್'],
    ml: ['വെള്ളം', 'കാർബൺ ഡയോക്സൈഡ്', 'ഓക്സിജൻ', 'മീഥെയ്ൻ'],
    pa: ['ਪਾਣੀ', 'ਕਾਰਬਨ ਡਾਈਆਕਸਾਈਡ', 'ਆਕਸੀਜਨ', 'ਮੀਥੇਨ'],
    od: ['ପାଣି', 'କାର୍ବନ ଡାଇଅକ୍ସାଇଡ', 'ଅମ୍ଳଜାନ', 'ମିଥେନ'],
  },
  knobs: [...TURNS, ZOOM],
  facts: 'Four molecules, each a few atoms joined by bonds. A ball is an atom, a stick is a bond, two sticks side by side are a double bond. Red is oxygen, white is hydrogen, dark grey is carbon: these are only the colours that chemists agreed on, atoms have no colour. Water, H2O (top left): one oxygen with two hydrogens, bent at about 104.5 degrees. Carbon dioxide, CO2 (top right): one carbon between two oxygens in a straight line, with double bonds; we breathe it out and plants take it in. Oxygen, O2 (bottom left): two oxygens with a double bond; we breathe it in. Methane, CH4 (bottom right): one carbon with four hydrogens, one at each corner of a pyramid with a triangle for its base (a tetrahedron), 109.5 degrees apart; it is most of natural gas and biogas. In a covalent bond two atoms share a pair of electrons; in a double bond two pairs. The angles are true. Really the atoms touch and press into each other, there are no sticks, and the atoms never stop shaking. A water molecule is so small that a drop holds more than a thousand billion billion of them. The model shows only these four: never point at another molecule on it. What an atom is made of is in the model atom; how particles behave in ice, water and steam is in the model states.',
  tries: ['Paani ka molecule paas se dikhao', 'CO2 seedha kyun hai?', 'Double bond kya hota hai?', 'Methane ko ghumao'],
};
