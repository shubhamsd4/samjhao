import { MOMENT, MOVE, OPEN, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'form', file: 'Form', en: 'a cyclone forms: warm moist air rises from the sea (red arrows), clouds grow, join and begin to turn, and an eye opens. moment 25 is separate clouds, 55 a young storm, 90 the full cyclone', turn: 8, tilt: 34 },
  { id: 'spin', file: 'Spin', en: 'it spins anticlockwise, seen from above, as in India; the wind (red arrows) curves in instead of going straight to the middle', turn: 0, tilt: 58 },
  { id: 'air', file: 'Air', en: 'how the air goes: warm moist air in and up (red), cool air out at the top (blue), a little sinking in the eye. With open=100 it is seen inside', turn: 8, tilt: 20 },
  { id: 'land', file: 'Land', en: 'it reaches land: no more warm sea water to feed it (the red arrows stop), so it slows, the eye closes and it dies out. moment 10 is over the sea, 50 at the coast, 78 weak over land', turn: 8, tilt: 36 },
];

export const CYCLONE: Body = {
  id: 'cyclone', near: 0.42, view: [0.12, 0.62, 1], inside: ['eyewall'], glow: { sea: 0.1, warm: 0.3, cool: 0.08, rain: 0.15, eye: 0.9, land: 0.6, eyewall: 0.75, bands: 0.75, shield: 0.75 },
  best: { eye: { open: 100, turn: 6, tilt: 18 }, eyewall: { open: 100, turn: 6, tilt: 18 }, bands: { turn: 0, tilt: 52 }, shield: { turn: 6, tilt: 40 }, sea: { turn: 8, tilt: 26 }, land: { turn: -20, tilt: 34 }, warm: { move: 3, open: 100, turn: 6, tilt: 20 }, cool: { move: 3, turn: 6, tilt: 32 }, rain: { move: 2, turn: 8, tilt: 4, zoom: 140 } },
  words: ['cyclone', 'cyclones', 'hurricane', 'hurricanes', 'typhoon', 'typhoons', 'toofan', 'toofaan', 'tufan', 'tufaan', 'toofano', 'chakravat', 'chakrawat', 'chakravaat', 'cyclone eye', 'eye storm', 'toofan aankh', 'toofan ankh', 'chakravat aankh', 'तूफ़ान', 'तूफान', 'साइक्लोन', 'সাইক্লোন', 'சூறாவளி', 'సైక్లోన్', 'સાયક્લોન', 'ಸೈಕ್ಲೋನ್', 'സൈക്ലോൺ', 'ਤੂਫ਼ਾਨ', 'ਤੂਫਾਨ', 'ସାଇକ୍ଲୋନ'],
  stems: ['चक्रवात', 'चक्रीवादळ', 'ঘূর্ণিঝড়', 'ঘূর্ণিঝড', 'புயல', 'తుఫాను', 'తుపాను', 'વાવાઝોડ', 'ચક્રવાત', 'ಚಂಡಮಾರುತ', 'ചുഴലിക്കാറ്റ', 'ਚੱਕਰਵਾਤ', 'ବାତ୍ୟା'],
  not: ['mail', 'express', 'separator', 'geomagnetic', 'solar'],
  name: 'Chakravaat (cyclone)', ask: 'Samundar mein toofan kaise banta hai?', file: '/models/cyclone.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'eye', name: 'Toofan ki aankh', en: 'eye of the cyclone', nodes: ['eye'] },
    { id: 'eyewall', name: 'Aankh ke chaaron taraf baadal ki deewar', en: 'eyewall', nodes: ['eyewall'] },
    { id: 'bands', name: 'Baarish ke baadalon ki pattiyan', en: 'rain bands', nodes: ['bands'] },
    { id: 'shield', name: 'Sabse upar ke baadal', en: 'high clouds on top', nodes: ['shield', 'lid'] },
    { id: 'warm', name: 'Garam nam hawa', en: 'warm moist air', nodes: ['warm', 'steam'] },
    { id: 'cool', name: 'Thandi hawa', en: 'cool air', nodes: ['cool'] },
    { id: 'rain', name: 'Baarish', en: 'rain', nodes: ['rain'] },
    { id: 'sea', name: 'Garam samundar', en: 'warm sea', nodes: ['sea'] },
    { id: 'land', name: 'Zameen', en: 'land', nodes: ['land'] },
  ],
  names: {
    hi: ['चक्रवात की आँख', 'आँख के चारों ओर बादल की दीवार', 'बारिश के बादलों की पट्टियाँ', 'सबसे ऊपर के बादल', 'गरम नम हवा', 'ठंडी हवा', 'बारिश', 'गरम समुद्र', 'ज़मीन'],
    bn: ['ঘূর্ণিঝড়ের চোখ', 'চোখের চারপাশে মেঘের দেওয়াল', 'বৃষ্টির মেঘের সারি', 'সবচেয়ে উপরের মেঘ', 'গরম ভেজা বাতাস', 'ঠান্ডা বাতাস', 'বৃষ্টি', 'গরম সমুদ্র', 'ডাঙা'],
    ta: ['புயலின் கண்', 'கண்ணைச் சுற்றிய மேகச் சுவர்', 'மழை மேகப் பட்டைகள்', 'உச்சியில் உள்ள மேகங்கள்', 'சூடான ஈரக் காற்று', 'குளிர்ந்த காற்று', 'மழை', 'சூடான கடல்', 'நிலம்'],
    te: ['తుఫాను కన్ను', 'కన్ను చుట్టూ మేఘాల గోడ', 'వాన మేఘాల పట్టీలు', 'అన్నిటికన్నా పైనున్న మేఘాలు', 'వెచ్చని తేమ గాలి', 'చల్లని గాలి', 'వాన', 'వెచ్చని సముద్రం', 'నేల'],
    mr: ['चक्रीवादळाचा डोळा', 'डोळ्याभोवतीची ढगांची भिंत', 'पावसाच्या ढगांचे पट्टे', 'सर्वात वरचे ढग', 'गरम दमट हवा', 'थंड हवा', 'पाऊस', 'गरम समुद्र', 'जमीन'],
    gu: ['વાવાઝોડાની આંખ', 'આંખની આસપાસ વાદળની દીવાલ', 'વરસાદી વાદળોના પટ્ટા', 'સૌથી ઉપરનાં વાદળો', 'ગરમ ભેજવાળી હવા', 'ઠંડી હવા', 'વરસાદ', 'ગરમ દરિયો', 'જમીન'],
    kn: ['ಚಂಡಮಾರುತದ ಕಣ್ಣು', 'ಕಣ್ಣಿನ ಸುತ್ತಲಿನ ಮೋಡದ ಗೋಡೆ', 'ಮಳೆ ಮೋಡಗಳ ಪಟ್ಟಿಗಳು', 'ಅತಿ ಮೇಲಿನ ಮೋಡಗಳು', 'ಬಿಸಿ ತೇವದ ಗಾಳಿ', 'ತಣ್ಣನೆಯ ಗಾಳಿ', 'ಮಳೆ', 'ಬೆಚ್ಚಗಿನ ಸಮುದ್ರ', 'ನೆಲ'],
    ml: ['ചുഴലിക്കാറ്റിന്റെ കണ്ണ്', 'കണ്ണിന് ചുറ്റുമുള്ള മേഘഭിത്തി', 'മഴമേഘങ്ങളുടെ നിരകൾ', 'ഏറ്റവും മുകളിലെ മേഘങ്ങൾ', 'ചൂടുള്ള ഈർപ്പമുള്ള വായു', 'തണുത്ത വായു', 'മഴ', 'ചൂടുള്ള കടൽ', 'കര'],
    pa: ['ਚੱਕਰਵਾਤ ਦੀ ਅੱਖ', 'ਅੱਖ ਦੁਆਲੇ ਬੱਦਲਾਂ ਦੀ ਕੰਧ', 'ਮੀਂਹ ਵਾਲੇ ਬੱਦਲਾਂ ਦੀਆਂ ਪੱਟੀਆਂ', 'ਸਭ ਤੋਂ ਉੱਪਰਲੇ ਬੱਦਲ', 'ਗਰਮ ਨਮ ਹਵਾ', 'ਠੰਢੀ ਹਵਾ', 'ਮੀਂਹ', 'ਗਰਮ ਸਮੁੰਦਰ', 'ਜ਼ਮੀਨ'],
    od: ['ବାତ୍ୟାର ଆଖି', 'ଆଖି ଚାରିପଟେ ମେଘର କାନ୍ଥ', 'ବର୍ଷା ମେଘର ପଟି', 'ସବୁଠାରୁ ଉପର ମେଘ', 'ଗରମ ଓଦା ପବନ', 'ଥଣ୍ଡା ପବନ', 'ବର୍ଷା', 'ଗରମ ସମୁଦ୍ର', 'ସ୍ଥଳଭାଗ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), OPEN, SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'A cyclone over a round piece of warm sea, with a coast, trees and houses on the right. open=100 cuts the storm and the sea through the middle and shows the eye and the wall around it. Cyclone, hurricane and typhoon are the same kind of storm with different names in different seas; in the Bay of Bengal and the Arabian Sea it is a cyclone. move=form: it needs sea water of about 27 degrees or more. The water evaporates, warm moist air rises (red arrows), the vapour turns into cloud drops and gives off heat, that warms the air more, so it rises faster and the pressure below falls; more moist air rushes in from all sides. That is its engine: heat from warm water. It takes some days. move=spin: air rushes towards the low pressure in the middle, but because the Earth turns, its way is bent to the right in the northern half of the Earth (the Coriolis effect), so it misses the middle and circles it, anticlockwise seen from above. In the southern half it is clockwise. Close to the equator there is almost no such bending, and hardly any cyclones form. move=air: red is warm moist air that spirals in near the sea and rises in the eyewall; blue is cool air that flows out at the top, turning the other way, and a little air that sinks in the eye. Eye (the pale blue column, which in reality is only clear air): calm, with little wind and few clouds, often 30 to 60 km wide. After it passes, the strong wind comes back from the other side, so it is dangerous to go outside in it. Eyewall: a ring of the tallest clouds with the strongest wind and the heaviest rain. Rain bands: long curved rows of rain cloud. move=land: over land there is no warm sea water to feed it, and hills, trees and houses rub against the wind, so it gets weaker in a day or two; it can still bring heavy rain and floods. Moving air and rain can only be seen in the movements. NOT true to life: a real cyclone is hundreds of km wide but only about 15 km high, so here it is far too tall; the eye is too wide, the trees and houses are gigantic, and it is much too fast. Arrows are signs, air has no colour. The model does not show the high sea waves that a cyclone pushes onto the coast (storm surge), which do the most harm, nor lightning, nor the turning of the Earth itself. A tornado is something else: much smaller and over land.',
  tries: ['Toofan ki aankh kya hoti hai?', 'Toofan ghoomta kyun hai?', 'Zameen par aakar kamzor kyun padta hai?', 'Andar se dikhao'],
};
