import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'hear', file: 'Hear', en: 'sound goes in: the eardrum and the three bones shake, a wave runs along the cochlea, and signals leave by the nerve. Only with kind=1 (ear)', turn: 0, tilt: 6 },
  { id: 'spin', file: 'Spin', en: 'the head spins and stops, but the fluid in the balance ring flows on and bends the soft flap: dizziness. Only with kind=2 (balance)', turn: 0, tilt: 6 },
];
const KINDS: Kind[] = [
  { id: 'ear', en: 'the ear cut open, from outside to the nerve', nodes: ['hearing'], parts: ['outer', 'canal', 'eardrum', 'hammer', 'anvil', 'stirrup', 'cochlea', 'haircells', 'rings', 'nerve', 'tube', 'bone', 'sound'] },
  { id: 'balance', en: 'one balance ring (semicircular canal), much enlarged, round the head that spins', nodes: ['balance'], parts: ['rings', 'fluid', 'flap', 'nerve', 'head'] },
];

export const EAR: Body = {
  id: 'ear',
  words: ['ear', 'ears', 'eardrum', 'eardrums', 'cochlea', 'hearing', 'earwax', 'dizzy', 'dizziness', 'semicircular canals', 'kaan', 'kaano', 'kaanon', 'chakkar ghoomne', 'chakkar ghumne', 'path sound', 'raasta awaaz', 'rasta awaz', 'कान', 'कानों', 'कानाला', 'कानाचा', 'कानाच्या', 'कानात', 'कर्णपटह', 'चक्कर घूमने', 'चक्कर फिरल्यावर', 'रास्ता आवाज़', 'मार्ग आवाजाचा', 'কান', 'কানের', 'কানে', 'মাথা ঘোরে', 'পথটা শব্দের', 'પડદો કાનનો', 'કાન', 'કાનનો', 'કાનની', 'કાનમાં', 'ચક્કર ફર્યા', 'રસ્તો અવાજનો', 'ਕੰਨ', 'ਕੰਨਾਂ', 'ਚੱਕਰ ਘੁੰਮਣ', 'ਰਾਹ ਆਵਾਜ਼', 'କାନ', 'କାନର', 'କାନରେ', 'ମୁଣ୍ଡ ବୁଲାଏ', 'ବାଟ ଶବ୍ଦର', 'தலை சுத்துது', 'பாதையை சத்தம்', 'కళ్లు తిరుగుతాయి', 'దారి శబ్దం', 'ತಲೆ ಸುತ್ತುತ್ತೆ', 'ದಾರಿ ಶಬ್ದ', 'തല ചുറ്റുന്നത്', 'വഴി ശബ്ദം'],
  stems: ['காது', 'செவி', 'చెవి', 'కర్ణభేరి', 'ಕಿವಿ', 'ചെവി', 'കർണപട', 'കർണ്ണപട'],
  not: ['elephant', 'hathi', 'हाथी', 'frog', 'frogs', 'mendhak', 'medhak', 'मेंढक', 'बेडूक', 'ব্যাঙ', 'ব্যাঙের', 'தவளை', 'కప్ప', 'દેડકો', 'ಕಪ್ಪೆ', 'തവള', 'ਡੱਡੂ', 'ବେଙ୍ଗ', 'corn'],
  inside: [], near: 0.4,
  glow: { eardrum: 0.5, sound: 0.3, fluid: 0.25, nerve: 0.35, anvil: 0.5, hammer: 0.8, haircells: 0.4 },
  best: { outer: { turn: -38, tilt: 6 }, canal: { turn: 0, tilt: 6 }, eardrum: { turn: -14, tilt: 6 }, hammer: { turn: 4, tilt: 6 }, anvil: { turn: 4, tilt: 6 }, stirrup: { turn: 8, tilt: 6 }, cochlea: { turn: 4, tilt: 6 }, haircells: { turn: 0, tilt: 6 }, rings: { turn: 4, tilt: 6 }, nerve: { turn: 8, tilt: 6 }, tube: { turn: 0, tilt: 6 }, bone: { turn: 4, tilt: 6 }, sound: { turn: 0, tilt: 6, move: 1 }, fluid: { turn: 0, tilt: 6 }, flap: { turn: 0, tilt: 6 }, head: { turn: 0, tilt: 6 } },
  clears: { haircells: ['cochlea'] },
  view: [0.05, 0.12, 1],
  name: 'Kaan (ear)', ask: 'Kaan awaaz ko kaise sunta hai?', file: '/models/ear.glb',
  credit: 'BodyParts3D, © The Database Center for Life Science; Samjhao', source: 'https://github.com/slorksmo/Human-Atlas', licence: 'CC BY 4.0', changed: 'moves',
  parts: [
    { id: 'outer', name: 'Bahari kaan', en: 'outer ear', nodes: ['outer'] },
    { id: 'canal', name: 'Kaan ki nali', en: 'ear canal', nodes: ['canal'] },
    { id: 'eardrum', name: 'Kaan ka parda (eardrum)', en: 'eardrum', nodes: ['drum'] },
    { id: 'hammer', name: 'Hathauda haddi (hammer)', en: 'hammer (malleus)', nodes: ['hammer'] },
    { id: 'anvil', name: 'Nihai haddi (anvil)', en: 'anvil (incus)', nodes: ['anvil'] },
    { id: 'stirrup', name: 'Rakaab haddi (stirrup)', en: 'stirrup (stapes), the smallest bone of the body', nodes: ['stirrup'] },
    { id: 'cochlea', name: 'Cochlea (ghonghe jaisa)', en: 'cochlea', nodes: ['cochlea'] },
    { id: 'haircells', name: 'Baal wali koshikayen', en: 'hair cells', nodes: ['haircells'] },
    { id: 'rings', name: 'Santulan ke chhalle', en: 'balance rings (semicircular canals)', nodes: ['rings', 'bigring'] },
    { id: 'nerve', name: 'Dimaag tak jaati nas (nerve)', en: 'nerve to the brain', nodes: ['nerve', 'bignerve'] },
    { id: 'tube', name: 'Gale tak jaati nali', en: 'tube to the throat (Eustachian tube)', nodes: ['throat_tube'] },
    { id: 'bone', name: 'Khopdi ki haddi', en: 'skull bone', nodes: ['skull', 'room'] },
    { id: 'sound', name: 'Awaaz ki lehar', en: 'sound waves', nodes: ['sound'] },
    { id: 'fluid', name: 'Chhalle ka paani', en: 'fluid in the ring', nodes: ['fluid'] },
    { id: 'flap', name: 'Narm parda (cupula)', en: 'soft flap with hairs (cupula)', nodes: ['flap'] },
    { id: 'head', name: 'Sir', en: 'head', nodes: ['head'] },
  ],
  names: {
    hi: ['बाहरी कान', 'कान की नली', 'कान का पर्दा', 'हथौड़ा हड्डी', 'निहाई हड्डी', 'रकाब हड्डी', 'कर्णावर्त (कॉक्लिया)', 'रोम कोशिकाएँ', 'संतुलन के छल्ले', 'दिमाग तक जाती नस', 'गले तक जाती नली', 'खोपड़ी की हड्डी', 'ध्वनि तरंगें', 'छल्ले का द्रव', 'नरम पर्दा (क्यूपुला)', 'सिर'],
    bn: ['বহিঃকর্ণ', 'কানের নালি', 'কানের পর্দা', 'হাতুড়ি হাড়', 'নেহাই হাড়', 'রেকাব হাড়', 'ককলিয়া', 'রোম কোষ', 'ভারসাম্যের বলয়', 'মস্তিষ্কে যাওয়া স্নায়ু', 'গলায় যাওয়া নালি', 'খুলির হাড়', 'শব্দ তরঙ্গ', 'বলয়ের তরল', 'নরম পর্দা (কিউপুলা)', 'মাথা'],
    ta: ['புறச்செவி', 'செவிக்குழல்', 'செவிப்பறை', 'சுத்தி எலும்பு', 'பட்டடை எலும்பு', 'அங்கவடி எலும்பு', 'நத்தை எலும்பு (காக்ளியா)', 'முடி செல்கள்', 'சமநிலை வளையங்கள்', 'மூளைக்குச் செல்லும் நரம்பு', 'தொண்டைக்குச் செல்லும் குழல்', 'மண்டை எலும்பு', 'ஒலி அலைகள்', 'வளையத்தின் திரவம்', 'மென்மையான மடல்', 'தலை'],
    te: ['బాహ్య చెవి', 'చెవి కాలువ', 'కర్ణభేరి', 'సుత్తి ఎముక', 'దాగలి ఎముక', 'అంకవన్నె ఎముక', 'కర్ణావర్తం (కాక్లియా)', 'రోమ కణాలు', 'సమతుల్య వలయాలు', 'మెదడుకు వెళ్లే నాడి', 'గొంతుకు వెళ్లే నాళం', 'పుర్రె ఎముక', 'ధ్వని తరంగాలు', 'వలయంలోని ద్రవం', 'మెత్తని పొర', 'తల'],
    mr: ['बाह्यकर्ण', 'कानाची नळी', 'कानाचा पडदा', 'हातोडी हाड', 'ऐरण हाड', 'रिकीब हाड', 'कर्णावर्त (कॉक्लिया)', 'रोमपेशी', 'तोलाची वलयं', 'मेंदूकडे जाणारी नस', 'घशाकडे जाणारी नळी', 'कवटीचं हाड', 'ध्वनिलहरी', 'वलयातला द्रव', 'मऊ पडदा (क्युप्युला)', 'डोकं'],
    gu: ['બાહ્ય કાન', 'કાનની નળી', 'કાનનો પડદો', 'હથોડી હાડકું', 'એરણ હાડકું', 'પેંગડું હાડકું', 'કર્ણાવર્ત (કોક્લિયા)', 'રોમ કોષો', 'સંતુલનનાં વલયો', 'મગજ તરફ જતી ચેતા', 'ગળા તરફ જતી નળી', 'ખોપરીનું હાડકું', 'ધ્વનિ તરંગો', 'વલયનું પ્રવાહી', 'નરમ પડદો (ક્યુપ્યુલા)', 'માથું'],
    kn: ['ಹೊರಕಿವಿ', 'ಕಿವಿ ನಾಳ', 'ಕಿವಿಯ ತಮಟೆ', 'ಸುತ್ತಿಗೆ ಮೂಳೆ', 'ಅಡಿಗಲ್ಲು ಮೂಳೆ', 'ರಿಕಾಪು ಮೂಳೆ', 'ಕಾಕ್ಲಿಯಾ (ಬಸವನಹುಳು ಆಕಾರ)', 'ರೋಮ ಕೋಶಗಳು', 'ಸಮತೋಲನದ ಬಳೆಗಳು', 'ಮೆದುಳಿಗೆ ಹೋಗುವ ನರ', 'ಗಂಟಲಿಗೆ ಹೋಗುವ ನಾಳ', 'ತಲೆಬುರುಡೆ ಮೂಳೆ', 'ಶಬ್ದದ ಅಲೆಗಳು', 'ಬಳೆಯ ದ್ರವ', 'ಮೃದು ಪರದೆ (ಕ್ಯುಪುಲಾ)', 'ತಲೆ'],
    ml: ['ബാഹ്യകർണം', 'ചെവിക്കുഴൽ', 'കർണപടം', 'ചുറ്റിക അസ്ഥി', 'അടകല്ല് അസ്ഥി', 'റകാബ് അസ്ഥി', 'കോക്ലിയ (ഒച്ചിന്റെ ആകൃതി)', 'രോമകോശങ്ങൾ', 'തുലനവളയങ്ങൾ', 'തലച്ചോറിലേക്കുള്ള നാഡി', 'തൊണ്ടയിലേക്കുള്ള കുഴൽ', 'തലയോട്ടിയിലെ അസ്ഥി', 'ശബ്ദതരംഗങ്ങൾ', 'വളയത്തിലെ ദ്രാവകം', 'മൃദുവായ പാളി (ക്യുപ്പുല)', 'തല'],
    pa: ['ਬਾਹਰੀ ਕੰਨ', 'ਕੰਨ ਦੀ ਨਲੀ', 'ਕੰਨ ਦਾ ਪਰਦਾ', 'ਹਥੌੜਾ ਹੱਡੀ', 'ਅਹਿਰਨ ਹੱਡੀ', 'ਰਕਾਬ ਹੱਡੀ', 'ਕੌਕਲੀਆ (ਘੋਗੇ ਵਰਗਾ)', 'ਵਾਲਾਂ ਵਾਲੇ ਸੈੱਲ', 'ਸੰਤੁਲਨ ਦੇ ਛੱਲੇ', 'ਦਿਮਾਗ ਤੱਕ ਜਾਂਦੀ ਨਸ', 'ਗਲੇ ਤੱਕ ਜਾਂਦੀ ਨਲੀ', 'ਖੋਪੜੀ ਦੀ ਹੱਡੀ', 'ਆਵਾਜ਼ ਦੀਆਂ ਲਹਿਰਾਂ', 'ਛੱਲੇ ਦਾ ਤਰਲ', 'ਨਰਮ ਪਰਦਾ (ਕਿਊਪੁਲਾ)', 'ਸਿਰ'],
    od: ['ବାହ୍ୟ କର୍ଣ୍ଣ', 'କାନର ନଳୀ', 'କାନର ପରଦା', 'ହାତୁଡ଼ି ହାଡ଼', 'ନିହାଇ ହାଡ଼', 'ରେକାବ ହାଡ଼', 'କକ୍ଲିଆ (ଗେଣ୍ଡା ଆକାର)', 'ରୋମ କୋଷ', 'ସନ୍ତୁଳନ ବଳୟ', 'ମସ୍ତିଷ୍କକୁ ଯାଉଥିବା ସ୍ନାୟୁ', 'ଗଳାକୁ ଯାଉଥିବା ନଳୀ', 'ଖପୁରି ହାଡ଼', 'ଶବ୍ଦ ତରଙ୍ଗ', 'ବଳୟର ତରଳ', 'ନରମ ପରଦା (କ୍ୟୁପୁଲା)', 'ମୁଣ୍ଡ'],
  },
  clips: CLIPS, kinds: KINDS,
  knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Two things, one at a time, and each movement belongs to one of them: set kind and move together. kind=1 (ear): the right ear of a person who looks at you, cut open. Outside is left, the brain is to the right. The path of sound, with move=1 (hear): the outer ear catches the waves (blue rings), they go through the canal, about 2.5 cm long, and push and pull the eardrum, a thin skin about 1 cm wide. It shakes the hammer, the hammer the anvil, the anvil the stirrup. The stirrup, about 3 mm, is the smallest bone of the body; it knocks on the wall of the inner ear. So the shaking gets into the fluid in the cochlea, a tube rolled up like a snail shell. A wave runs along the band in it (orange), the hair cells there bend and make electric signals (bright balls), and the nerve takes them to the brain. Only the brain hears. High notes shake the start of the cochlea, low notes its innermost end. Too loud sound breaks hair cells, and they do not grow again. The eardrum works like the skin of a drum; a hole in it makes hearing weaker. The tube to the throat lets air in behind the eardrum: when the ear feels blocked in a lift, bus or plane, swallowing opens it. The three rings above the cochlea are not for hearing but for balance. kind=2 (balance): one such ring, much enlarged and drawn round a head seen from above, only so that both can be seen turning together; in truth the rings are inside the skull, one set at each ear, each ring about as wide as a pea. move=2 (spin): moment 4 to 12: the head starts to turn, the fluid (blue) stays behind and pushes the soft flap (orange) to one side; its hairs send signals: I am turning. By about 40 the fluid turns along and the flap stands straight. moment 44 to 50: the head stops, but the fluid flows on and pushes the flap to the other side. The nerve reports turning, the eyes say standing still: the brain gets two different stories, and you feel dizzy until the fluid is at rest. It passes; sit down until then. sound is there only in move=1. NOT true to life or not shown: everything behind the eardrum is drawn larger than it is beside the outer ear, the shaking is far larger and slower than real (a real eardrum moves less than a hair is thick, hundreds of times a second), the hair cells are far fewer and larger, and muscles, ear wax and the brain are not in it. The outer ear has its true shape; the inside is a drawing in space.',
  tries: ['Awaaz ka raasta dikhao', 'Kaan ka parda kya karta hai?', 'Ghoomne par chakkar kyun aata hai?', 'Teeno chhoti haddiyan dikhao'],
};
