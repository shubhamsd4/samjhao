import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const KINDS: Kind[] = [
  { id: 'circle', en: 'a circle with its centre, radius and diameter', nodes: ['disc'], parts: ['centre', 'radius', 'diameter', 'circumference', 'area'] },
  { id: 'wheel', en: 'a big and a small wheel on a track that is marked in their own diameters', nodes: ['wheels'], parts: ['wheel', 'radius', 'diameter', 'circumference'] },
  { id: 'sectors', en: 'a circle cut into 24 thin pieces, with an empty place below it', nodes: ['cutting'], parts: ['area', 'radius', 'rectangle', 'circumference'] },
];
const CLIPS: Clip[] = [{ id: 'show', file: 'Show', en: 'it shows what the chosen kind is about. circle: the radius goes round once and draws the edge, then two radii lie end to end and make the diameter. wheel: both wheels roll exactly once and lay their edge down as a line, 3.14 of their own diameters long. sectors: the pieces of the circle move into a row that is almost a rectangle, pi times r long and r high' }];

export const CIRCLE: Body = {
  id: 'circle', near: 1, inside: [], view: [0.12, 0.2, 1],
  words: ['circle', 'circles', 'circumference', 'diameter', 'pi', 'vritt', 'paridhi', 'vyas trijya', 'radius diameter', 'पाई', 'पाय संख्या', 'gol pi', 'wheel roll', 'pahiya ghumao'],
  stems: ['वृत्त', 'वर्तुळ', 'परिधि', 'परिघ', 'বৃত্ত', 'পরিধি', 'পাই গোল', 'வட்டத்த', 'வட்டம', 'வட்டமு', 'சுற்றளவ', 'வட்டமான பை', 'వృత్త', 'పై విలువ', 'వర్తుళ', 'પરિઘ', 'વર્તુળ', 'પાઇ ગોળ', 'ವೃತ್ತ', 'ಪರಿಧಿ', 'ಪೈ ದುಂಡ', 'വൃത്ത', 'വട്ടത്തി പൈ', 'പൈ വട്ട', 'ਪਾਈ ਗੋਲ', 'ਪਾਈ ਚੱਕਰ', 'ਘੇਰਾ ਵਿਆਸ', 'ବୃତ୍ତ', 'ପରିଧି', 'ପାଇ ଗୋଲ'],
  not: ['life', 'jeevan', 'food', 'friend', 'dost', 'traffic', 'raspberry', 'cricket', 'crop', 'கடிகார'],
  name: 'Vritt aur pi', ask: 'Pi har gol cheez mein kyun aata hai?', file: '/models/circle.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS, clips: CLIPS,
  parts: [
    { id: 'centre', name: 'Kendra', en: 'centre', nodes: ['centre_c'] },
    { id: 'radius', name: 'Trijya (r)', en: 'radius (r)', nodes: ['radius_c', 'radius_w', 'radius_s'] },
    { id: 'diameter', name: 'Vyas (d)', en: 'diameter (d)', nodes: ['diameter_c', 'diameter_w'] },
    { id: 'circumference', name: 'Paridhi (gol kinara)', en: 'circumference (the edge)', nodes: ['rim_c', 'rim_w', ...Array.from({ length: 24 }, (_, i) => `arc${i}`)] },
    { id: 'area', name: 'Kshetrafal (andar ki jagah)', en: 'area (the space inside)', nodes: ['area_c', 'sectors'] },
    { id: 'wheel', name: 'Pahiye', en: 'wheels', nodes: ['wheel_all'] },
    { id: 'rectangle', name: 'Aayat (rectangle)', en: 'place for the rectangle', nodes: ['tray'] },
  ],
  names: {
    hi: ['केंद्र', 'त्रिज्या', 'व्यास', 'परिधि', 'क्षेत्रफल', 'पहिये', 'आयत'],
    bn: ['কেন্দ্র', 'ব্যাসার্ধ', 'ব্যাস', 'পরিধি', 'ক্ষেত্রফল', 'চাকা', 'আয়তক্ষেত্র'],
    ta: ['மையம்', 'ஆரம்', 'விட்டம்', 'சுற்றளவு', 'பரப்பளவு', 'சக்கரங்கள்', 'செவ்வகம்'],
    te: ['కేంద్రం', 'వ్యాసార్థం', 'వ్యాసం', 'చుట్టుకొలత', 'వైశాల్యం', 'చక్రాలు', 'దీర్ఘచతురస్రం'],
    mr: ['केंद्र', 'त्रिज्या', 'व्यास', 'परिघ', 'क्षेत्रफळ', 'चाके', 'आयत'],
    gu: ['કેન્દ્ર', 'ત્રિજ્યા', 'વ્યાસ', 'પરિઘ', 'ક્ષેત્રફળ', 'પૈડાં', 'લંબચોરસ'],
    kn: ['ಕೇಂದ್ರ', 'ತ್ರಿಜ್ಯ', 'ವ್ಯಾಸ', 'ಪರಿಧಿ', 'ವಿಸ್ತೀರ್ಣ', 'ಚಕ್ರಗಳು', 'ಆಯತ'],
    ml: ['കേന്ദ്രം', 'ആരം', 'വ്യാസം', 'ചുറ്റളവ്', 'പരപ്പളവ്', 'ചക്രങ്ങൾ', 'ദീർഘചതുരം'],
    pa: ['ਕੇਂਦਰ', 'ਅਰਧ ਵਿਆਸ', 'ਵਿਆਸ', 'ਘੇਰਾ', 'ਖੇਤਰਫਲ', 'ਪਹੀਏ', 'ਆਇਤ'],
    od: ['କେନ୍ଦ୍ର', 'ବ୍ୟାସାର୍ଦ୍ଧ', 'ବ୍ୟାସ', 'ପରିଧି', 'କ୍ଷେତ୍ରଫଳ', 'ଚକ', 'ଆୟତକ୍ଷେତ୍ର'],
  },
  knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'A circle, seen three ways. In every kind the edge (circumference) is green, the radius pink and the diameter purple. The movement show works in every kind and shows that kind: set kind and move=show together, because another kind starts standing still. kind=circle: every point of the edge is equally far from the centre, and this distance is the radius r. With move=show the radius goes round once, like a pair of compasses, and draws the edge; then a second radius swings over, and the two end to end are the diameter d. So the radius goes from the centre to the edge, the diameter from edge to edge through the centre: d = 2 × r. kind=wheel: with move=show both wheels turn exactly once without slipping. The green edge comes off and stays on the ground as a straight line. The purple blocks below are diameters of that wheel: 1, 2, 3 whole ones and a small yellow rest of about 0.14. The big wheel has twice the diameter of the small one and its line is twice as long, but for both the line is 3.14 of their own diameters. That is why pi turns up in every round thing: all circles have the same shape, only bigger or smaller, so the edge divided by the diameter is always the same number, pi. Circumference = π × d = 2 × π × r. Pi = 3.14159... goes on for ever without a pattern that repeats; 3.14 and 22/7 are both only close to it. Then the wheels roll back only so that the movement can start again. kind=sectors: how the area is found. The circle is cut into 24 equal pieces, the upper half dark blue and the lower half light blue; with move=show they lie down in a row, one point up, one point down. Nothing is added or lost, so the area stays the same. Half of the green edge is above and half below, so the row is half the circumference long, π × r, and it is one radius high: area = π × r × r = πr². The ends are a little slanted and the long sides a little wavy; with more and thinner pieces the row comes closer and closer to a true rectangle. The place below is empty at rest. For a cycle wheel 70 cm across, one turn takes it 220 cm forward. The model has no chord, arc, tangent or angle, no other sizes, and does not show the digits of pi beyond 3.14.',
  tries: ['Pahiya ek baar ghumao', 'Radius aur diameter mein kya fark hai?', 'Circle ko kaatkar rectangle banao', 'Chhote pahiye ka pi alag hota hai kya?'],
};
