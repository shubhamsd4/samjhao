import { TURNS, ZOOM, type Body } from '../card.ts';

export const DNA: Body = {
  id: 'dna', near: 0.5, glow: 0.3, best: { bonds: { zoom: 260 } }, inside: [], view: [0.1, 0.05, 1],
  words: ['dna', 'gene', 'genes', 'genetic code', 'genetics', 'double helix', 'genome'],
  stems: ['डीएनए', 'डीएनऐ', 'ডিএনএ', 'டிஎன்ஏ', 'டி.என்.ஏ', 'డీఎన్ఏ', 'డిఎన్ఎ', 'ડીએનએ', 'ಡಿಎನ್ಎ', 'ഡിഎൻഎ', 'ਡੀਐਨਏ', 'ଡିଏନଏ', 'आनुवंशिक', 'জিনগত', 'மரபணு', 'జన్యు', 'ಅನುವಂಶ', 'ਜੈਨੇਟਿਕ'],
  not: ['hygiene'],
  name: 'DNA', ask: 'DNA kya hota hai?', file: '/models/dna.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'backbone', name: 'Do lambi ladiyan (backbone)', en: 'two strands (backbone)', nodes: ['backbone'] },
    { id: 'adenine', name: 'Adenine (A)', en: 'adenine (A)', nodes: ['adenine'] },
    { id: 'thymine', name: 'Thymine (T)', en: 'thymine (T)', nodes: ['thymine'] },
    { id: 'guanine', name: 'Guanine (G)', en: 'guanine (G)', nodes: ['guanine'] },
    { id: 'cytosine', name: 'Cytosine (C)', en: 'cytosine (C)', nodes: ['cytosine'] },
    { id: 'bonds', name: 'Hydrogen bond', en: 'hydrogen bonds', nodes: ['bonds'] },
  ],
  names: {
    hi: ['दो लड़ियाँ', 'एडेनिन', 'थाइमिन', 'ग्वानिन', 'साइटोसिन', 'हाइड्रोजन बंध'],
    bn: ['দুটি শিকল', 'অ্যাডেনিন', 'থাইমিন', 'গুয়ানিন', 'সাইটোসিন', 'হাইড্রোজেন বন্ধন'],
    ta: ['இரு இழைகள்', 'அடினைன்', 'தைமின்', 'குவானைன்', 'சைட்டோசின்', 'ஹைட்ரஜன் பிணைப்பு'],
    te: ['రెండు పోగులు', 'అడినిన్', 'థైమిన్', 'గ్వానిన్', 'సైటోసిన్', 'హైడ్రోజన్ బంధాలు'],
    mr: ['दोन धागे', 'ॲडेनिन', 'थायमिन', 'ग्वानिन', 'सायटोसिन', 'हायड्रोजन बंध'],
    gu: ['બે શૃંખલા', 'એડેનિન', 'થાયમિન', 'ગ્વાનિન', 'સાયટોસિન', 'હાઇડ્રોજન બંધ'],
    kn: ['ಎರಡು ಎಳೆಗಳು', 'ಅಡಿನಿನ್', 'ಥೈಮಿನ್', 'ಗ್ವಾನಿನ್', 'ಸೈಟೋಸಿನ್', 'ಹೈಡ್ರೋಜನ್ ಬಂಧ'],
    ml: ['രണ്ട് ഇഴകൾ', 'അഡിനിൻ', 'തൈമിൻ', 'ഗ്വാനിൻ', 'സൈറ്റോസിൻ', 'ഹൈഡ്രജൻ ബന്ധനം'],
    pa: ['ਦੋ ਲੜੀਆਂ', 'ਐਡੀਨੀਨ', 'ਥਾਈਮੀਨ', 'ਗੁਆਨੀਨ', 'ਸਾਈਟੋਸੀਨ', 'ਹਾਈਡ੍ਰੋਜਨ ਬੰਧਨ'],
    od: ['ଦୁଇଟି ଶିକୁଳି', 'ଆଡେନିନ', 'ଥାଇମିନ', 'ଗୁଆନିନ', 'ସାଇଟୋସିନ', 'ହାଇଡ୍ରୋଜେନ ବନ୍ଧ'],
  },
  knobs: [...TURNS, ZOOM],
  facts: 'A short piece of DNA, 17 pairs long. It looks like a twisted ladder, a double helix. The two long strands are made of sugar and phosphate. The rungs are pairs of bases, and only two pairs fit: A (red) with T (yellow), and G (blue) with C (green). So when one strand is known the other one is known too, and that is how a cell copies its DNA: the strands come apart and each one gets a new partner. The thin white lines between the bases are hydrogen bonds, two between A and T, three between G and C. The order of the letters is the information, like letters in a book. A gene is a piece of DNA that holds the instructions for one product, usually a protein. In our body nearly every cell has the same DNA, about 3 billion pairs in one set, packed into 46 chromosomes in the nucleus; stretched out it would be about 2 metres long. It is only about 2 nanometres wide. Red blood cells have none. We get half from our mother and half from our father. Two people have about 99.9 percent of it in common. It turns to the right, with about ten pairs in each turn, as here. The bases are drawn as plain bars, the colours are chosen, and the order of letters here is made up. It does not come apart or copy itself on the screen. Where the DNA lies in a cell is in the model animalcell.',
  tries: ['A kiske saath judta hai?', 'DNA ko ghumao', 'Gene kya hota hai?', 'DNA hamare sharir mein kahan hai?'],
};
