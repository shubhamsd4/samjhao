import { MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [{ id: 'orbit', file: 'Orbits', en: 'the planets go round the Sun and the Moon goes round the Earth' }];

export const SOLARSYSTEM: Body = {
  id: 'solarsystem',
  words: ['solar system', 'planet', 'planets', 'jupiter', 'saturn', 'uranus', 'neptune', 'mars', 'mercury venus', 'saur mandal', 'saurmandal', 'sauramandal', 'grah', 'graho', 'grahon', 'ग्रह', 'ग्रहों', 'ग्रहांची', 'গ্রহ', 'গ্রহগুলি', 'গ্রহগুলো', 'கோள்', 'கோள்கள்', 'గ్రహం', 'గ్రహాలు', 'ગ્રહ', 'ગ્રહો', 'ಗ್ರಹ', 'ಗ್ರಹಗಳು', 'ഗ്രഹം', 'ഗ്രഹങ്ങൾ', 'ਗ੍ਰਹਿ', 'ଗ୍ରହ', 'ଗ୍ରହମାନେ'],
  stems: ['सौरमंडल', 'सौरमण्डल', 'सौर मंडल', 'सौर मण्डल', 'सूर्यमाल', 'সৌরজগ', 'সৌরমণ্ডল', 'சூரிய குடும்ப', 'சூரியக் குடும்ப', 'సౌర కుటుంబ', 'సౌరకుటుంబ', 'సౌర వ్యవస్థ', 'સૌરમંડળ', 'સૂર્યમંડળ', 'ಸೌರವ್ಯೂಹ', 'ಸೌರಮಂಡಲ', 'സൗരയൂഥ', 'ਸੂਰਜੀ ਮੰਡਲ', 'ਸੂਰਜ ਮੰਡਲ', 'ਸੌਰ ਮੰਡਲ', 'ସୌରଜଗତ', 'ସୌରମଣ୍ଡଳ'],
  not: ['atom', 'climate', 'plastic', 'kundli', 'horoscope', 'astrology', 'jyotish', 'परमाणु', 'कुंडली', 'ज्योतिष'],
  inside: [], follow: true, near: 0.14, glow: 0.12, view: [0, 0.62, 1],
  best: { sun: { zoom: 90 }, mercury: { zoom: 260 }, venus: { zoom: 190 }, earth: { zoom: 150 }, moon: { zoom: 330 }, mars: { zoom: 230 }, jupiter: { zoom: 100 }, saturn: { tilt: 14, zoom: 95 }, uranus: { zoom: 150 }, neptune: { zoom: 160 }, orbits: { zoom: 135 } },
  /** On their way round, others would pass between it and the learner. */
  clears: { mercury: ['sun', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'], venus: ['sun', 'mercury', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'], earth: ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'], moon: ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'], mars: ['earth', 'moon', 'jupiter', 'saturn', 'uranus', 'neptune'], jupiter: ['saturn', 'uranus', 'neptune'], saturn: ['uranus', 'neptune'], uranus: ['neptune'] },
  name: 'Saur mandal', ask: 'Saur mandal mein kaun kaun se grah hain?', file: '/models/solarsystem.glb',
  credit: 'Solar System Scope (planet pictures, from NASA data)', source: 'https://www.solarsystemscope.com/textures/', licence: 'CC BY 4.0', changed: 'fits',
  parts: [
    { id: 'sun', name: 'Suraj', en: 'Sun', nodes: ['sun'] },
    { id: 'mercury', name: 'Budh (Mercury)', en: 'Mercury', nodes: ['mercury'] },
    { id: 'venus', name: 'Shukra (Venus)', en: 'Venus', nodes: ['venus'] },
    { id: 'earth', name: 'Prithvi (Earth)', en: 'Earth', nodes: ['earth'] },
    { id: 'moon', name: 'Chand', en: 'Moon', nodes: ['moon'] },
    { id: 'mars', name: 'Mangal (Mars)', en: 'Mars', nodes: ['mars'] },
    { id: 'jupiter', name: 'Brihaspati (Jupiter)', en: 'Jupiter', nodes: ['jupiter'] },
    { id: 'saturn', name: 'Shani (Saturn)', en: 'Saturn', nodes: ['saturn'] },
    { id: 'uranus', name: 'Uranus', en: 'Uranus', nodes: ['uranus'] },
    { id: 'neptune', name: 'Neptune', en: 'Neptune', nodes: ['neptune'] },
    { id: 'orbits', name: 'Kaksha (orbit)', en: 'orbits', nodes: ['orbits'] },
  ],
  names: {
    hi: ['सूर्य', 'बुध', 'शुक्र', 'पृथ्वी', 'चंद्रमा', 'मंगल', 'बृहस्पति', 'शनि', 'यूरेनस', 'नेपच्यून', 'कक्षाएँ'],
    bn: ['সূর্য', 'বুধ', 'শুক্র', 'পৃথিবী', 'চাঁদ', 'মঙ্গল', 'বৃহস্পতি', 'শনি', 'ইউরেনাস', 'নেপচুন', 'কক্ষপথ'],
    ta: ['சூரியன்', 'புதன்', 'வெள்ளி', 'பூமி', 'நிலா', 'செவ்வாய்', 'வியாழன்', 'சனி', 'யுரேனஸ்', 'நெப்டியூன்', 'சுற்றுப்பாதைகள்'],
    te: ['సూర్యుడు', 'బుధుడు', 'శుక్రుడు', 'భూమి', 'చంద్రుడు', 'అంగారకుడు', 'గురుడు', 'శని', 'యురేనస్', 'నెప్ట్యూన్', 'కక్ష్యలు'],
    mr: ['सूर्य', 'बुध', 'शुक्र', 'पृथ्वी', 'चंद्र', 'मंगळ', 'गुरू', 'शनी', 'युरेनस', 'नेपच्यून', 'कक्षा'],
    gu: ['સૂર્ય', 'બુધ', 'શુક્ર', 'પૃથ્વી', 'ચંદ્ર', 'મંગળ', 'ગુરુ', 'શનિ', 'યુરેનસ', 'નેપ્ચ્યૂન', 'ભ્રમણકક્ષા'],
    kn: ['ಸೂರ್ಯ', 'ಬುಧ', 'ಶುಕ್ರ', 'ಭೂಮಿ', 'ಚಂದ್ರ', 'ಮಂಗಳ', 'ಗುರು', 'ಶನಿ', 'ಯುರೇನಸ್', 'ನೆಪ್ಚೂನ್', 'ಕಕ್ಷೆಗಳು'],
    ml: ['സൂര്യൻ', 'ബുധൻ', 'ശുക്രൻ', 'ഭൂമി', 'ചന്ദ്രൻ', 'ചൊവ്വ', 'വ്യാഴം', 'ശനി', 'യുറാനസ്', 'നെപ്റ്റ്യൂൺ', 'ഭ്രമണപഥങ്ങൾ'],
    pa: ['ਸੂਰਜ', 'ਬੁੱਧ', 'ਸ਼ੁੱਕਰ', 'ਧਰਤੀ', 'ਚੰਦ', 'ਮੰਗਲ', 'ਬ੍ਰਹਿਸਪਤੀ', 'ਸ਼ਨੀ', 'ਯੂਰੇਨਸ', 'ਨੈਪਚੂਨ', 'ਗ੍ਰਹਿ ਪੰਧ'],
    od: ['ସୂର୍ଯ୍ୟ', 'ବୁଧ', 'ଶୁକ୍ର', 'ପୃଥିବୀ', 'ଚନ୍ଦ୍ର', 'ମଙ୍ଗଳ', 'ବୃହସ୍ପତି', 'ଶନି', 'ୟୁରାନସ', 'ନେପଚୁନ', 'କକ୍ଷପଥ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, ...TURNS, ZOOM],
  facts: 'Standing still, the planets are in a row to the right of the Sun, in their order from it: Mercury, Venus, Earth with the Moon, Mars, Jupiter, Saturn, Uranus, Neptune. Real planets are almost never in a row: this is only to show the order. With move=orbit each goes round on its own orbit, counterclockwise when seen from above the north. A lit planet is followed on its way, and those that could come in front of it step aside until another part is lit: to compare planets side by side, light none, or light the orbits. The four near the Sun are small and rocky; Jupiter and Saturn are giants of gas; Uranus and Neptune are giants with much icy material. By size, largest first: Jupiter, Saturn, Uranus, Neptune, Earth, Venus, Mars, Mercury. One time round the Sun takes: Mercury 88 days, Venus 225 days, Earth 365 days, Mars 687 days, Jupiter 12 years, Saturn 29, Uranus 84, Neptune 165. The nearer to the Sun, the quicker. Venus is the hottest planet, because its thick air holds the heat; the picture shows its clouds, not its ground. Jupiter could hold 11 Earths side by side, and the Sun 109. Mars looks red from rust in its dust. Saturn\'s rings are mostly pieces of ice; the other three giants have thin rings, not shown. Uranus lies almost on its side. The Earth\'s axis leans 23.4 degrees and keeps pointing the same way all year, which is why there are seasons. The Moon always turns the same side to the Earth and goes round it in about 27 days. NOT true to life here, so say it when sizes, distances or speeds are talked about: the Sun is far too small, the planets far too large and close together, the outer planets go round far too quickly compared with the inner ones, the Moon goes round only 4 times a year, and the spinning is slowed down. The orbits are drawn as circles; real ones are slightly oval, and the lines cannot be seen in space. The light here does NOT come from the Sun, so never use this model to explain day and night, eclipses or the phases of the Moon. Not shown: the asteroid belt, other moons, comets, and Pluto, which has been called a dwarf planet since 2006.',
  tries: ['Sab grah ghumao', 'Sabse bada grah kaunsa hai?', 'Shani ke chhalle paas se dikhao', 'Budh itna tez kyun ghoomta hai?'],
};
