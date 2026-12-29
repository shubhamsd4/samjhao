import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id], parts: parts.split(' ') });
const KINDS = [
  kind('salt', 'ionic bond: one sodium and one chlorine atom, with all their electrons', 'sodium chlorine shells electrons bonding'),
  kind('crystal', 'a salt crystal: many sodium and chloride ions, packed in turn', 'sodium chlorine'),
  kind('hydrogen', 'covalent bond: two hydrogen atoms, H2', 'hydrogen shells bonding'),
  kind('water', 'covalent bonds: one oxygen and two hydrogen atoms, water', 'hydrogen oxygen shells electrons bonding'),
];
const CLIPS: Clip[] = [
  { id: 'join', file: 'Join', en: 'the bond forms, in every kind. salt: the electron goes over from sodium to chlorine, plus and minus appear, the ions pull together. crystal: ions come one by one and build the crystal. hydrogen, water: the shells overlap and the electrons are shared' },
  { id: 'break', file: 'Break', en: 'the bond breaks, in every kind: lightning (energy) goes in and the atoms or ions come apart; then they join again and the energy comes out' },
];

export const BOND: Body = {
  id: 'bond', near: 1, glow: { sodium: 0.35, chlorine: 0.35, hydrogen: 0.35, oxygen: 0.35, shells: 0.9, electrons: 0.25, bonding: 0.3 }, inside: [], best: { bonding: { zoom: 135 } }, view: [0.2, 0.17, 1],
  words: ['bond', 'bonds', 'bonding', 'ionic', 'ionic bond', 'ionic bonds', 'electrovalent', 'atoms join', 'atoms combine', 'atom judte', 'atom jodte', 'sharing electrons', 'share electrons', 'salt formed', 'salt crystal', 'nacl', 'sodium chloride', 'sodium chlorine', 'namak kaise banta', 'chemical bond', 'chemical bonds', 'chemical bonding', 'rasayanik bandh', 'ions', 'ionic covalent', 'electron baantna', 'electron sharing'],
  stems: ['रासायनिक बंध', 'रासायनिक आबंध', 'रासायनिक बॉन्ड', 'आबंध', 'बॉन्ड', 'आयनिक', 'परमाणु जुड़', 'नमक बनता', 'রাসায়নিক বন্ধন', 'আয়নীয়', 'আয়নিক', 'পরমাণু জোড়', 'வேதிப்பிணைப்ப', 'வேதிப் பிணைப்ப', 'அயனிப் பிணைப்ப', 'அணுக்கள் சேரு', 'அணுக்கள் இணை', 'రసాయన బంధ', 'అయానిక', 'పరమాణు కలుస్తా', 'బంధాలు ఏర్పడ', 'रासायनिक बंध', 'अणू जोड', 'बंध तयार', 'રાસાયણિક બંધ', 'આયનીય', 'પરમાણુ જોડા', 'ರಾಸಾಯನಿಕ ಬಂಧ', 'ಅಯಾನಿಕ', 'ಪರಮಾಣು ಸೇರ', 'രാസബന്ധ', 'അയോണിക', 'ആറ്റങ്ങൾ ചേര', 'ਰਸਾਇਣਕ ਬੰਧਨ', 'ਆਇਨੀ', 'ਪਰਮਾਣੂ ਜੁੜ', 'ରାସାୟନିକ ବନ୍ଧ', 'ଆୟନିକ', 'ପରମାଣୁ ଯୋଡ଼', 'বন্ধন কীভাবে', 'ಬಂಧ ಹೇಗೆ', 'ਬੰਧਨ ਕਿਵੇਂ', 'इलेक्ट्रॉन साझा', 'इलेक्ट्रॉन वाटून', 'ইলেকট্রন ভাগ', 'ఎలక్ట్రాన్ పంచు', 'எலக்ட்ரான் பகிர்', 'ഇലക്ട്രോൺ പങ്കു', 'ಎಲೆಕ್ಟ್ರಾನ್ ಹಂಚ', 'ਇਲੈਕਟ੍ਰਾਨ ਸਾਂਝ', 'ଇଲେକ୍ଟ୍ରନ୍ ବାଣ୍ଟ', 'ઇલેક્ટ્રોન વહેંચ'],
  not: ['james', 'government', 'sarkari', 'savings', 'electoral', 'stock', 'money', 'finance', 'family', 'friend', 'premium', 'invest', 'चुनावी', 'सरकारी', 'सहसंयोज', 'রাখি', 'রক্ষা', 'ਰੱਖੜੀ', 'ਰੱਖਿਆ', 'ರಕ್ಷಾ'],
  name: 'Bond kaise banta hai', ask: 'Atom ek doosre se judte kaise hain?', file: '/models/bond.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS,
  parts: [
    { id: 'sodium', name: 'Sodium', en: 'sodium', nodes: ['salt_na_sodium', 'crystal_sodium'] },
    { id: 'chlorine', name: 'Chlorine', en: 'chlorine', nodes: ['salt_cl_chlorine', 'crystal_chlorine'] },
    { id: 'hydrogen', name: 'Hydrogen', en: 'hydrogen', nodes: ['hydrogen_a_hydrogen', 'hydrogen_b_hydrogen', 'water_h0_hydrogen', 'water_h1_hydrogen'] },
    { id: 'oxygen', name: 'Oxygen', en: 'oxygen', nodes: ['water_o_oxygen'] },
    { id: 'shells', name: 'Shell (kaksha)', en: 'shells', nodes: ['salt_na_shells', 'salt_cl_shells', 'hydrogen_a_shells', 'hydrogen_b_shells', 'water_o_shells', 'water_h0_shells', 'water_h1_shells'] },
    { id: 'electrons', name: 'Baaki electron', en: 'other electrons', nodes: ['salt_na_electrons', 'salt_cl_electrons', 'water_o_electrons'] },
    { id: 'bonding', name: 'Bond banane wale electron', en: 'electrons that make the bond', nodes: ['salt_bonding', 'hydrogen_bonding', 'water_bonding'] },
  ],
  names: {
    hi: ['सोडियम', 'क्लोरीन', 'हाइड्रोजन', 'ऑक्सीजन', 'कक्षाएँ', 'बाकी इलेक्ट्रॉन', 'बंध बनाने वाले इलेक्ट्रॉन'],
    bn: ['সোডিয়াম', 'ক্লোরিন', 'হাইড্রোজেন', 'অক্সিজেন', 'কক্ষ', 'বাকি ইলেকট্রন', 'বন্ধন গড়া ইলেকট্রন'],
    ta: ['சோடியம்', 'குளோரின்', 'ஹைட்ரஜன்', 'ஆக்சிஜன்', 'கூடுகள்', 'மற்ற எலக்ட்ரான்கள்', 'பிணைப்பை உருவாக்கும் எலக்ட்ரான்கள்'],
    te: ['సోడియం', 'క్లోరిన్', 'హైడ్రోజన్', 'ఆక్సిజన్', 'కక్ష్యలు', 'మిగతా ఎలక్ట్రాన్లు', 'బంధం ఏర్పరిచే ఎలక్ట్రాన్లు'],
    mr: ['सोडियम', 'क्लोरीन', 'हायड्रोजन', 'ऑक्सिजन', 'कवचे', 'बाकीचे इलेक्ट्रॉन', 'बंध तयार करणारे इलेक्ट्रॉन'],
    gu: ['સોડિયમ', 'ક્લોરિન', 'હાઇડ્રોજન', 'ઓક્સિજન', 'કક્ષાઓ', 'બાકીના ઇલેક્ટ્રોન', 'બંધ બનાવતા ઇલેક્ટ્રોન'],
    kn: ['ಸೋಡಿಯಂ', 'ಕ್ಲೋರಿನ್', 'ಜಲಜನಕ', 'ಆಮ್ಲಜನಕ', 'ಕವಚಗಳು', 'ಉಳಿದ ಎಲೆಕ್ಟ್ರಾನ್‌ಗಳು', 'ಬಂಧ ಮಾಡುವ ಎಲೆಕ್ಟ್ರಾನ್‌ಗಳು'],
    ml: ['സോഡിയം', 'ക്ലോറിൻ', 'ഹൈഡ്രജൻ', 'ഓക്സിജൻ', 'ഷെല്ലുകൾ', 'മറ്റ് ഇലക്ട്രോണുകൾ', 'ബന്ധനമുണ്ടാക്കുന്ന ഇലക്ട്രോണുകൾ'],
    pa: ['ਸੋਡੀਅਮ', 'ਕਲੋਰੀਨ', 'ਹਾਈਡ੍ਰੋਜਨ', 'ਆਕਸੀਜਨ', 'ਸ਼ੈੱਲ', 'ਬਾਕੀ ਇਲੈਕਟ੍ਰਾਨ', 'ਬੰਧਨ ਬਣਾਉਣ ਵਾਲੇ ਇਲੈਕਟ੍ਰਾਨ'],
    od: ['ସୋଡିୟମ', 'କ୍ଲୋରିନ', 'ଉଦ୍‌ଜାନ', 'ଅମ୍ଳଜାନ', 'କକ୍ଷ', 'ବାକି ଇଲେକ୍ଟ୍ରନ', 'ବନ୍ଧ ଗଢ଼ୁଥିବା ଇଲେକ୍ଟ୍ରନ'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Atoms join because their outer shell gets full that way: 8 electrons, or 2 for hydrogen. There are two main ways: giving and taking (ionic bond) or sharing (covalent bond). At rest (move=0) the atoms stand apart, before the bond. Orange balls are the electrons that make the bond, blue ones all others; electrons are really all the same. The rings are shells, the pale disc shows how far an atom reaches. kind=salt: sodium (violet) has 11 electrons, 2, 8 and 1; chlorine (green) has 17, 2, 8 and 7. move=join: the one outer electron of sodium goes over to chlorine. Sodium has now one electron less than protons and is a plus ion, Na+; its outer shell is empty, so it gets smaller. Chlorine has one more and is a minus ion, chloride, Cl−, with 8 outside. Plus and minus attract each other and stick: that is the ionic bond, and that is table salt, NaCl. kind=crystal: in real salt there are no single pairs. Each ion has 6 neighbours of the other kind, in a cube pattern; that is why salt grains are little cubes. Small violet balls are sodium ions, large green ones chloride ions, sizes true to each other. The model has 64 ions; a grain of salt has more than a million million million (about 10 to the power 18). kind=hydrogen: each atom has 1 electron and wants 2. move=join: the shells overlap, and the two electrons belong to both atoms: one shared pair, one covalent bond, H2. kind=water: oxygen has 6 outer electrons and needs 2 more, so it shares one pair with each of two hydrogen atoms; it then counts 8 and each hydrogen 2. The angle is 104.5 degrees. move=break: breaking a bond always NEEDS energy, for example from heat, light or electricity, shown as yellow lightning going in. When a bond forms again energy comes OUT. The energy from burning or from food comes from new, stronger bonds that form, not from breaking. When the ionic bond breaks here the ions stay ions, plus and minus, as when salt melts at 801 degrees. Water also takes salt apart: water molecules pull the ions out. NOT true to life: atoms are not flat discs, electrons do not sit still or run on rings but are a cloud, the nucleus is far smaller, and the lightning is only a sign for energy. In kind=salt both atoms are drawn alike in size, but a sodium atom is really larger than a chlorine atom. The model does NOT show metal bonds, double and triple bonds, hydrogen bonds between molecules, or water dissolving salt: say so. Shapes of more molecules, also double and triple bonds, are in the model molecules; the inside of one atom is in the model atom.',
  tries: ['Namak kaise banta hai?', 'Electron share karna kya hota hai?', 'Bond tootne par kya hota hai?', 'Namak ka crystal dikhao'],
};
