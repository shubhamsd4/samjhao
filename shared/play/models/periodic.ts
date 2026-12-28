import { MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const METALS = ['alkali', 'alkalineearth', 'transition', 'gold', 'othermetals', 'lanthanides', 'actinides'], NONMETALS = ['nonmetals', 'halogens', 'noblegases'];
const CLIPS: Clip[] = [
  { id: 'order', file: 'Order', en: 'a wave runs through the tiles in the order of their atomic number, from 1 (H) to 118 (Og), row by row' },
  { id: 'gases', file: 'Gases', en: 'the 11 elements that are gases at room temperature come forward, with small clouds: H, He, N, O, F, Ne, Cl, Ar, Kr, Xe, Rn' },
  { id: 'liquids', file: 'Liquids', en: 'the 2 elements that are liquid at room temperature come forward: Br (bromine) and Hg (mercury)' },
  { id: 'columnone', file: 'Column 1', en: 'column 1 comes forward, and each tile shows its outer shell: 1 electron in every one', about: 'alkali', wide: 1.35, turn: 0, tilt: 5 },
  { id: 'columnseventeen', file: 'Column 17', en: 'column 17, the halogens, comes forward: 7 outer electrons in every one', about: 'halogens', wide: 1.35, turn: 0, tilt: 5 },
  { id: 'columneighteen', file: 'Column 18', en: 'column 18, the noble gases, comes forward: a full outer shell, 8 electrons, only 2 in He', about: 'noblegases', wide: 1.25, turn: 0, tilt: 5 },
  { id: 'row', file: 'Row 3', en: 'row 3 from Na to Ar comes forward: the outer electrons go up one by one, 1, 2, 3 to 8' },
  { id: 'metals', file: 'Metals', en: 'all metals light up: most of the table, left and middle', uses: METALS },
  { id: 'nonmetals', file: 'Non-metals', en: 'all non-metals light up: the right side at the top, and hydrogen', uses: NONMETALS },
];

export const PERIODIC: Body = {
  id: 'periodic', near: 0.36, follow: true, best: { transition: { zoom: 145 }, lanthanides: { zoom: 140 }, actinides: { zoom: 140 }, nonmetals: { zoom: 150 }, othermetals: { zoom: 110 } }, glow: { alkali: 0.3, alkalineearth: 0.3, transition: 0.1, gold: 0.35, othermetals: 0.1, metalloids: 0.2, nonmetals: 0.15, halogens: 0.15, noblegases: 0.1, lanthanides: 0.1, actinides: 0.12 }, inside: [], view: [-0.16, 0.24, 1],
  words: ['periodic table', 'periodic', 'avart sarni', 'aavart sarni', 'aavart sarani', 'avart sarani', 'elements arranged', 'elements table', 'elements sajaya', 'elements gases', 'elements column', 'noble gas', 'noble gases', 'halogen', 'halogens', 'alkali metals', 'metalloid', 'metalloids', 'mendeleev', 'metals nonmetals', 'dhatu adhatu', 'atomic number', 'chemical elements', 'chemical element'],
  stems: ['आवर्त सार', 'आवर्त ता', 'तत्वों सजा', 'तत्त्वों सजा', 'तत्वों व्यवस्थित', 'धातु अधातु', 'अक्रिय गैस', 'परमाणु क्रमांक', 'পর্যায় সারণ', 'মৌলগুল', 'মৌলের', 'মৌলদের', 'ধাতু অধাতু', 'தனிமங்கள', 'தனிம வரிசை', 'தனிமம்', 'ஆவர்த்தன அட்டவணை', 'ఆవర్తన పట్టిక', 'మూలకాల', 'మూలకం', 'మూలకాని', 'मूलद्रव्य', 'आवर्तसारणी', 'આવર્ત કોષ્ટક', 'તત્ત્વોને ગોઠવ', 'તત્વોને ગોઠવ', 'ધાતુ અધાતુ', 'ಆವರ್ತಕ ಕೋಷ್ಟಕ', 'ಧಾತುಗಳ', 'ಮೂಲಧಾತು', 'ആവർത്തനപ്പട്ടിക', 'ആവർത്തന പട്ടിക', 'മൂലകങ്ങ', 'ਆਵਰਤੀ ਸਾਰਣੀ', 'ਤੱਤਾਂ ਰੱਖ', 'ਧਾਤ ਅਧਾਤ', 'ପର୍ଯ୍ୟାୟ ସାରଣୀ', 'ମୌଳିକ ସଜା', 'ମୌଳିକଗୁଡ଼ିକ'],
  not: ['html', 'css', 'web', 'story', 'poem', 'light', 'bulb', 'headlight', 'periodical', 'chart', 'survey'],
  name: 'Aavart sarni', ask: 'Elements ko aise kyun sajaya gaya hai?', file: '/models/periodic.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'alkali', name: 'Kshaar dhatu (alkali metals)', en: 'alkali metals', nodes: ['alkali'] },
    { id: 'alkalineearth', name: 'Kshaariya mrida dhatu', en: 'alkaline earth metals', nodes: ['alkalineearth'] },
    { id: 'transition', name: 'Transition metals', en: 'transition metals', nodes: ['transition'] },
    { id: 'gold', name: 'Sona (Au)', en: 'gold', nodes: ['gold'] },
    { id: 'othermetals', name: 'Doosri dhatuein', en: 'other metals', nodes: ['othermetals'] },
    { id: 'metalloids', name: 'Upadhatu (metalloids)', en: 'metalloids', nodes: ['metalloids'] },
    { id: 'nonmetals', name: 'Adhatu (non-metals)', en: 'other non-metals', nodes: ['nonmetals'] },
    { id: 'halogens', name: 'Halogen', en: 'halogens', nodes: ['halogens'] },
    { id: 'noblegases', name: 'Noble gas', en: 'noble gases', nodes: ['noblegases'] },
    { id: 'lanthanides', name: 'Lanthanide', en: 'lanthanides', nodes: ['lanthanides'] },
    { id: 'actinides', name: 'Actinide', en: 'actinides', nodes: ['actinides'] },
  ],
  names: {
    hi: ['क्षार धातुएँ', 'क्षारीय मृदा धातुएँ', 'संक्रमण धातुएँ', 'सोना', 'दूसरी धातुएँ', 'उपधातुएँ', 'अधातुएँ', 'हैलोजन', 'उत्कृष्ट गैसें', 'लैंथेनाइड', 'ऐक्टिनाइड'],
    bn: ['ক্ষার ধাতু', 'মৃৎক্ষার ধাতু', 'সন্ধিগত ধাতু', 'সোনা', 'অন্যান্য ধাতু', 'ধাতুকল্প', 'অধাতু', 'হ্যালোজেন', 'নিষ্ক্রিয় গ্যাস', 'ল্যান্থানাইড', 'অ্যাক্টিনাইড'],
    ta: ['கார உலோகங்கள்', 'காரமண் உலோகங்கள்', 'இடைநிலை உலோகங்கள்', 'தங்கம்', 'மற்ற உலோகங்கள்', 'உலோகப்போலிகள்', 'அலோகங்கள்', 'ஹாலஜன்கள்', 'மந்த வாயுக்கள்', 'லாந்தனைடுகள்', 'ஆக்டினைடுகள்'],
    te: ['క్షార లోహాలు', 'క్షార మృత్తిక లోహాలు', 'పరివర్తన లోహాలు', 'బంగారం', 'ఇతర లోహాలు', 'అర్ధలోహాలు', 'అలోహాలు', 'హాలోజన్లు', 'జడ వాయువులు', 'లాంథనైడ్లు', 'ఆక్టినైడ్లు'],
    mr: ['अल्कली धातू', 'अल्कधर्मी मृदा धातू', 'संक्रमक धातू', 'सोने', 'इतर धातू', 'धातुसदृश', 'अधातू', 'हॅलोजन', 'निष्क्रिय वायू', 'लँथनाइड', 'अ‍ॅक्टिनाइड'],
    gu: ['આલ્કલી ધાતુઓ', 'આલ્કલાઇન અર્થ ધાતુઓ', 'સંક્રાંતિ ધાતુઓ', 'સોનું', 'બીજી ધાતુઓ', 'અર્ધધાતુઓ', 'અધાતુઓ', 'હેલોજન', 'નિષ્ક્રિય વાયુઓ', 'લેન્થેનાઇડ', 'એક્ટિનાઇડ'],
    kn: ['ಕ್ಷಾರ ಲೋಹಗಳು', 'ಕ್ಷಾರೀಯ ಭಸ್ಮ ಲೋಹಗಳು', 'ಸಂಕ್ರಮಣ ಲೋಹಗಳು', 'ಚಿನ್ನ', 'ಇತರ ಲೋಹಗಳು', 'ಲೋಹಾಭಗಳು', 'ಅಲೋಹಗಳು', 'ಹ್ಯಾಲೊಜನ್‌ಗಳು', 'ಜಡ ಅನಿಲಗಳು', 'ಲ್ಯಾಂಥನೈಡ್‌ಗಳು', 'ಆಕ್ಟಿನೈಡ್‌ಗಳು'],
    ml: ['ആൽക്കലി ലോഹങ്ങൾ', 'ആൽക്കലൈൻ എർത്ത് ലോഹങ്ങൾ', 'സംക്രമണ ലോഹങ്ങൾ', 'സ്വർണം', 'മറ്റു ലോഹങ്ങൾ', 'ഉപലോഹങ്ങൾ', 'അലോഹങ്ങൾ', 'ഹാലൊജനുകൾ', 'ഉൽകൃഷ്ട വാതകങ്ങൾ', 'ലാന്തനൈഡുകൾ', 'ആക്ടിനൈഡുകൾ'],
    pa: ['ਖਾਰੀ ਧਾਤਾਂ', 'ਖਾਰੀ ਮਿੱਟੀ ਧਾਤਾਂ', 'ਪਰਿਵਰਤਨ ਧਾਤਾਂ', 'ਸੋਨਾ', 'ਹੋਰ ਧਾਤਾਂ', 'ਉਪਧਾਤਾਂ', 'ਅਧਾਤਾਂ', 'ਹੈਲੋਜਨ', 'ਨੋਬਲ ਗੈਸਾਂ', 'ਲੈਂਥਾਨਾਈਡ', 'ਐਕਟੀਨਾਈਡ'],
    od: ['କ୍ଷାର ଧାତୁ', 'କ୍ଷାରୀୟ ମୃତ୍ତିକା ଧାତୁ', 'ସଂକ୍ରମଣ ଧାତୁ', 'ସୁନା', 'ଅନ୍ୟ ଧାତୁ', 'ଉପଧାତୁ', 'ଅଧାତୁ', 'ହାଲୋଜେନ', 'ନିଷ୍କ୍ରିୟ ଗ୍ୟାସ', 'ଲାନ୍ଥାନାଇଡ', 'ଆକ୍ଟିନାଇଡ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'All 118 known elements, one tile each, with symbol and atomic number (its number of protons). The order is by atomic number, left to right and row by row, like reading a book: show it with move=order. There are 18 columns (groups) and 7 rows (periods). A new row starts when a new shell begins, so row 3 means 3 shells. Elements in one column have the same number of outer electrons, and outer electrons make the bonds, so they behave alike: that is why the table has this shape and is not one long line. In column 1 (H, Li, Na, K, Rb, Cs, Fr) each has 1 outer electron, which it gives away easily; Na and K react strongly with water. Hydrogen stands there because of its 1 electron, but it is a gas and no metal. Column 17 has 7 and wants one more. Column 18 is full (8, He 2) and hardly reacts. Move columnone, columnseventeen and columneighteen show these electrons as dots on a white ring; move=row shows how they grow from 1 to 8 along row 3. The white ring is only the outer shell: inner shells are not drawn, and Ts and Og have none because nobody has measured theirs. Colours: red alkali metals, orange alkaline earth metals, blue transition metals, yellow gold (a transition metal too, with a colour of its own so that it can be found), teal other metals, olive metalloids (B, Si, Ge, As, Sb, Te), green non-metals, pink halogens, violet noble gases, blue-grey lanthanides, grey-violet actinides. The two rows below belong into the gaps marked 57–71 and 89–103; they stand below only so that the table is not too wide. Gold is Au, number 79, row 6, column 11, under silver (Ag) and copper (Cu). About four of five elements are metals. Metals shine, bend and conduct; non-metals mostly do not. At room temperature 11 elements are gases and 2 are liquids, bromine and mercury; the rest are solid (gallium and caesium melt on a warm day or in the hand). Elements after 92 (uranium) are almost only made by people. Of the heaviest ones, from about 109, only a few atoms were ever made, and their colour here is only a guess from their place; so is whether they are gases or solids. Books differ a little: some put La and Ac or Lu and Lr in column 3, some do not call Zn, Cd and Hg transition metals, some count Po and At as metalloids. Mendeleev made the first such table in 1869 by atomic mass and left gaps for elements nobody had found yet. The tiles do NOT show the names, atomic masses, valencies, sizes of atoms or what an element looks like: say so if asked. What is inside one atom is in the model atom.',
  tries: ['Sona kahan hai?', 'Kaunse element gas hain?', 'Ek column ke element ek jaise kyun hain?', 'Number ke order mein dikhao'],
};
