import { KIND, MOMENT, MOVE, OPEN, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'breathe', file: 'Breathe', en: 'calm breathing, with kind=1 (chest): the diaphragm goes down, the lungs swell, air flows in, and then all of it back', turn: 0, tilt: 4 },
  { id: 'run', file: 'Run', en: 'breathing after running, with kind=1 (chest): deeper and three times as fast', turn: 0, tilt: 4 },
  { id: 'smoke', file: 'Smoke', en: 'smoke is breathed in and tar collects, only with kind=3 (smoker)', turn: 0, tilt: 4 },
  { id: 'swap', file: 'Swap', en: 'oxygen goes from the air sac into the blood and carbon dioxide comes out, only with kind=2 (sac)', turn: 0, tilt: 6 },
];
const KINDS: Kind[] = [
  { id: 'chest', en: 'healthy lungs with the diaphragm, see-through', nodes: ['chest'], parts: ['lungs', 'windpipe', 'voicebox', 'bronchi', 'smalltubes', 'diaphragm', 'air'] },
  { id: 'sac', en: 'one air sac cut open, hundreds of times enlarged', nodes: ['sac'], parts: ['airsac', 'airtube', 'capillary', 'redcells', 'oxygen', 'carbondioxide'] },
  { id: 'smoker', en: 'the lungs of a smoker', nodes: ['smoker'], parts: ['lungs', 'windpipe', 'voicebox', 'bronchi', 'smalltubes', 'diaphragm', 'smoke', 'tar'] },
];

export const LUNGS: Body = {
  id: 'lungs',
  words: ['lung', 'lungs', 'breathing', 'respiratory', 'breathlessness', 'alveoli', 'alveolus', 'alveolar', 'bronchi', 'bronchus', 'bronchial', 'windpipe', 'trachea', 'phephde', 'phephdon', 'phephda', 'fefde', 'fefdon', 'saans', 'saansein', 'साँस', 'सांस', 'साँसें', 'ਸਾਹ', 'শ্বাস', 'श्वास', 'શ્વાસ', 'धाप', 'શ્વસન', 'श्वसन', 'ਸਾਹਾਂ', 'ଫୁସ୍', 'ନିଶ୍ୱାସ', 'மூச்சு',
    'out of breath', 'oxygen into blood', 'oxygen khoon', 'smoking body', 'air sacs'],
  stems: ['फेफड़', 'फुफ्फुस', 'श्वसन', 'ফুসফুস', 'হাঁপি', 'শ্বসন', 'நுரையீரல', 'சுவாச', 'ఊపిరి', 'శ్వాస', 'ఆయాస', 'ફેફસ', 'હાંફ', 'ಶ್ವಾಸಕೋಶ', 'ಉಸಿರ', 'ಏದುಸಿರ', 'ശ്വാസ', 'കിത', 'ਫੇਫੜ', 'ଫୁସଫୁସ', 'ଧଇଁସଇଁ', 'ଶ୍ୱାସ',
    'ऑक्सीजन खून', 'ऑक्सिजन रक्त', 'অক্সিজেন রক্ত', 'ஆக்சிஜன் ரத்த', 'ఆక్సిజన్ రక్త', 'ઑક્સિજન લોહી', 'ಆಕ್ಸಿಜನ್ ರಕ್ತ', 'ഓക്സിജൻ രക്ത', 'ਆਕਸੀਜਨ ਖ਼ੂਨ', 'ଅକ୍ସିଜେନ୍ ରକ୍ତ'],
  // How animals and plants breathe is another matter.
  not: ['tadpole', 'frog', 'fish', 'machhli', 'plant', 'paudh', 'insect', 'टैडपोल', 'मेंढक', 'मछल', 'पौध', 'बेडूक', 'मास', 'ব্যাঙ', 'মাছ', 'গাছ', 'ਟੈਡਪੋਲ', 'ਡੱਡੂ', 'ਮੱਛੀ', 'தவளை', 'மீன்', 'కప్ప', 'చేప', 'દેડક', 'માછલ', 'ಕಪ್ಪೆ', 'ಮೀನು', 'തവള', 'മത്സ്യ', 'ବେଙ୍ଗ', 'ମାଛ', 'ટેડપોલ', 'ಗೊದಮೊಟ್ಟೆ', 'टॅडपोल', 'தலைப்பிரட்டை', 'తోకకప్ప', 'ব্যাঙাচি', 'വാൽമാക്രി', 'ବେଙ୍ଗଫୁଲା'],
  inside: [], near: 0.42, glow: { lungs: 0.7, airsac: 0.55, capillary: 0.6, oxygen: 0.35, carbondioxide: 0.35, redcells: 0.35, air: 0.08, tar: 0.7, smoke: 0.5 },
  best: { air: { move: 1, turn: 0, tilt: 4 }, smoke: { move: 3, turn: 0, tilt: 4 }, tar: { turn: 12, tilt: 4 }, lungs: { turn: 0, tilt: 4 }, windpipe: { turn: 0, tilt: 4 }, voicebox: { turn: 25, tilt: 8 }, bronchi: { turn: 0, tilt: 4 }, smalltubes: { turn: 0, tilt: 4 }, diaphragm: { turn: 0, tilt: 10 }, airsac: { turn: 8, tilt: 4 }, airtube: { turn: 8, tilt: 4 }, capillary: { turn: 8, tilt: 4 }, redcells: { move: 4, turn: 0, tilt: 4 }, oxygen: { move: 4, turn: 0, tilt: 4 }, carbondioxide: { move: 4, turn: 0, tilt: 4 } },
  clears: { smalltubes: ['lungs'], bronchi: ['lungs', 'smalltubes'], air: ['lungs'], smoke: ['lungs'], tar: ['lungs'] },
  cutaway: { goes: ['r_upper_front', 'r_middle_front', 'r_lower_front', 'l_upper_front', 'l_lower_front', 'smoker_r_upper_front', 'smoker_r_middle_front', 'smoker_r_lower_front', 'smoker_l_upper_front', 'smoker_l_lower_front'], comes: [] },
  view: [0, 0.07, 1],
  name: 'Phephde', ask: 'Saans lene par phephdon mein kya hota hai?', file: '/models/lungs.glb',
  credit: 'Human Reference Atlas; BodyParts3D, © The Database Center for Life Science; Samjhao', source: 'https://github.com/slorksmo/Human-Atlas', licence: 'CC BY 4.0', changed: 'moves',
  parts: [
    { id: 'lungs', name: 'Phephde', en: 'lungs', nodes: ['lungs', 'smoker_lungs'] },
    { id: 'windpipe', name: 'Saans ki nali', en: 'windpipe', nodes: ['windpipe', 'smoker_windpipe'] },
    { id: 'voicebox', name: 'Awaaz ka dibba (larynx)', en: 'voice box', nodes: ['voicebox', 'smoker_voicebox'] },
    { id: 'bronchi', name: 'Badi shakha-naliyan (bronchi)', en: 'large air tubes (bronchi)', nodes: ['bronchi', 'smoker_bronchi'] },
    { id: 'smalltubes', name: 'Chhoti naliyan', en: 'small air tubes', nodes: ['smalltubes', 'smoker_smalltubes'] },
    { id: 'diaphragm', name: 'Diaphragm', en: 'diaphragm', nodes: ['diaphragm', 'smoker_diaphragm'] },
    { id: 'air', name: 'Hawa', en: 'air', nodes: ['air'] },
    { id: 'airsac', name: 'Hawa ki thaili (alveoli)', en: 'air sac', nodes: ['airsac'] },
    { id: 'airtube', name: 'Sabse patli nali', en: 'finest air tube', nodes: ['airtube'] },
    { id: 'capillary', name: 'Khoon ki mahin nali', en: 'capillary', nodes: ['capillary'] },
    { id: 'redcells', name: 'Laal rakt koshika', en: 'red blood cells', nodes: ['redcells'] },
    { id: 'oxygen', name: 'Oxygen', en: 'oxygen', nodes: ['oxygen'] },
    { id: 'carbondioxide', name: 'Carbon dioxide', en: 'carbon dioxide', nodes: ['carbondioxide'] },
    { id: 'smoke', name: 'Dhuan', en: 'smoke', nodes: ['smoke'] },
    { id: 'tar', name: 'Tar (kaala chipchipa mail)', en: 'tar', nodes: ['tar'] },
  ],
  names: {
    hi: ['फेफड़े', 'श्वासनली', 'स्वरयंत्र', 'बड़ी श्वास नलियाँ', 'छोटी श्वास नलियाँ', 'डायाफ्राम', 'हवा', 'वायुकोष', 'सबसे पतली नली', 'केशिका', 'लाल रक्त कोशिकाएँ', 'ऑक्सीजन', 'कार्बन डाइऑक्साइड', 'धुआँ', 'टार'],
    bn: ['ফুসফুস', 'শ্বাসনালি', 'স্বরযন্ত্র', 'বড় শ্বাসনালি', 'ছোট শ্বাসনালি', 'মধ্যচ্ছদা', 'বাতাস', 'বায়ুথলি', 'সবচেয়ে সরু নালি', 'কৈশিক নালি', 'লোহিত রক্তকণিকা', 'অক্সিজেন', 'কার্বন ডাইঅক্সাইড', 'ধোঁয়া', 'আলকাতরা'],
    ta: ['நுரையீரல்', 'மூச்சுக்குழாய்', 'குரல்வளை', 'பெரிய மூச்சுக் கிளைகள்', 'சிறிய மூச்சுக் கிளைகள்', 'உதரவிதானம்', 'காற்று', 'காற்று நுண்ணறை', 'மிக மெல்லிய குழாய்', 'இரத்த நுண்குழாய்', 'சிவப்பணுக்கள்', 'ஆக்சிஜன்', 'கார்பன் டை ஆக்சைடு', 'புகை', 'தார்'],
    te: ['ఊపిరితిత్తులు', 'వాయునాళం', 'స్వరపేటిక', 'పెద్ద శ్వాసనాళాలు', 'చిన్న శ్వాసనాళాలు', 'ఉదరవితానం', 'గాలి', 'వాయుగోణి', 'అతి సన్నని నాళం', 'రక్తకేశనాళిక', 'ఎర్ర రక్తకణాలు', 'ఆక్సిజన్', 'కార్బన్ డయాక్సైడ్', 'పొగ', 'తారు'],
    mr: ['फुफ्फुसं', 'श्वासनलिका', 'स्वरयंत्र', 'मोठ्या श्वासवाहिन्या', 'लहान श्वासवाहिन्या', 'श्वासपटल', 'हवा', 'वायुकोश', 'सर्वात बारीक नलिका', 'केशवाहिनी', 'लाल रक्तपेशी', 'ऑक्सिजन', 'कार्बन डायऑक्साइड', 'धूर', 'डांबर (टार)'],
    gu: ['ફેફસાં', 'શ્વાસનળી', 'સ્વરપેટી', 'મોટી શ્વાસ નળીઓ', 'નાની શ્વાસ નળીઓ', 'ઉરોદરપટલ', 'હવા', 'વાયુકોષ', 'સૌથી પાતળી નળી', 'કેશવાહિની', 'રક્તકણ', 'ઑક્સિજન', 'કાર્બન ડાયોક્સાઇડ', 'ધુમાડો', 'ટાર'],
    kn: ['ಶ್ವಾಸಕೋಶ', 'ಶ್ವಾಸನಾಳ', 'ಧ್ವನಿಪೆಟ್ಟಿಗೆ', 'ದೊಡ್ಡ ಶ್ವಾಸನಾಳಗಳು', 'ಸಣ್ಣ ಶ್ವಾಸನಾಳಗಳು', 'ವಪೆ', 'ಗಾಳಿ', 'ಗಾಳಿಗೂಡು', 'ಅತಿ ತೆಳುವಾದ ನಾಳ', 'ಲೋಮನಾಳ', 'ಕೆಂಪು ರಕ್ತಕಣಗಳು', 'ಆಮ್ಲಜನಕ', 'ಕಾರ್ಬನ್ ಡೈಆಕ್ಸೈಡ್', 'ಹೊಗೆ', 'ಟಾರ್'],
    ml: ['ശ്വാസകോശം', 'ശ്വാസനാളം', 'സ്വനപേടകം', 'വലിയ ശ്വസനികൾ', 'ചെറിയ ശ്വസനികൾ', 'ഡയഫ്രം', 'വായു', 'വായു അറ', 'ഏറ്റവും നേർത്ത കുഴൽ', 'ലോമിക', 'ചുവന്ന രക്താണുക്കൾ', 'ഓക്സിജൻ', 'കാർബൺ ഡയോക്സൈഡ്', 'പുക', 'ടാർ'],
    pa: ['ਫੇਫੜੇ', 'ਸਾਹ ਨਲੀ', 'ਆਵਾਜ਼ ਦਾ ਡੱਬਾ', 'ਵੱਡੀਆਂ ਸਾਹ ਨਲੀਆਂ', 'ਛੋਟੀਆਂ ਸਾਹ ਨਲੀਆਂ', 'ਡਾਇਆਫ੍ਰਾਮ', 'ਹਵਾ', 'ਹਵਾ ਦੀ ਥੈਲੀ', 'ਸਭ ਤੋਂ ਪਤਲੀ ਨਲੀ', 'ਕੇਸ਼ਿਕਾ', 'ਲਾਲ ਲਹੂ ਸੈੱਲ', 'ਆਕਸੀਜਨ', 'ਕਾਰਬਨ ਡਾਈਆਕਸਾਈਡ', 'ਧੂੰਆਂ', 'ਟਾਰ'],
    od: ['ଫୁସଫୁସ', 'ଶ୍ୱାସନଳୀ', 'ସ୍ୱରଯନ୍ତ୍ର', 'ବଡ଼ ଶ୍ୱାସନଳୀ', 'ଛୋଟ ଶ୍ୱାସନଳୀ', 'ମଧ୍ୟଚ୍ଛଦା', 'ପବନ', 'ବାୟୁଥଳି', 'ସବୁଠାରୁ ସରୁ ନଳୀ', 'କେଶିକା', 'ଲୋହିତ ରକ୍ତ କଣିକା', 'ଅକ୍ସିଜେନ', 'କାର୍ବନ ଡାଇଅକ୍ସାଇଡ', 'ଧୂଆଁ', 'ଟାର'],
  },
  clips: CLIPS, kinds: KINDS,
  knobs: [KIND(KINDS), MOVE(CLIPS), { ...OPEN, means: 'with kind=1 (chest) or smoker: above 35 the front of both lungs is away and the tubes inside are clear. The air sac is always cut open' }, SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Three things, one at a time. Always set kind together with the movement that belongs to it. kind=1 (chest): lungs of true shape, made see-through. The right lung (on the left of the picture) has three lobes, the left one only two, because the heart needs room. Air goes through nose or mouth, voice box, windpipe (held open by rings of cartilage), two large tubes, and tubes that branch about 23 times, ever thinner, to some 480 million air sacs. move=1 (breathe): the diaphragm, a muscle, pulls itself flat and goes down; the chest gets larger, so the lungs swell and air flows in. The lungs have no muscle of their own to do that: they are pulled. When the diaphragm lets go it rises again and the air goes out. At rest that is about 12 to 16 times a minute for a grown-up, half a litre each time. move=2 (run): working muscles use more oxygen and make more carbon dioxide; the brain notices the carbon dioxide in the blood and makes us breathe deeper and faster. That is being out of breath. kind=2 (sac) with move=4 (swap): an air sac (alveolus) is about 0.2 mm wide; its wall and that of the capillary together are far thinner than a hair, so gases go through by themselves, from where there is more to where there is less. Oxygen is drawn as two red balls, carbon dioxide as a dark ball between two red ones. Blood comes in on the left with little oxygen, drawn violet (really it is dark red, never blue), and leaves bright red on the right; red blood cells carry the oxygen. Unrolled, all the sacs would cover about 70 square metres, most of a badminton court. We breathe out air that still has 16 of its 21 percent of oxygen, so the breath of rescue helps. kind=3 (smoker), move=3 (smoke): smoke leaves sticky tar in the tubes and sacs. It stops the tiny hairs that sweep dirt out, breaks walls between sacs, and can cause cancer; the movement shows in 9 seconds what takes years. A smoker who stops gets better in part. NOT true to life or not shown: the ribs and the muscles between them, which also lift the chest, heart, nose and mouth, the smooth lining of the lungs; there are far more fine tubes, and one breath is a stream, not some balls. Tiny hairs and broken sacs are not in it. The lungs, windpipe and large tubes come from the Human Reference Atlas, the diaphragm from another body (BodyParts3D); the small tubes, the air sac and all movement are drawn by us. For where the lungs lie in the body, see the model body.',
  tries: ['Saans lete hue dikhao', 'Oxygen khoon mein jaate hue dikhao', 'Daudne ke baad ki saans dikhao', 'Smoker ke phephde dikhao'],
};
