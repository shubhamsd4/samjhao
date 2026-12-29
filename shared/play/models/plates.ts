import { MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'collide', file: 'Collide', en: 'two land plates push against each other and mountains rise, as in the Himalaya', turn: 14, tilt: 22 },
  { id: 'subduct', file: 'Subduct', en: 'an ocean plate goes down under a land plate, and volcanoes stand above it', turn: 14, tilt: 14 },
  { id: 'apart', file: 'Apart', en: 'two plates move apart and magma fills the gap with new crust', turn: 14, tilt: 28 },
  { id: 'slide', file: 'Slide', en: 'two plates slide past each other in jumps: earthquakes', turn: 14, tilt: 42 },
];

export const PLATES: Body = {
  id: 'plates', near: 0.55, glow: 0.35, view: [0.25, 0.45, 1], inside: [], best: { mountains: { move: 1 }, oceanplate: { move: 2, turn: 8, tilt: 6 }, sea: { move: 2 }, volcanoes: { move: 2 }, newcrust: { move: 3, turn: 5, tilt: 30 }, rightplate: { zoom: 100 }, leftplate: { zoom: 100 }, mantle: { turn: 10, tilt: 4 } },
  words: ['tectonic', 'tectonics', 'plate tectonics', 'tectonic plates', 'tectonic plate', 'earth plates', 'plates earth', 'earthquake', 'earthquakes', 'bhukamp', 'bhookamp', 'subduction', 'fault line', 'continental drift', 'himalaya kaise', 'himalaya bana', 'himalayas formed', 'himalayas form', 'mountains formed', 'mountains form', 'भूकंप', 'भूकम्प', 'dharti platein', 'prithvi platein'],
  stems: ['विवर्तनिक', 'प्लेट टेक्टॉनिक', 'हिमालय कैसे', 'भूकंपा', 'ভূমিকম্প', 'পাত সংস্থান', 'ভূগাঠনিক', 'நிலநடுக்கம்', 'பூகம்ப', 'நிலத்தட்ட', 'భూకంప', 'భూ ఫలక', 'भूपट्ट', 'ભૂકંપ', 'ભૂતકતી', 'ಭೂಕಂಪ', 'ಭೂಫಲಕ', 'ഭൂകമ്പ', 'ഭൂചലന', 'ਭੂਚਾਲ', 'ਭੁਚਾਲ', 'ଭୂମିକମ୍ପ', 'ଭୂକମ୍ପ', 'हिमालय बन', 'हिमालय तयार', 'हिमालय कसा', 'হিমালয় তৈরি', 'হিমালয় সৃষ্টি', 'இமயமலை உருவா', 'இமயமலை எப்படி', 'హిమాలయ ఏర్ప', 'હિમાલય બન', 'ಹಿಮಾಲಯ ಹುಟ್ಟ', 'ಹಿಮಾಲಯ ರೂಪ', 'ಹಿಮಾಲಯ ಹೇಗೆ', 'ഹിമാലയ ഉണ്ടാ', 'ഹിമാലയ രൂപ', 'ਹਿਮਾਲਿਆ ਬਣ', 'ਹਿਮਾਲਾ ਬਣ', 'ହିମାଳୟ ତିଆରି', 'ହିମାଳୟ ସୃଷ୍ଟି', 'पृथ्वी प्लेट', 'পৃথিবীর পাত', 'புவித்தட்ட', 'భూమి పలక', 'પૃથ્વી પ્લેટ', 'ಭೂಮಿಯ ಫಲಕ', 'ഭൂമിയുടെ ഫലക', 'ਧਰਤੀ ਪਲੇਟ', 'ପୃଥିବୀ ପ୍ଲେଟ'],
  not: ['relief fund'],
  name: 'Dharti ki platein', ask: 'Himalaya kaise bana?', file: '/models/plates.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'leftplate', name: 'Baayi plate', en: 'left plate', nodes: ['leftplate'] },
    { id: 'rightplate', name: 'Daayi plate', en: 'right plate', nodes: ['rightplate'] },
    { id: 'mantle', name: 'Mantle', en: 'mantle', nodes: ['mantle'] },
    { id: 'mountains', name: 'Pahaad', en: 'mountains', nodes: ['mountains'] },
    { id: 'oceanplate', name: 'Samudri plate', en: 'ocean plate', nodes: ['oceanplate'] },
    { id: 'sea', name: 'Samudra', en: 'sea', nodes: ['sea'] },
    { id: 'volcanoes', name: 'Jwalamukhi', en: 'volcanoes', nodes: ['volcanoes'] },
    { id: 'newcrust', name: 'Naya magma', en: 'new crust from magma', nodes: ['newcrust'] },
  ],
  names: {
    hi: ['बाईं प्लेट', 'दाईं प्लेट', 'मेंटल', 'पहाड़', 'महासागरीय प्लेट', 'समुद्र', 'ज्वालामुखी', 'नई भूपर्पटी'],
    bn: ['বাম পাত', 'ডান পাত', 'গুরুমণ্ডল', 'পর্বত', 'মহাসাগরীয় পাত', 'সমুদ্র', 'আগ্নেয়গিরি', 'নতুন ভূত্বক'],
    ta: ['இடது தட்டு', 'வலது தட்டு', 'கவசம்', 'மலைகள்', 'கடல் தட்டு', 'கடல்', 'எரிமலைகள்', 'புதிய மேலோடு'],
    te: ['ఎడమ ఫలకం', 'కుడి ఫలకం', 'ప్రావారం', 'పర్వతాలు', 'సముద్ర ఫలకం', 'సముద్రం', 'అగ్నిపర్వతాలు', 'కొత్త భూపటలం'],
    mr: ['डावी पट्टिका', 'उजवी पट्टिका', 'प्रावरण', 'पर्वत', 'महासागरी पट्टिका', 'समुद्र', 'ज्वालामुखी', 'नवे भूकवच'],
    gu: ['ડાબી પ્લેટ', 'જમણી પ્લેટ', 'મેન્ટલ', 'પર્વતો', 'મહાસાગરીય પ્લેટ', 'સમુદ્ર', 'જ્વાળામુખી', 'નવો પોપડો'],
    kn: ['ಎಡ ಫಲಕ', 'ಬಲ ಫಲಕ', 'ಮ್ಯಾಂಟಲ್', 'ಪರ್ವತಗಳು', 'ಸಾಗರ ಫಲಕ', 'ಸಮುದ್ರ', 'ಜ್ವಾಲಾಮುಖಿಗಳು', 'ಹೊಸ ಭೂಕವಚ'],
    ml: ['ഇടത് ഫലകം', 'വലത് ഫലകം', 'മാന്റിൽ', 'പർവതങ്ങൾ', 'സമുദ്ര ഫലകം', 'കടൽ', 'അഗ്നിപർവതങ്ങൾ', 'പുതിയ ഭൂവൽക്കം'],
    pa: ['ਖੱਬੀ ਪਲੇਟ', 'ਸੱਜੀ ਪਲੇਟ', 'ਮੈਂਟਲ', 'ਪਹਾੜ', 'ਸਮੁੰਦਰੀ ਪਲੇਟ', 'ਸਮੁੰਦਰ', 'ਜਵਾਲਾਮੁਖੀ', 'ਨਵੀਂ ਪੇਪੜੀ'],
    od: ['ବାମ ପ୍ଲେଟ', 'ଡାହାଣ ପ୍ଲେଟ', 'ମ୍ୟାଣ୍ଟଲ', 'ପର୍ବତ', 'ମହାସାଗରୀୟ ପ୍ଲେଟ', 'ସମୁଦ୍ର', 'ଆଗ୍ନେୟଗିରି', 'ନୂଆ ଭୂତ୍ୱକ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, ...TURNS, ZOOM],
  facts: 'The outer shell of the Earth is broken into about seven large plates and many small ones, which move a few centimetres in a year, about as fast as nails grow, carried by the slow flow in the hot mantle below. The mantle is hot solid rock that flows very slowly, not a sea of lava. Here are two plates and four things that happen where plates meet. move=collide: two plates with land on them push against each other, neither goes down easily, and the rock folds up into mountains. India\'s plate has pushed into Asia for about 50 million years, and that made the Himalaya, which still grow by some millimetres in a year. move=subduct: a heavier ocean plate goes down under a land plate; water from it helps rock in the mantle to melt, and the magma feeds a row of volcanoes, such as the Andes. move=apart: two plates move away from each other, magma comes up between them and becomes new crust, as in the middle of the Atlantic and in the East African Rift. move=slide: two plates slide past each other. They stick, the strain grows, and then they jump: each jump is an earthquake. The road that crosses both plates shows how far they have moved. The San Andreas fault in California is one. Earthquakes happen at all such edges, also in the Himalaya. During one: drop, take cover under a strong table, hold on. NOT true to life: millions of years pass in a few seconds, then the model jumps back to its beginning and starts again, plates do not really go back; the road is only a mark, and the mountains are drawn far too high. The inside of the Earth is in the model earth, one volcano in the model volcano.',
  tries: ['Do plates takrayein toh kya hota hai?', 'Bhukamp kaise aata hai?', 'Himalaya kaise bana?', 'Plates alag ho jayein toh?'],
};
