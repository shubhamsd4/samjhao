import { MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'unzip', file: 'unzip', en: 'it opens like a zip from below, base pair by base pair, and closes again (moment 25 half open, 50 quite open)' },
  { id: 'ladder', file: 'ladder', en: 'it untwists into a straight ladder and twists up again (moment 50 is the flat ladder)' },
  { id: 'copy', file: 'copy', en: 'it copies itself: it opens, new partners come to each old strand, and one DNA becomes two (moment 45 half done, 100 two finished DNAs)' },
];
export const DNA: Body = {
  id: 'dna',
  words: ['dna', 'double helix', 'nucleotide', 'nucleotides', 'adenine', 'thymine', 'guanine', 'cytosine', 'chromosome', 'chromosomes', 'gene', 'genes', 'डीएनए', 'जीन', 'गुणसूत्र', 'ডিএনএ', 'জিন', 'டிஎன்ஏ', 'డిఎన్ఎ', 'డీఎన్ఏ', 'జన్యువు', 'ડીએનએ', 'જનીન', 'ಡಿಎನ್ಎ', 'ಡಿಎನ್‌ಎ', 'ಜೀನ್', 'ഡിഎൻഎ', 'ജീൻ', 'ਡੀਐਨਏ', 'ਡੀਐੱਨਏ', 'ਜੀਨ', 'ଡିଏନଏ', 'ଜିନ୍', 'genetic code', 'genetics', 'genome'],
  stems: ['डीएनए', 'गुणसूत्र', 'जनुक', 'ডিএনএ', 'ক্রোমোজোম', 'டிஎன்ஏ', 'டி.என்.ஏ', 'மரபணு', 'டிஎன்ஏவ', 'డిఎన్', 'డీఎన్', 'జన్యు', 'ડીએનએ', 'રંગસૂત્ર', 'ಡಿಎನ್', 'ವಂಶವಾಹಿ', 'ഡിഎൻഎ', 'ജീനു', 'ക്രോമസോ', 'ਡੀਐਨਏ', 'ଡିଏନଏ', 'ଗୁଣସୂତ୍ର', 'क्रोमोसोम', 'डीएनऐ', 'డీఎన్ఏ', 'డిఎన్ఎ', 'ಡಿಎನ್ಎ', 'आनुवंशिक', 'জিনগত', 'ಅನುವಂಶ', 'ਜੈਨੇਟਿਕ'],
  inside: [], name: 'DNA', ask: 'DNA apni copy kaise banata hai?', file: '/models/dna.glb',
  credit: 'Rakib Ul Hasan Rabin, Science', source: 'https://github.com/RuHRabin/Science', licence: 'MIT', changed: 'fits',
  clips: CLIPS, view: [0.35, 0.42, 1],
  parts: [
    { id: 'backbone', name: 'DNA ki do ladiyan', en: 'the two strands (backbone)', nodes: ['backbone'] },
    { id: 'adenine', name: 'Adenine (A)', en: 'adenine (A)', nodes: nodes('adenine') },
    { id: 'thymine', name: 'Thymine (T)', en: 'thymine (T)', nodes: nodes('thymine') },
    { id: 'guanine', name: 'Guanine (G)', en: 'guanine (G)', nodes: nodes('guanine') },
    { id: 'cytosine', name: 'Cytosine (C)', en: 'cytosine (C)', nodes: nodes('cytosine') },
    { id: 'bond', name: 'Hydrogen bond', en: 'hydrogen bonds', nodes: ['bond'] },
    { id: 'sugar', name: 'Sugar', en: 'sugar (deoxyribose)', nodes: nodes('sugar') },
    { id: 'phosphate', name: 'Phosphate', en: 'phosphate', nodes: nodes('phosphate') },
    { id: 'newstrand', name: 'Nayi ladi', en: 'new strands', nodes: ['newstrand'] },
  ],
  names: {
    hi: ['डीएनए की दो लड़ियाँ', 'एडेनिन', 'थाइमिन', 'ग्वानिन', 'साइटोसिन', 'हाइड्रोजन बंध', 'शर्करा', 'फॉस्फेट', 'नई लड़ी'],
    bn: ['ডিএনএর দুই শৃঙ্খল', 'অ্যাডেনিন', 'থাইমিন', 'গুয়ানিন', 'সাইটোসিন', 'হাইড্রোজেন বন্ধন', 'শর্করা', 'ফসফেট', 'নতুন শৃঙ্খল'],
    ta: ['இரண்டு இழைகள்', 'அடினைன்', 'தைமின்', 'குவானைன்', 'சைட்டோசின்', 'ஹைட்ரஜன் பிணைப்பு', 'சர்க்கரை', 'பாஸ்பேட்', 'புதிய இழை'],
    te: ['రెండు పోగులు', 'అడెనిన్', 'థైమిన్', 'గ్వానిన్', 'సైటోసిన్', 'హైడ్రోజన్ బంధం', 'చక్కెర', 'ఫాస్ఫేట్', 'కొత్త పోగు'],
    mr: ['डीएनएचे दोन धागे', 'अ‍ॅडेनिन', 'थायमिन', 'ग्वानिन', 'सायटोसिन', 'हायड्रोजन बंध', 'शर्करा', 'फॉस्फेट', 'नवा धागा'],
    gu: ['ડીએનએની બે શૃંખલા', 'એડેનિન', 'થાયમિન', 'ગ્વાનિન', 'સાયટોસિન', 'હાઇડ્રોજન બંધ', 'શર્કરા', 'ફોસ્ફેટ', 'નવી શૃંખલા'],
    kn: ['ಎರಡು ಎಳೆಗಳು', 'ಅಡೆನಿನ್', 'ಥೈಮಿನ್', 'ಗ್ವಾನಿನ್', 'ಸೈಟೋಸಿನ್', 'ಹೈಡ್ರೋಜನ್ ಬಂಧ', 'ಸಕ್ಕರೆ', 'ಫಾಸ್ಫೇಟ್', 'ಹೊಸ ಎಳೆ'],
    ml: ['രണ്ട് ഇഴകൾ', 'അഡിനിൻ', 'തൈമിൻ', 'ഗ്വാനിൻ', 'സൈറ്റോസിൻ', 'ഹൈഡ്രജൻ ബന്ധനം', 'പഞ്ചസാര', 'ഫോസ്ഫേറ്റ്', 'പുതിയ ഇഴ'],
    pa: ['ਡੀਐਨਏ ਦੀਆਂ ਦੋ ਲੜੀਆਂ', 'ਐਡੇਨੀਨ', 'ਥਾਈਮੀਨ', 'ਗੁਆਨੀਨ', 'ਸਾਈਟੋਸੀਨ', 'ਹਾਈਡ੍ਰੋਜਨ ਬੰਧਨ', 'ਸ਼ੱਕਰ', 'ਫਾਸਫੇਟ', 'ਨਵੀਂ ਲੜੀ'],
    od: ['ଡିଏନଏର ଦୁଇ ସୂତ୍ର', 'ଆଡେନିନ୍', 'ଥାଇମିନ୍', 'ଗୁଆନିନ୍', 'ସାଇଟୋସିନ୍', 'ହାଇଡ୍ରୋଜେନ ବନ୍ଧ', 'ଶର୍କରା', 'ଫସଫେଟ', 'ନୂଆ ସୂତ୍ର'],
  },
  knobs: [MOVE(CLIPS), SPEED, { ...MOMENT, means: 'holds the movement still at one moment, from 0, its beginning, to 100, its end; it does nothing while move is 0. Setting speed lets it run on' }, ...TURNS, ZOOM],
  best: { newstrand: { move: 3, moment: 100 }, adenine: { zoom: 125 }, thymine: { zoom: 125 }, guanine: { zoom: 125 }, cytosine: { zoom: 125 }, bond: { turn: 0, tilt: 5, zoom: 140 }, sugar: { zoom: 125 }, phosphate: { zoom: 125 } },
  facts: "A short piece of DNA, 12 base pairs long: the real beginning of the human gene for insulin, ATGGCCCTGTGG. DNA is a double helix: two long strands (one white, one blue-grey) wound around each other like a twisted ladder, about 10 rungs to a turn. The sides of the ladder are sugar (grey balls) and phosphate (violet balls), one after the other. The rungs are pairs of bases, one from each strand: A green, T red, G yellow, C blue. A always pairs with T, by 2 hydrogen bonds; G always pairs with C, by 3 (the white dots). So one strand tells what the other must be: ATGC faces TACG. The order of the bases is the message; a gene is a stretch of it that tells the cell how to make a protein. A sugar, a phosphate and a base together are one nucleotide. Copying (move 3), before a cell divides: the weak hydrogen bonds let go, the strands come apart, new nucleotides find their partners on each old strand (new strands are blue-green), and there are two DNAs, letter for letter the same, each with one old and one new strand. The two strands run in opposite directions. The ladder is 2 nanometres wide in truth; the DNA of one human cell is about 2 metres long. Colours are only for telling the parts apart. The model does NOT show the enzymes that open and copy it, single atoms, the letters written on the bases, RNA, a protein, a chromosome or the nucleus: say so if asked. In truth the two strands are not copied in the same way, and the movement here is simplified. Where the DNA lies in a cell is in the model animalcell.",
  tries: ['DNA apni copy kaise banata hai?', 'A kiske saath judta hai?', 'DNA ko seedha seedhi jaisa karo', 'Hydrogen bond dikhao'],
};
/** A base, sugar or phosphate is in the file once for each half rung: strands 0 and 1 are old, 2 and 3 new. */
function nodes(what: string) { const S = 'ATGGCCCTGTGG', IS: Record<string, string> = { adenine: 'AT', thymine: 'TA', guanine: 'GC', cytosine: 'CG' }; return [0, 1, 2, 3].flatMap((k) => [...S].flatMap((l, i) => (!IS[what] || IS[what][k === 0 || k === 3 ? 0 : 1] === l ? [`half${k}_${i}_${what}`] : []))); }
