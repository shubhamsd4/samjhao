import { MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'day', file: 'Day', en: 'the Earth spins once on its axis: day and night', about: 'earth', wide: 1.75, turn: 0, tilt: 12 },
  { id: 'month', file: 'Month', en: 'the Moon goes once round the Earth. Light the moon to see its phases as they look from the Earth. moment 0 is new moon, 25 first quarter, 50 full moon, 75 last quarter', about: 'earth', wide: 3.5, turn: 0, tilt: 38 },
  { id: 'year', file: 'Year', en: 'the Earth goes once round the Sun: seasons. moment 0 is June, 25 September, 50 December, 75 March', tilt: 30 },
  { id: 'solar', file: 'Solar eclipse', en: 'a solar eclipse: the Moon comes between the Sun and the Earth, and its shadow crosses the Earth. moment 50 is the middle of it', about: 'earth', wide: 3.2, turn: -35, tilt: 16, shadows: true },
  { id: 'lunar', file: 'Lunar eclipse', en: 'a lunar eclipse: the Moon goes through the shadow of the Earth. moment 50 is the middle of it', about: 'earth', wide: 3.6, turn: -20, tilt: 24, shadows: true },
];

export const DAYNIGHT: Body = {
  id: 'daynight',
  words: ['day night', 'days nights', 'din raat', 'raat din', 'eclipse', 'eclipses', 'grahan', 'moon phases', 'moon phase', 'phases moon', 'full moon', 'new moon', 'purnima', 'amavasya', 'chand kala', 'chandrakala', 'rotation earth', 'दिन रात', 'दिवस रात्र', 'earth rotation', 'earth rotates', 'din raatein', 'prithvi ghoomti', 'prithvi ghumti', 'पृथ्वी घूर्णन', 'পৃথিবীর আহ্নিক', 'দিন রাত', 'দিনরাত', 'இரவு பகல்', 'పగలు రాత్రి', 'રાત દિવસ', 'ಹಗಲು ರಾತ್ರಿ', 'ರಾತ್ರಿ ಹಗಲು', 'രാവും പകലും', 'രാത്രിയും പകലും', 'ਦਿਨ ਰਾਤ', 'ଦିନ ରାତି'],
  stems: ['ग्रहण', 'सूर्यग्रहण', 'चंद्रग्रहण', 'चन्द्रग्रहण', 'সূর্যগ্রহণ', 'চন্দ্রগ্রহণ', 'சூரியகிரகண', 'சந்திரகிரகண', 'సూర్యగ్రహణ', 'చంద్రగ్రహణ', 'સૂર્યગ્રહણ', 'ચંદ્રગ્રહણ', 'ಸೂರ್ಯಗ್ರಹಣ', 'ಚಂದ್ರಗ್ರಹಣ', 'സൂര്യഗ്രഹണ', 'ചന്ദ്രഗ്രഹണ', 'ਸੂਰਜਗ੍ਰਹਿਣ', 'ସୂର୍ଯ୍ୟପରାଗ', 'ଚନ୍ଦ୍ରଗ୍ରହଣ', 'पूर्णिमा', 'अमावस्या', 'चंद्रकला', 'चंद्रमा कला', 'দিন রাত', 'গ্রহণ', 'পূর্ণিমা', 'பகல் இரவு', 'கிரகண', 'பௌர்ணமி', 'పగలు రాత్రి', 'గ్రహణ', 'పౌర్ణమి', 'દિવસ રાત', 'ગ્રહણ', 'પૂનમ', 'ಹಗಲು ರಾತ್ರಿ', 'ಗ್ರಹಣ', 'ಹುಣ್ಣಿಮೆ', 'പകല രാത്രി', 'പകലും രാത്രി', 'ഗ്രഹണ', 'പൗർണമി', 'ਦਿਨ ਰਾਤ', 'ਗ੍ਰਹਿਣ', 'ਪੂਰਨਮਾਸ਼ੀ', 'ଦିନ ରାତି', 'ପରାଗ', 'ପୂର୍ଣ୍ଣିମା', 'दिवस रात्र', 'দিন ও রাত', 'பகல இரவ', 'రాత్రి పగ', 'દિવસ અને રાત', 'രാത്രി പക'],
  not: ['ପରାଗରେଣୁ', 'ପରାଗସଙ୍ଗମ', 'cricket', 'ipl', 'netflix', 'electron', 'electronic', 'series', 'match', 'shift', 'padhai', 'study', 'studying', 'मैच'],
  inside: [], follow: true, lamp: { from: 'sun', to: 'earth' }, seenFrom: { moon: 'earth' }, near: 0.12, glow: 0.06, clears: { earth: ['orbit'], axis: ['orbit'], equator: ['orbit'], india: ['orbit'], moon: ['axis', 'equator', 'india', 'orbit'] }, view: [0, 0.5, 1],
  best: { sun: { zoom: 90 }, earth: { turn: 0, tilt: 12, zoom: 100 }, moon: { zoom: 290 }, india: { turn: 0, tilt: 15, zoom: 130 }, axis: { turn: 0, tilt: 5, zoom: 140 }, equator: { turn: 0, tilt: 12, zoom: 100 } },
  name: 'Din, raat aur chaand', ask: 'Din aur raat kaise hote hain?', file: '/models/daynight.glb',
  credit: 'Solar System Scope (pictures, from NASA data)', source: 'https://www.solarsystemscope.com/textures/', licence: 'CC BY 4.0', changed: 'fits',
  parts: [
    { id: 'sun', name: 'Suraj', en: 'Sun', nodes: ['sun'] },
    { id: 'earth', name: 'Prithvi (Earth)', en: 'Earth', nodes: ['earth'] },
    { id: 'moon', name: 'Chand', en: 'Moon', nodes: ['moon'] },
    { id: 'axis', name: 'Dhuri (axis)', en: 'axis of the Earth', nodes: ['axis'] },
    { id: 'equator', name: 'Bhumadhya rekha (equator)', en: 'equator', nodes: ['equator'] },
    { id: 'india', name: 'Bharat (India)', en: 'India', nodes: ['india'] },
    { id: 'orbit', name: 'Prithvi ki kaksha (orbit)', en: 'orbit of the Earth', nodes: ['orbit'] },
  ],
  names: {
    hi: ['सूर्य', 'पृथ्वी', 'चंद्रमा', 'पृथ्वी की धुरी', 'भूमध्य रेखा', 'भारत', 'पृथ्वी की कक्षा'],
    bn: ['সূর্য', 'পৃথিবী', 'চাঁদ', 'পৃথিবীর অক্ষ', 'নিরক্ষরেখা', 'ভারত', 'পৃথিবীর কক্ষপথ'],
    ta: ['சூரியன்', 'பூமி', 'நிலா', 'பூமியின் அச்சு', 'நிலநடுக்கோடு', 'இந்தியா', 'பூமியின் சுற்றுப்பாதை'],
    te: ['సూర్యుడు', 'భూమి', 'చంద్రుడు', 'భూమి అక్షం', 'భూమధ్యరేఖ', 'భారతదేశం', 'భూమి కక్ష్య'],
    mr: ['सूर्य', 'पृथ्वी', 'चंद्र', 'पृथ्वीचा अक्ष', 'विषुववृत्त', 'भारत', 'पृथ्वीची कक्षा'],
    gu: ['સૂર્ય', 'પૃથ્વી', 'ચંદ્ર', 'પૃથ્વીની ધરી', 'વિષુવવૃત્ત', 'ભારત', 'પૃથ્વીની ભ્રમણકક્ષા'],
    kn: ['ಸೂರ್ಯ', 'ಭೂಮಿ', 'ಚಂದ್ರ', 'ಭೂಮಿಯ ಅಕ್ಷ', 'ಸಮಭಾಜಕ ವೃತ್ತ', 'ಭಾರತ', 'ಭೂಮಿಯ ಕಕ್ಷೆ'],
    ml: ['സൂര്യൻ', 'ഭൂമി', 'ചന്ദ്രൻ', 'ഭൂമിയുടെ അച്ചുതണ്ട്', 'ഭൂമധ്യരേഖ', 'ഇന്ത്യ', 'ഭൂമിയുടെ ഭ്രമണപഥം'],
    pa: ['ਸੂਰਜ', 'ਧਰਤੀ', 'ਚੰਦ', 'ਧਰਤੀ ਦੀ ਧੁਰੀ', 'ਭੂ-ਮੱਧ ਰੇਖਾ', 'ਭਾਰਤ', 'ਧਰਤੀ ਦਾ ਪੰਧ'],
    od: ['ସୂର୍ଯ୍ୟ', 'ପୃଥିବୀ', 'ଚନ୍ଦ୍ର', 'ପୃଥିବୀର ଅକ୍ଷ', 'ବିଷୁବ ରେଖା', 'ଭାରତ', 'ପୃଥିବୀର କକ୍ଷପଥ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'All the light comes from the Sun, so the side of the Earth and of the Moon that faces it is bright and the other side is dark. A red pin stands on India. At rest and at moment 0 of the day it is afternoon there; in the solar eclipse India is under the shadow, in the lunar one it is night there. Day and night (move=day): the Earth spins on its axis once in 24 hours, from west to east, so the pin goes from night into morning, day, evening and night again. The Sun does not go round the Earth. Seasons (move=year): the axis leans 23.4 degrees and points the same way all year. In June the north half leans towards the Sun: it gets steeper light and longer days, so it is summer in the north and winter in the south; in December it is the other way round; in March and September day and night are about equal. The distance to the Sun is NOT the reason: the Earth is even a little nearer in early January. One round takes about 365 and a quarter days. Phases (move=month with part moon, which is then seen from the Earth): the Sun always lights half of the Moon, and we see more or less of that half as it goes round. New moon (amavasya): it is on the Sun\'s side, and its dark side faces us. First quarter: half lit. Full moon (purnima): it is on the side away from the Sun. Last quarter: the other half. From new moon to new moon takes about 29 and a half days. The phases are NOT the shadow of the Earth. Solar eclipse (move=solar): only at new moon, when the Moon\'s shadow falls on a small part of the Earth. Never look at it without proper eclipse glasses. Lunar eclipse (move=lunar): only at full moon, when the Moon goes through the Earth\'s shadow; everybody on the night side can watch it safely. There is no eclipse every month because the Moon\'s orbit leans about 5 degrees; in the months shown here no shadow falls, only in the two eclipses. NOT true to life: the sizes and distances (the Sun is 109 Earths wide and very far away; the Moon is about 30 Earths away), in the month the Earth spins only 4 times and in the year 12 times, and the Moon goes round 5 times a year. The Moon\'s shadow is really far smaller on the Earth, only some 100 to 200 km wide where the Sun is fully covered. In a lunar eclipse the real Moon glows dark red; here it only gets dark. For the planets there is the model solarsystem, and for June, September, December and March side by side the model seasons.',
  tries: ['Din raat kaise hote hain?', 'India mein raat kab hoti hai, dikhao', 'Chand ka aakaar kyun badalta hai?', 'Surya grahan dikhao'],
};
