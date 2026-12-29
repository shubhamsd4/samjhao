import { MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'flow', file: 'Flow', en: 'the water runs from the springs through the valley and the bends to the sea', turn: 6, tilt: 34 },
  { id: 'bend', file: 'Bend', en: 'a bend grows into a loop, the river breaks through its narrow neck, and the loop stays behind as a lake. moment 0 is a small bend, 45 a big one, 68 nearly a ring, 80 cut off', turn: 4, tilt: 48 },
  { id: 'delta', file: 'Delta', en: 'the river brings mud, drops it in the still sea, and the delta grows. moment 2 is the beginning, 90 the full delta', turn: 14, tilt: 38 },
  { id: 'flood', file: 'Flood', en: 'a flood: heavy rain in the mountains, the river rises over its banks, spreads over the fields and goes down again. moment 60 is the highest water', turn: 6, tilt: 34 },
];
const SIDE = { turn: 6, tilt: 34 };

export const RIVER: Body = {
  id: 'river', near: 0.36, view: [0.1, 0.62, 1], inside: [], glow: { river: 0.08, tributaries: 1, bend: 0.6, sea: 0.08, oxbow: 0.3, source: 1, flood: 0.2, mud: 0.7, mountain: 0.55, valley: 0.7, plain: 0.5, delta: 0.6 },
  best: { source: { turn: 10, tilt: 42, zoom: 150 }, mountain: { turn: 10, tilt: 28 }, valley: { turn: 50, tilt: 34, zoom: 125 }, tributaries: { turn: 10, tilt: 48 }, river: { move: 1, ...SIDE }, bend: { turn: 0, tilt: 55 }, oxbow: { turn: 0, tilt: 50 }, plain: { turn: 6, tilt: 42 }, delta: { turn: 14, tilt: 42 }, sea: SIDE, mud: { move: 3, turn: 14, tilt: 38 }, flood: { move: 4, moment: 60, ...SIDE } },
  words: ['river', 'rivers', 'delta', 'deltas', 'meander', 'meanders', 'oxbow', 'tributary', 'tributaries', 'floodplain', 'flood', 'floods', 'flooding', 'nadi', 'nadiyan', 'nadiyon', 'nadiya', 'baadh', 'ganga', 'ganges', 'yamuna', 'brahmaputra', 'godavari', 'kaveri', 'cauvery', 'narmada', 'krishna river', 'sundarbans', 'नदी', 'नदियाँ', 'नदियां', 'नदियों', 'नद्या', 'नदीचा', 'नदीचे', 'नदीला', 'बाढ़', 'पूर', 'डेल्टा', 'गंगा', 'यमुना', 'বন্যা', 'গঙ্গা', 'ஆறு', 'ஆற்றின்', 'ஆறுகள்', 'நதி', 'నది', 'నదులు', 'પૂર', 'ನದಿ', 'ನದಿಗಳು', 'പുഴ', 'പുഴകൾ', 'നദി', 'ਦਰਿਆ', 'ਨਦੀ', 'ਹੜ੍ਹ', 'ନଦୀ', 'ବନ୍ୟା'],
  stems: ['नदी', 'त्रिभुज प्रदेश', 'গঙ্গা', 'নদী', 'বদ্বীপ', 'ব-দ্বীপ', 'நதியி', 'வெள்ளப்பெருக்கு', 'கழிமுக', 'నదీ', 'నదిక', 'వరదలు', 'డెల్టా', 'નદી', 'મુખત્રિકોણ', 'ನದಿಯ', 'ಪ್ರವಾಹ', 'ಮುಖಜ', 'പുഴയ', 'പുഴയു', 'നദിയ', 'വെള്ളപ്പൊക്ക', 'ഡെൽറ്റ', 'ਦਰਿਆ', 'ਡੈਲਟਾ', 'ନଦୀ', 'ତ୍ରିକୋଣଭୂମି'],
  not: ['பெருக்க', 'வகுத்த', 'வகுப்ப', 'கூட்டல்', 'கழித்த', 'எண்', 'airlines', 'airline', 'covid', 'dolphin', 'civilisation', 'civilization', 'variant', 'rafting', 'pollution', 'indus valley'],
  name: 'Nadi', ask: 'Nadi pahaad se samundar tak kaise pahunchti hai?', file: '/models/river.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'source', name: 'Nadi ka udgam (srot)', en: 'springs, the source', nodes: ['source'] },
    { id: 'mountain', name: 'Pahaad', en: 'mountains', nodes: ['mountain'] },
    { id: 'valley', name: 'V jaisi ghaati', en: 'V-shaped valley', nodes: ['valley'] },
    { id: 'tributaries', name: 'Sahayak nadiyan', en: 'tributaries', nodes: ['tributaries'] },
    { id: 'river', name: 'Nadi', en: 'river', nodes: ['river_water'] },
    { id: 'bend', name: 'Nadi ka mod', en: 'bend (meander)', nodes: ['bend'] },
    { id: 'oxbow', name: 'Gokhur jheel (oxbow)', en: 'oxbow lake', nodes: ['oxbow'] },
    { id: 'plain', name: 'Maidaan', en: 'plain', nodes: ['plain'] },
    { id: 'delta', name: 'Delta', en: 'delta', nodes: ['delta'] },
    { id: 'sea', name: 'Samundar', en: 'sea', nodes: ['sea'] },
    { id: 'mud', name: 'Mitti aur ret', en: 'mud and sand', nodes: ['mud'] },
    { id: 'flood', name: 'Baadh ka paani', en: 'flood water', nodes: ['flood'] },
  ],
  names: {
    hi: ['नदी का उद्गम', 'पहाड़', 'गहरी घाटी', 'सहायक नदियाँ', 'नदी', 'नदी का मोड़', 'गोखुर झील', 'मैदान', 'डेल्टा', 'समुद्र', 'मिट्टी और रेत', 'बाढ़ का पानी'],
    bn: ['নদীর উৎস', 'পাহাড়', 'গভীর উপত্যকা', 'উপনদী', 'নদী', 'নদীর বাঁক', 'অশ্বখুরাকৃতি হ্রদ', 'সমভূমি', 'বদ্বীপ', 'সমুদ্র', 'পলি ও বালি', 'বন্যার জল'],
    ta: ['ஆற்றின் பிறப்பிடம்', 'மலைகள்', 'ஆழமான பள்ளத்தாக்கு', 'துணை ஆறுகள்', 'ஆறு', 'ஆற்றின் வளைவு', 'குதிரைலாட ஏரி', 'சமவெளி', 'டெல்டா', 'கடல்', 'வண்டலும் மணலும்', 'வெள்ள நீர்'],
    te: ['నది పుట్టుక', 'కొండలు', 'లోతైన లోయ', 'ఉపనదులు', 'నది', 'నది వంపు', 'గుర్రపునాడా సరస్సు', 'మైదానం', 'డెల్టా', 'సముద్రం', 'ఒండ్రు, ఇసుక', 'వరద నీరు'],
    mr: ['नदीचा उगम', 'डोंगर', 'खोल दरी', 'उपनद्या', 'नदी', 'नदीचे वळण', 'नालाकृती सरोवर', 'मैदान', 'त्रिभुज प्रदेश', 'समुद्र', 'गाळ आणि वाळू', 'पुराचे पाणी'],
    gu: ['નદીનું મૂળ', 'પહાડ', 'ઊંડી ખીણ', 'સહાયક નદીઓ', 'નદી', 'નદીનો વળાંક', 'ઘોડાની નાળ જેવું સરોવર', 'મેદાન', 'મુખત્રિકોણ', 'દરિયો', 'કાંપ અને રેતી', 'પૂરનું પાણી'],
    kn: ['ನದಿಯ ಉಗಮ', 'ಬೆಟ್ಟಗಳು', 'ಆಳವಾದ ಕಣಿವೆ', 'ಉಪನದಿಗಳು', 'ನದಿ', 'ನದಿಯ ತಿರುವು', 'ಕುದುರೆಲಾಳ ಸರೋವರ', 'ಬಯಲು', 'ಮುಖಜಭೂಮಿ', 'ಸಮುದ್ರ', 'ಮೆಕ್ಕಲು ಮತ್ತು ಮರಳು', 'ಪ್ರವಾಹದ ನೀರು'],
    ml: ['പുഴയുടെ ഉത്ഭവം', 'മലകൾ', 'ആഴമുള്ള താഴ്‌വര', 'പോഷകനദികൾ', 'പുഴ', 'പുഴയുടെ വളവ്', 'ഓക്സ്ബോ തടാകം', 'സമതലം', 'ഡെൽറ്റ', 'കടൽ', 'എക്കലും മണലും', 'വെള്ളപ്പൊക്കത്തിലെ വെള്ളം'],
    pa: ['ਦਰਿਆ ਦਾ ਸੋਮਾ', 'ਪਹਾੜ', 'ਡੂੰਘੀ ਘਾਟੀ', 'ਸਹਾਇਕ ਦਰਿਆ', 'ਦਰਿਆ', 'ਦਰਿਆ ਦਾ ਮੋੜ', 'ਗਊਖੁਰ ਝੀਲ', 'ਮੈਦਾਨ', 'ਡੈਲਟਾ', 'ਸਮੁੰਦਰ', 'ਮਿੱਟੀ ਅਤੇ ਰੇਤ', 'ਹੜ੍ਹ ਦਾ ਪਾਣੀ'],
    od: ['ନଦୀର ଉତ୍ସ', 'ପାହାଡ଼', 'ଗଭୀର ଉପତ୍ୟକା', 'ଉପନଦୀ', 'ନଦୀ', 'ନଦୀର ବାଙ୍କ', 'ଅଶ୍ୱଖୁରା ହ୍ରଦ', 'ସମତଳ ଭୂମି', 'ତ୍ରିକୋଣଭୂମି', 'ସମୁଦ୍ର', 'ପଟୁ ଓ ବାଲି', 'ବନ୍ୟା ପାଣି'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'A whole river in one block of land, from left to right: snowy mountains, three springs whose streams join, a V-shaped valley, a plain with bends, fields and a village, an old bend that is now an oxbow lake (in front), a delta, and the sea. Water always flows downhill, so a river finds its way from high land to the sea or a lake. A river begins at a spring, from rain or from melting snow and ice: the Ganga comes from the Gangotri glacier. Streams that join it are tributaries, as the Yamuna joins the Ganga. In the mountains the slope is steep, the water is fast and cuts downward, which makes a V-shaped valley. In the plain it is slow and swings from side to side. move=flow: the water runs. move=bend: in a bend the water is faster on the outer side and eats the bank away there (brown edge), and slower on the inner side, where it drops sand (pale crescent). So a small bend grows larger. At last the river breaks through the narrow neck, often in a flood, and runs straight again; the loop that is left is an oxbow lake, which slowly dries up. move=delta: the river carries mud and sand (brown grains). In the still sea it slows down and drops them, new land grows, and the river splits into arms. The largest delta in the world is that of the Ganga and Brahmaputra, with the Sundarbans. Not every river makes one: the Narmada has an estuary. move=flood: heavy rain in the mountains, or fast melting snow, brings more water than the bed can hold, so it rises over the banks and spreads over the flat land; mud left behind makes the fields fertile. Cutting down forests and building on the plain make floods worse. Mud, flood water and the rain cloud can only be seen in their movements. NOT true to life: size and time. A real river is hundreds or thousands of kilometres long and far narrower beside its mountains; a bend takes tens to hundreds of years, a delta thousands. The model does not show waterfalls, dams, or water under the ground. For evaporation, clouds and groundwater there is the model watercycle.',
  tries: ['Nadi mudti kyun hai?', 'Delta kaise banta hai?', 'Baadh dikhao', 'Nadi kahan se shuru hoti hai?'],
};
