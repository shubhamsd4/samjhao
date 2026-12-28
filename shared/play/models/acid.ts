import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id], parts: parts.split(' ') });
const KINDS = [
  kind('test', 'lemon juice, water and soap water over the pH scale, with litmus papers', 'acid water base litmus scale hplus ohminus lemon soap'),
  kind('mix', 'an acid and a base in one tank with a wall between them', 'acid base hplus ohminus salt'),
  kind('stomach', 'a stomach, cut open, with its acid and food', 'acid hplus food mucus stomach'),
];
const CLIPS: Clip[] = [{ id: 'act', file: 'Act', en: 'what happens, in every kind. test: the litmus papers dip in, blue turns red in the acid, red turns blue in the base, and water changes nothing. mix: the wall goes up, H+ and OH- join and become water, the colour turns green, sodium and chloride ions stay. stomach: food falls to crumbs in the acid' }];

export const ACID: Body = {
  id: 'acid', near: 0.55, inside: [], view: [0.1, 0.2, 1],
  glow: { acid: 0.4, base: 0.25, water: 0.2, litmus: 0.12, scale: 0.06, hplus: 0.25, ohminus: 0.06, salt: 0.12, lemon: 0.25, soap: 0.3, food: 0.3, mucus: 0.5, stomach: 0.3 },
  words: ['acid', 'acids', 'acidic', 'alkali', 'alkalis', 'alkaline', 'acids bases', 'acid base', 'litmus', 'ph scale', 'ph', 'neutralisation', 'neutralization', 'neutralise', 'amla', 'aml', 'kshaar', 'kshar', 'amla kshaar', 'lemon sour', 'nimbu khatta', 'soap slippery', 'sabun chikna', 'antacid', 'acid stomach', 'tezaab', 'indicator acid', 'अम्ल', 'क्षार', 'आम्ल', 'आम्लारी', 'தேஜாப்'],
  stems: ['अम्ल', 'क्षारक', 'लिटमस', 'तेज़ाब', 'तेजाब', 'एसिड', 'नींबू खट्ट', 'साबुन चिकन', 'उदासीनीकरण', 'অ্যাসিড', 'এসিড', 'ক্ষারক', 'অম্ল', 'লিটমাস', 'লেবু টক', 'সাবান পিছল', 'அமில', 'லிட்மஸ்', 'எலுமிச்சை புளி', 'சோப்பு வழுக்கு', 'ఆమ్ల', 'క్షారాల', 'లిట్మస్', 'నిమ్మకాయ పుల్ల', 'సబ్బు జారు', 'आम्लारी', 'आम्ल', 'लिंबू आंबट', 'साबण बुळबुळीत', 'ઍસિડ', 'એસિડ', 'લિટમસ', 'લીંબુ ખાટ', 'સાબુ લપસણ', 'ಆಮ್ಲ ಪ್ರತ್ಯಾಮ್ಲ', 'ಪ್ರತ್ಯಾಮ್ಲ', 'ಆಮ್ಲಗಳ', 'ಆಮ್ಲ', 'ಲಿಟ್ಮಸ್', 'ನಿಂಬೆ ಹುಳಿ', 'ಸೋಪು ಜಾರ', 'ആസിഡ', 'ലിറ്റ്മസ', 'നാരങ്ങ പുളി', 'സോപ്പ വഴുവഴു', 'ਤੇਜ਼ਾਬ', 'ਐਸਿਡ', 'ਲਿਟਮਸ', 'ਨਿੰਬੂ ਖੱਟ', 'ਸਾਬਣ ਤਿਲਕ', 'ଅମ୍ଳ', 'କ୍ଷାରକ', 'ଲିଟମସ', 'ଲେମ୍ବୁ ଖଟା', 'ସାବୁନ ଖସଡ଼ା'],
  not: ['rain', 'amino', 'nucleic', 'fatty', 'dna', 'attack', 'metals', 'वर्षा', 'बारिश', 'बर्षा', 'amino', 'अमीनो', 'ಆಮ್ಲಜನಕ', 'ଅମ୍ଳଜାନ', 'phone'],
  name: 'Acid aur base', ask: 'Nimbu khatta aur sabun chikna kyun hota hai?', file: '/models/acid.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS,
  parts: [
    { id: 'acid', name: 'Acid (aml)', en: 'acid', nodes: ['test_acid', 'mix_acid', 'stomach_acid'] },
    { id: 'water', name: 'Paani', en: 'water', nodes: ['test_water'] },
    { id: 'base', name: 'Base (kshaar)', en: 'base', nodes: ['test_base', 'mix_base'] },
    { id: 'litmus', name: 'Litmus paper', en: 'litmus papers', nodes: ['test_litmus'] },
    { id: 'scale', name: 'pH scale', en: 'pH scale', nodes: ['test_scale'] },
    { id: 'hplus', name: 'Hydrogen ion', en: 'hydrogen ions', nodes: ['test_hplus', 'mix_hplus', 'stomach_hplus'] },
    { id: 'ohminus', name: 'Hydroxide ion', en: 'hydroxide ions', nodes: ['test_ohminus', 'mix_ohminus'] },
    { id: 'salt', name: 'Namak ke ion', en: 'ions of the salt', nodes: ['mix_salt'] },
    { id: 'lemon', name: 'Nimbu', en: 'lemon', nodes: ['test_lemon'] },
    { id: 'soap', name: 'Sabun', en: 'soap', nodes: ['test_soap', 'test_foam'] },
    { id: 'food', name: 'Khaana', en: 'food', nodes: ['stomach_food'] },
    { id: 'mucus', name: 'Chipchipi parat (mucus)', en: 'mucus layer', nodes: ['stomach_mucus'] },
    { id: 'stomach', name: 'Pet ki deewar', en: 'stomach wall', nodes: ['stomach_wall'] },
  ],
  names: {
    hi: ['अम्ल', 'पानी', 'क्षार', 'लिटमस पत्र', 'पीएच पैमाना', 'हाइड्रोजन आयन', 'हाइड्रॉक्साइड आयन', 'नमक के आयन', 'नींबू', 'साबुन', 'खाना', 'श्लेष्मा की परत', 'आमाशय की दीवार'],
    bn: ['অ্যাসিড', 'জল', 'ক্ষার', 'লিটমাস কাগজ', 'পিএইচ স্কেল', 'হাইড্রোজেন আয়ন', 'হাইড্রক্সাইড আয়ন', 'লবণের আয়ন', 'লেবু', 'সাবান', 'খাবার', 'শ্লেষ্মার স্তর', 'পাকস্থলীর দেয়াল'],
    ta: ['அமிலம்', 'தண்ணீர்', 'காரம்', 'லிட்மஸ் தாள்', 'பிஎச் அளவுகோல்', 'ஹைட்ரஜன் அயனிகள்', 'ஹைட்ராக்சைடு அயனிகள்', 'உப்பின் அயனிகள்', 'எலுமிச்சை', 'சோப்பு', 'உணவு', 'சளிப் படலம்', 'இரைப்பைச் சுவர்'],
    te: ['ఆమ్లం', 'నీరు', 'క్షారం', 'లిట్మస్ కాగితం', 'పీహెచ్ స్కేలు', 'హైడ్రోజన్ అయాన్లు', 'హైడ్రాక్సైడ్ అయాన్లు', 'ఉప్పు అయాన్లు', 'నిమ్మకాయ', 'సబ్బు', 'ఆహారం', 'శ్లేష్మ పొర', 'జీర్ణాశయ గోడ'],
    mr: ['आम्ल', 'पाणी', 'आम्लारी', 'लिटमस कागद', 'पीएच मापनपट्टी', 'हायड्रोजन आयन', 'हायड्रॉक्साइड आयन', 'मिठाचे आयन', 'लिंबू', 'साबण', 'अन्न', 'श्लेष्माचा थर', 'जठराची भिंत'],
    gu: ['ઍસિડ', 'પાણી', 'બેઇઝ', 'લિટમસ પેપર', 'પીએચ માપક્રમ', 'હાઇડ્રોજન આયન', 'હાઇડ્રોક્સાઇડ આયન', 'મીઠાના આયન', 'લીંબુ', 'સાબુ', 'ખોરાક', 'શ્લેષ્મનું સ્તર', 'જઠરની દીવાલ'],
    kn: ['ಆಮ್ಲ', 'ನೀರು', 'ಪ್ರತ್ಯಾಮ್ಲ', 'ಲಿಟ್ಮಸ್ ಕಾಗದ', 'ಪಿಎಚ್ ಮಾಪಕ', 'ಹೈಡ್ರೋಜನ್ ಅಯಾನುಗಳು', 'ಹೈಡ್ರಾಕ್ಸೈಡ್ ಅಯಾನುಗಳು', 'ಉಪ್ಪಿನ ಅಯಾನುಗಳು', 'ನಿಂಬೆಹಣ್ಣು', 'ಸೋಪು', 'ಆಹಾರ', 'ಲೋಳೆ ಪದರ', 'ಜಠರದ ಗೋಡೆ'],
    ml: ['ആസിഡ്', 'വെള്ളം', 'ബേസ്', 'ലിറ്റ്മസ് പേപ്പർ', 'പിഎച്ച് സ്കെയിൽ', 'ഹൈഡ്രജൻ അയോണുകൾ', 'ഹൈഡ്രോക്സൈഡ് അയോണുകൾ', 'ഉപ്പിന്റെ അയോണുകൾ', 'നാരങ്ങ', 'സോപ്പ്', 'ഭക്ഷണം', 'ശ്ലേഷ്മ പാളി', 'ആമാശയ ഭിത്തി'],
    pa: ['ਤੇਜ਼ਾਬ', 'ਪਾਣੀ', 'ਖਾਰ', 'ਲਿਟਮਸ ਕਾਗਜ਼', 'ਪੀਐਚ ਪੈਮਾਨਾ', 'ਹਾਈਡ੍ਰੋਜਨ ਆਇਨ', 'ਹਾਈਡ੍ਰਾਕਸਾਈਡ ਆਇਨ', 'ਲੂਣ ਦੇ ਆਇਨ', 'ਨਿੰਬੂ', 'ਸਾਬਣ', 'ਖਾਣਾ', 'ਲੇਸਦਾਰ ਪਰਤ', 'ਮਿਹਦੇ ਦੀ ਕੰਧ'],
    od: ['ଅମ୍ଳ', 'ପାଣି', 'କ୍ଷାରକ', 'ଲିଟମସ କାଗଜ', 'ପିଏଚ ସ୍କେଲ', 'ହାଇଡ୍ରୋଜେନ ଆୟନ', 'ହାଇଡ୍ରୋକ୍ସାଇଡ ଆୟନ', 'ଲୁଣର ଆୟନ', 'ଲେମ୍ବୁ', 'ସାବୁନ', 'ଖାଦ୍ୟ', 'ଶ୍ଳେଷ୍ମା ସ୍ତର', 'ପାକସ୍ଥଳୀର କାନ୍ଥ'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'An acid gives hydrogen ions, H+ (small red balls with a plus), to water; a base gives hydroxide ions, OH− (blue balls with a minus and a small white hydrogen). Sour is the taste of H+: lemon has citric acid, curd lactic acid, vinegar acetic acid, tamarind tartaric acid. Bases such as soap taste bitter and feel slippery, because they turn a little of the fat of our skin into soap. Never taste or touch unknown acids or bases: strong ones burn skin and eyes. kind=test: left lemon juice, pH about 2; middle clean water, pH 7, neutral, with as many H+ as OH−; right soap water, pH about 10. The row in front is the pH scale from 0 to 14 in the colours of universal indicator; the small pointer under each beaker shows its number. Below 7 is acid, above 7 is base, and one step means ten times more or fewer H+. move=act: litmus, a dye from lichens. Blue litmus turns red in acid; red litmus turns blue in a base; in water the violet paper stays as it is. The dye changes because its molecule takes up an H+ or gives one away, and its two forms have two colours. Turmeric is an indicator at home: it turns red with soap. kind=mix: hydrochloric acid (left, H+ and chloride Cl−) and sodium hydroxide (right, OH− and sodium Na+), coloured by universal indicator, in equal amount. move=act: the wall goes up, each H+ joins one OH− and they become water, H2O; the colour turns green, pH 7; the sodium and chloride ions stay, and that is salt water: HCl + NaOH gives NaCl + H2O. This is neutralisation, and it gives off heat. With more acid than base it would stay acid. kind=stomach: the stomach makes hydrochloric acid, pH about 1.5 to 3.5. It kills most germs, loosens the food and switches on the enzyme pepsin, which cuts proteins. move=act: food falls apart into crumbs. The yellow layer along the wall is mucus: it keeps the acid away from the wall. Too much acid burns (acidity); an antacid is a weak base that neutralises it. NOT true to life: ions are far too small to see and there are far more water molecules, which are left out; in water H+ sits on a water molecule as H3O+; only a few ions are drawn; the stomach takes hours, not seconds; the acid in it is not yellow, and the enzymes are not drawn. Litmus paper changes at once. The model does NOT show turmeric or other indicators, metals reacting with acid, acid rain, or an antacid in the stomach: say so. The way of food through the body is in the model body; how ions form is in the model bond.',
  tries: ['Litmus paper daalo', 'Acid aur base ko milao', 'pH scale kya hai?', 'Pet mein acid kyun hota hai?'],
};
