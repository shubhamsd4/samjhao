import { KIND, OPEN, TURNS, ZOOM, type Body, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id], parts: parts.split(' ') });
const KINDS = [
  kind('water', 'water, H2O', 'oxygen hydrogen bond lonepair angle'),
  kind('carbondioxide', 'carbon dioxide, CO2', 'carbon oxygen bond lonepair angle'),
  kind('methane', 'methane, CH4', 'carbon hydrogen bond angle'),
  kind('ammonia', 'ammonia, NH3', 'nitrogen hydrogen bond lonepair angle'),
  kind('oxygen', 'oxygen, O2', 'oxygen bond lonepair'),
  kind('hydrogen', 'hydrogen, H2', 'hydrogen bond'),
  kind('nitrogen', 'nitrogen, N2', 'nitrogen bond lonepair'),
  kind('hcl', 'hydrogen chloride, HCl', 'hydrogen chlorine bond lonepair'),
  kind('ethane', 'ethane, C2H6', 'carbon hydrogen bond'),
  kind('ethene', 'ethene, C2H4', 'carbon hydrogen bond angle'),
  kind('ethyne', 'ethyne, C2H2', 'carbon hydrogen bond angle'),
  kind('benzene', 'benzene, C6H6', 'carbon hydrogen bond angle'),
], nodes = (part: string) => KINDS.filter((k) => k.parts.includes(part)).map((k) => `${k.id}_${part}`);

export const MOLECULES: Body = {
  id: 'molecules',
  words: ['molecule', 'molecules', 'molecular', 'h2o', 'co2', 'ch4', 'nh3', 'c2h4', 'c2h2', 'c2h6', 'c6h6', 'hcl', 'methane', 'ammonia', 'ethane', 'ethene', 'ethyne', 'benzene', 'covalent', 'anu', 'अणु', 'सहसंयोजक', 'मीथेन', 'अमोनिया', 'বেনজিন', 'অণু', 'মিথেন', 'অ্যামোনিয়া', 'மூலக்கூறு', 'மீத்தேன்', 'அம்மோனியா', 'అణువు', 'మీథేన్', 'అమ్మోనియా', 'रेणू', 'અણુ', 'મિથેન', 'એમોનિયા', 'ಅಣು', 'ಮೀಥೇನ್', 'ಅಮೋನಿಯ', 'തന്മാത്ര', 'മീഥേൻ', 'അമോണിയ', 'ਅਣੂ', 'ਮੀਥੇਨ', 'ਅਮੋਨੀਆ', 'ଅଣୁ', 'ମିଥେନ', 'ଆମୋନିଆ', 'covalent bond', 'covalent bonds', 'double bond', 'double bonds', 'triple bond', 'triple bonds', 'covalent bonding', 'h₂o', 'अणुओं', 'রেণু', 'অণুর', 'అణువులు', 'ಅಣುಗಳು'],
  stems: ['सहसंयोज', 'डबल बॉन्ड', 'रेणू', 'मिथेन', 'সমযোজী', 'অণুর', 'মিথেনে', 'மூலக்கூற', 'மீத்தேன', 'సమయోజనీయ', 'అణువుల', 'అణువులో', 'સહસંયોજ', 'અણુન', 'અણુઓ', 'ಸಹವೇಲೆ', 'ಅಣುವಿ', 'ಅಣುಗಳ', 'തന്മാത്ര', 'സഹസംയോജക', 'ਸਹਿਸੰਯੋਜ', 'ଅଣୁର', 'ସହସଂଯୋଜ', 'सहसंयोजक', 'மூலக்கூறு', 'સહસંયોજક', 'ಸಹವೇಲೆನ್ಸಿ', 'ਸਹਿਸੰਯੋਜਕ', 'ସହଯୋଜ'],
  // Molecules of life are drawn in another way.
  not: ['photosynth', 'emission', 'warming', 'climate', 'biomolec', 'protein', 'dna', 'polymer', 'gastronomy'],
  inside: ['lonepair', 'angle'], name: 'Molecule', ask: 'Paani ka molecule tedha kyun hota hai?', file: '/models/molecules.glb',
  credit: 'Rakib Ul Hasan Rabin, Science', source: 'https://github.com/RuHRabin/Science', licence: 'MIT', changed: 'fits',
  kinds: KINDS, near: 1, view: [0.35, 0.3, 1], cutaway: { goes: [], comes: [...nodes('lonepair'), ...nodes('angle')] },
  parts: [
    { id: 'oxygen', name: 'Oxygen', en: 'oxygen atom', nodes: nodes('oxygen') },
    { id: 'hydrogen', name: 'Hydrogen', en: 'hydrogen atom', nodes: nodes('hydrogen') },
    { id: 'carbon', name: 'Carbon', en: 'carbon atom', nodes: nodes('carbon') },
    { id: 'nitrogen', name: 'Nitrogen', en: 'nitrogen atom', nodes: nodes('nitrogen') },
    { id: 'chlorine', name: 'Chlorine', en: 'chlorine atom', nodes: nodes('chlorine') },
    { id: 'bond', name: 'Bond', en: 'covalent bond', nodes: nodes('bond') },
    { id: 'lonepair', name: 'Lone pair', en: 'lone pair of electrons', nodes: nodes('lonepair') },
    { id: 'angle', name: 'Bond ka angle', en: 'bond angle', nodes: nodes('angle') },
  ],
  names: {
    hi: ['ऑक्सीजन', 'हाइड्रोजन', 'कार्बन', 'नाइट्रोजन', 'क्लोरीन', 'आबंध', 'एकाकी इलेक्ट्रॉन युग्म', 'आबंध कोण'],
    bn: ['অক্সিজেন', 'হাইড্রোজেন', 'কার্বন', 'নাইট্রোজেন', 'ক্লোরিন', 'বন্ধন', 'নিঃসঙ্গ ইলেকট্রন জোড়', 'বন্ধন কোণ'],
    ta: ['ஆக்சிஜன்', 'ஹைட்ரஜன்', 'கார்பன்', 'நைட்ரஜன்', 'குளோரின்', 'பிணைப்பு', 'தனி எலக்ட்ரான் ஜோடி', 'பிணைப்புக் கோணம்'],
    te: ['ఆక్సిజన్', 'హైడ్రోజన్', 'కార్బన్', 'నైట్రోజన్', 'క్లోరిన్', 'బంధం', 'ఒంటరి ఎలక్ట్రాన్ జంట', 'బంధ కోణం'],
    mr: ['ऑक्सिजन', 'हायड्रोजन', 'कार्बन', 'नायट्रोजन', 'क्लोरीन', 'बंध', 'एकाकी इलेक्ट्रॉन जोडी', 'बंधकोन'],
    gu: ['ઓક્સિજન', 'હાઇડ્રોજન', 'કાર્બન', 'નાઇટ્રોજન', 'ક્લોરિન', 'બંધ', 'અબંધકારક ઇલેક્ટ્રોન જોડ', 'બંધકોણ'],
    kn: ['ಆಮ್ಲಜನಕ', 'ಜಲಜನಕ', 'ಕಾರ್ಬನ್', 'ಸಾರಜನಕ', 'ಕ್ಲೋರಿನ್', 'ಬಂಧ', 'ಒಂಟಿ ಎಲೆಕ್ಟ್ರಾನ್ ಜೋಡಿ', 'ಬಂಧ ಕೋನ'],
    ml: ['ഓക്സിജൻ', 'ഹൈഡ്രജൻ', 'കാർബൺ', 'നൈട്രജൻ', 'ക്ലോറിൻ', 'ബന്ധനം', 'ഏകാന്ത ഇലക്ട്രോൺ ജോഡി', 'ബന്ധന കോൺ'],
    pa: ['ਆਕਸੀਜਨ', 'ਹਾਈਡ੍ਰੋਜਨ', 'ਕਾਰਬਨ', 'ਨਾਈਟ੍ਰੋਜਨ', 'ਕਲੋਰੀਨ', 'ਬੰਧਨ', 'ਇਕੱਲਾ ਇਲੈਕਟ੍ਰਾਨ ਜੋੜਾ', 'ਬੰਧਨ ਕੋਣ'],
    od: ['ଅମ୍ଳଜାନ', 'ଉଦ୍‌ଜାନ', 'କାର୍ବନ', 'ଯବକ୍ଷାରଜାନ', 'କ୍ଲୋରିନ', 'ବନ୍ଧ', 'ଏକାକୀ ଇଲେକ୍ଟ୍ରନ ଯୋଡ଼ି', 'ବନ୍ଧ କୋଣ'],
  },
  knobs: [KIND(KINDS), { ...OPEN, means: '0 shows only the atoms and bonds; 100 also shows the lone pairs of electrons (violet drops with two dots) and the bond angle with its number, where this molecule has them. It cuts nothing' }, ...TURNS, ZOOM],
  best: { lonepair: { turn: 40, tilt: 12 }, angle: { turn: 8, tilt: 6 } },
  facts: 'Single molecules as balls and sticks, each atom with its letter. Oxygen is red, hydrogen white, carbon dark grey, nitrogen blue, chlorine green: the colours of a school kit; real atoms have no colour. A stick is a covalent bond, a pair of electrons that two atoms share. One stick is a single bond, two a double, three a triple bond. Bonds each atom makes: hydrogen 1, chlorine 1, oxygen 2, nitrogen 3, carbon 4. Shapes and angles are measured ones. Water: bent, 104.5 degrees, 2 lone pairs on the oxygen push the two hydrogens together. Carbon dioxide: straight, 180 degrees, two double bonds. Methane: a tetrahedron, 109.5 degrees, four equal bonds as far from each other as they can be. Ammonia: a low pyramid, 106.7 degrees, one lone pair on top. Oxygen O2: a double bond. Hydrogen H2: a single bond. Nitrogen N2: a triple bond, very strong, so nitrogen hardly reacts. Hydrogen chloride: a single bond; in water it makes hydrochloric acid. Ethane: a single bond between two carbons. Ethene: a double bond, all six atoms lie flat, 117.4 degrees between the two hydrogens of a carbon. Ethyne: a triple bond, straight. Benzene: a flat ring of six carbons, 120 degrees; the grey ring inside means that six electrons are shared by the whole ring, which books also draw as three double bonds that change places. Lone pairs are outer electrons that make no bond; they need more room than a bond. Oxygen in water has a small minus charge and the hydrogens a small plus charge, so water molecules pull on each other. Each molecule is shown large, so two molecules cannot be compared in size, but within one molecule the bond lengths are true to each other. In truth atoms touch and overlap; there are no sticks and no empty gaps. The model does NOT show single electrons in shells, the nucleus, charges, reactions, several molecules together, salt and other ionic crystals, metals, sugar, alcohol or acids other than HCl: say so if asked. How a bond forms and breaks, and the salt crystal, is in the model bond; what an atom is made of is in the model atom; how particles behave in ice, water and steam is in the model states.',
  tries: ['Paani ka molecule dikhao', 'Methane ka shape kaisa hai?', 'Carbon dioxide mein double bond kahan hai?', 'Lone pair kya hota hai?'],
};
