import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const KINDS: Kind[] = [
  { id: 'squares', en: 'the 3, 4, 5 triangle with a square on each side', nodes: ['squares'], parts: ['base', 'height', 'hypotenuse', 'angle', 'three', 'four', 'five', 'triangle'] },
  { id: 'ladder', en: 'the same triangle as a ladder against a house', nodes: ['ladderscene'], parts: ['base', 'height', 'hypotenuse', 'angle', 'ladder', 'wall'] },
  { id: 'proof', en: 'the proof: four such triangles in a square frame', nodes: ['proof'], parts: ['triangle', 'five'] },
];
const CLIPS: Clip[] = [{ id: 'show', file: 'Show', en: 'it shows what the chosen kind is about. squares: the 16 and the 9 tiles fly over and fill the big square of 25 exactly. ladder: 3 rods are laid on the ground, 4 up the wall, then the ? becomes 5 and 5 rods fit along the ladder. proof: the triangles slide, and the free place of 25 becomes one of 9 and one of 16' }];

export const PYTHAGORAS: Body = {
  id: 'pythagoras', near: 1, inside: [], view: [0.22, 0.2, 1],
  words: ['pythagoras', 'pythagorean', 'hypotenuse', 'paithagoras', 'samkon tribhuj', 'right triangle', 'right angled triangle', 'ladder length', 'ladder wall', 'seedhi lambai', 'seedhi deewar'],
  stems: ['pythagor', 'पाइथागोर', 'पायथागोर', 'पैथागोर', 'पाईथागोर', 'পিথাগোর', 'পীথাগোর', 'பிதாகர', 'பித்தாகர', 'பைதாகர', 'పైథాగర', 'పైథాగోర', 'પાયથાગોર', 'પાઇથાગોર', 'ಪೈಥಾಗೊರ', 'ಪೈಥಾಗೋರ', 'പൈഥഗോറ', 'പൈതഗോറ', 'പൈഥാഗോറ', 'ਪਾਈਥਾਗੋਰ', 'ਪਾਇਥਾਗੋਰ', 'ପିଥାଗୋର', 'ପାଇଥାଗୋର', 'समकोण त्रिभुज', 'काटकोन त्रिकोण', 'সমকোণী ত্রিভুজ', 'செங்கோண முக்கோண', 'లంబకోణ త్రిభుజ', 'કાટકોણ ત્રિકોણ', 'ಲಂಬಕೋನ ತ್ರಿಭುಜ', 'മട്ടത്രികോണ', 'ਸਮਕੋਣ ਤਿਕੋਣ', 'ସମକୋଣୀ ତ୍ରିଭୁଜ',
    'सीढ़ी लंबाई', 'सीढ़ी लम्बाई', 'शिडी लांबी', 'মই দৈর্ঘ্য', 'ஏணி நீள', 'నిచ్చెన పొడవు', 'સીડી લંબાઈ', 'ಏಣಿ ಉದ್ದ', 'ഏണി നീള', 'ਪੌੜੀ ਲੰਬਾਈ', 'ନିଶୁଣି ଲମ୍ବ'],
  name: 'Pythagoras ka niyam', ask: 'Seedhi ki lambai bina naape kaise pata chalegi?', file: '/models/pythagoras.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS, clips: CLIPS,
  parts: [
    { id: 'base', name: 'Aadhaar (3)', en: 'base (3)', nodes: ['side3_a', 'side3_b'] },
    { id: 'height', name: 'Lamb (4)', en: 'height (4)', nodes: ['side4_a', 'side4_b'] },
    { id: 'hypotenuse', name: 'Karn (5)', en: 'hypotenuse (5)', nodes: ['side5_a', 'side5_b'] },
    { id: 'angle', name: 'Samkon', en: 'right angle', nodes: ['angle_a', 'angle_b'] },
    { id: 'three', name: '3 ka varg (9)', en: 'square on 3 (9)', nodes: ['tray3', 'tiles3'] },
    { id: 'four', name: '4 ka varg (16)', en: 'square on 4 (16)', nodes: ['tray4', 'tiles4'] },
    { id: 'five', name: '5 ka varg (25)', en: 'square on 5 (25)', nodes: ['tray5', 'hole'] },
    { id: 'triangle', name: 'Samkon tribhuj', en: 'right-angled triangle', nodes: ['triangle_a', 'triangles'] },
    { id: 'ladder', name: 'Seedhi', en: 'ladder', nodes: ['ladder'] },
    { id: 'wall', name: 'Deewar', en: 'wall of the house', nodes: ['house'] },
  ],
  names: {
    hi: ['आधार (3)', 'लंब (4)', 'कर्ण (5)', 'समकोण', '3 का वर्ग (9)', '4 का वर्ग (16)', '5 का वर्ग (25)', 'समकोण त्रिभुज', 'सीढ़ी', 'दीवार'],
    bn: ['ভূমি (3)', 'লম্ব (4)', 'অতিভুজ (5)', 'সমকোণ', '3-এর বর্গ (9)', '4-এর বর্গ (16)', '5-এর বর্গ (25)', 'সমকোণী ত্রিভুজ', 'মই', 'দেয়াল'],
    ta: ['அடிப்பக்கம் (3)', 'உயரம் (4)', 'கர்ணம் (5)', 'செங்கோணம்', '3-இன் வர்க்கம் (9)', '4-இன் வர்க்கம் (16)', '5-இன் வர்க்கம் (25)', 'செங்கோண முக்கோணம்', 'ஏணி', 'சுவர்'],
    te: ['భూమి (3)', 'ఎత్తు (4)', 'కర్ణం (5)', 'లంబకోణం', '3 వర్గం (9)', '4 వర్గం (16)', '5 వర్గం (25)', 'లంబకోణ త్రిభుజం', 'నిచ్చెన', 'గోడ'],
    mr: ['पाया (3)', 'लंब (4)', 'कर्ण (5)', 'काटकोन', '3 चा वर्ग (9)', '4 चा वर्ग (16)', '5 चा वर्ग (25)', 'काटकोन त्रिकोण', 'शिडी', 'भिंत'],
    gu: ['પાયો (3)', 'વેધ (4)', 'કર્ણ (5)', 'કાટખૂણો', '3 નો વર્ગ (9)', '4 નો વર્ગ (16)', '5 નો વર્ગ (25)', 'કાટકોણ ત્રિકોણ', 'સીડી', 'દીવાલ'],
    kn: ['ಪಾದ (3)', 'ಲಂಬ (4)', 'ವಿಕರ್ಣ (5)', 'ಲಂಬಕೋನ', '3 ರ ವರ್ಗ (9)', '4 ರ ವರ್ಗ (16)', '5 ರ ವರ್ಗ (25)', 'ಲಂಬಕೋನ ತ್ರಿಭುಜ', 'ಏಣಿ', 'ಗೋಡೆ'],
    ml: ['പാദം (3)', 'ലംബം (4)', 'കർണം (5)', 'മട്ടകോൺ', '3-ന്റെ വർഗം (9)', '4-ന്റെ വർഗം (16)', '5-ന്റെ വർഗം (25)', 'മട്ടത്രികോണം', 'ഏണി', 'ചുമർ'],
    pa: ['ਆਧਾਰ (3)', 'ਲੰਬ (4)', 'ਕਰਣ (5)', 'ਸਮਕੋਣ', '3 ਦਾ ਵਰਗ (9)', '4 ਦਾ ਵਰਗ (16)', '5 ਦਾ ਵਰਗ (25)', 'ਸਮਕੋਣ ਤਿਕੋਣ', 'ਪੌੜੀ', 'ਕੰਧ'],
    od: ['ଭୂମି (3)', 'ଲମ୍ବ (4)', 'କର୍ଣ୍ଣ (5)', 'ସମକୋଣ', '3 ର ବର୍ଗ (9)', '4 ର ବର୍ଗ (16)', '5 ର ବର୍ଗ (25)', 'ସମକୋଣୀ ତ୍ରିଭୁଜ', 'ନିଶୁଣି', 'କାନ୍ଥ'],
  },
  knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'The rule of Pythagoras, seen three ways with one and the same triangle: sides 3, 4 and 5, with a right angle between 3 and 4. In every kind 3 is pink, 4 is green and 5, the longest side, opposite the right angle, is purple. The movement show works in every kind and shows that kind: set kind and move=show together, because another kind starts standing still. kind=squares: on each side stands a square of tiles, 3 × 3 = 9 pink, 4 × 4 = 16 green, and an empty place for 5 × 5 = 25 on the longest side. With move=show the 16 tiles fill a square in its corner and the 9 lie round them, and not one is missing or left over: 9 + 16 = 25, so 3² + 4² = 5². kind=ladder: the foot of the ladder is 3 metres from the wall and it touches the wall at a height of 4 metres. Those two can be measured from the ground and the wall; the ladder need not be. 3 × 3 = 9, 4 × 4 = 16, together 25, and 5 × 5 = 25, so the ladder is 5 metres long. move=show lays the rods and turns the ? into 5; at rest the ladder has no rods and only the ?, so speak of the ladder itself there. kind=proof: why it works. Four equal triangles lie in a frame of 7 by 7 (3 + 4). At first they leave one tilted square free, on their longest sides: 25. With move=show they only slide, none is turned, made bigger or taken out, and now two squares are free: 9 and 16. The frame and the triangles are the same as before, so the free place must be the same: 25 = 9 + 16. This works for every right-angled triangle, not only this one: a² + b² = c². For another ladder: square both lengths, add, and find the number that gives this sum when multiplied by itself. If the angle is not a right angle, the rule is not true. Useful for: builders, who check a corner with a rope or tape of 3, 4 and 5; the size of a phone or TV screen from corner to corner; the short way across a field; distances on a map. In India the Baudhayana Sulba Sutra gave this rule long before Pythagoras. The model shows only the triangle 3, 4, 5: no other sizes, no letters a, b, c, and no roots. The kite on the roof is only a reason to climb.',
  tries: ['9 aur 16 tiles se 25 bharo', 'Seedhi wala triangle dikhao', 'Yeh niyam kyun sach hai?', 'Karn kaun si side hai?'],
};
