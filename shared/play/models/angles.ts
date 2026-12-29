import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id], parts: parts.split(' ') });
const ARMS = ['thirty', 'fortyfive', 'ninety', 'obtuse', 'straight', 'full'], KINDS = [
  kind('ninety', '90 degrees, a right angle, on a round protractor', 'arms angle protractor'),
  kind('thirty', '30 degrees, a sharp angle', 'arms angle protractor'),
  kind('fortyfive', '45 degrees, half a right angle', 'arms angle protractor'),
  kind('obtuse', '120 degrees, a wide angle', 'arms angle protractor'),
  kind('straight', '180 degrees, a straight line, half a turn', 'arms angle protractor'),
  kind('full', '360 degrees, a full turn', 'arms angle protractor'),
  kind('triangle', 'a triangle with corners of 50, 60 and 70 degrees and a straight line', 'corners body straightline'),
  kind('clock', 'a clock face: 30 degrees from hour to hour, 360 in all', 'angle hands face'),
  kind('door', 'a door that stands open at 90 degrees to its wall', 'angle door wall'),
  kind('book', 'a book with a steel square at its corner, 90 degrees', 'angle book square'),
];
const CLIPS: Clip[] = [{ id: 'turn', file: 'Turn', en: 'what turns, in every kind. protractor kinds: the red arm closes to 0 and opens again up to that angle. triangle: the three corners come off and lie side by side on the straight line: 180. clock: the hour hand sweeps twelve times 30 degrees: 360. door: it shuts and opens to 90. book: the square goes to all four corners and fits each time' }];

export const ANGLES: Body = {
  id: 'angles', near: 1, glow: { arms: 0.15, angle: 0.3, protractor: 0.1, corners: 0.2, body: 0.35, straightline: 0.1, hands: 0.15, face: 0.12, door: 0.3, wall: 0.15, book: 0.1, square: 0.25 }, inside: [], view: [0.14, 0.12, 1],
  words: ['angle', 'angles', 'right angle', '90 degree', '180 degree', '360 degree', '45 degree', '90 degrees', '180 degrees', '360 degrees', 'protractor', 'acute angle', 'obtuse angle', 'angle sum', 'angles triangle', 'degrees clock', 'degree clock', 'degrees circle', 'samkon', 'kon angles', 'trikon kon', 'chaanda', 'chanda kon', 'कोण', 'कोणों', 'समकोण', 'कोन', 'काटकोन', 'কোণ', 'সমকোণ', 'கோணம்', 'கோணங்கள்', 'కోణం', 'కోణాలు', 'ખૂણો', 'ખૂણા', 'કાટખૂણો', 'ಕೋನ', 'ಕೋನಗಳು', 'കോൺ', 'കോണുകൾ', 'ਕੋਣ', 'କୋଣ', 'ସମକୋଣ'],
  stems: ['90 डिग्री', '90 अंश', '90 ডিগ্রি', '90 டிகிரி', 'கோணத்த', '90 డిగ్రీ', '90 ડિગ્રી', '90 ಡಿಗ್ರಿ', '90 ഡിഗ്രി', '90 ਡਿਗਰੀ', '90 ଡିଗ୍ରୀ'],
  not: ['celsius', 'fahrenheit', 'temperature', 'camera', 'refraction', 'latitude', 'longitude', 'college', 'university', 'tilt', 'earth', 'bond', 'light', 'season', 'seasons', 'mirror', 'pythagoras', 'cube', 'cuboid', 'pyramid', 'घन', 'घनाभ', 'ঘনক', 'ঘনকের', 'સમઘન', 'સમઘનને', 'સમઘનના', 'ସମଘନ', 'ସମଘନର', 'ਘਣ', 'କାମେରା'],
  name: 'Kon (angles)', ask: '90 degree ka kon kahan-kahan dikhta hai?', file: '/models/angles.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS,
  parts: [
    { id: 'arms', name: 'Kon ki bhujayein', en: 'the two arms', nodes: ARMS.map((k) => `${k}_arms`) },
    { id: 'angle', name: 'Kon', en: 'the angle', nodes: [...ARMS, 'clock', 'door', 'book'].map((k) => `${k}_angle`) },
    { id: 'protractor', name: 'Chaanda (protractor)', en: 'protractor', nodes: ARMS.map((k) => `${k}_ring`) },
    { id: 'corners', name: 'Trikon ke teen kon', en: 'the three corners of the triangle', nodes: ['tri_corners'] },
    { id: 'body', name: 'Trikon', en: 'the triangle', nodes: ['tri_body'] },
    { id: 'straightline', name: 'Seedhi rekha', en: 'straight line', nodes: ['tri_line'] },
    { id: 'hands', name: 'Ghadi ki suiyan', en: 'hands of the clock', nodes: ['clock_hands'] },
    { id: 'face', name: 'Ghadi', en: 'clock face', nodes: ['clock_face'] },
    { id: 'door', name: 'Darwaza', en: 'door', nodes: ['door_door'] },
    { id: 'wall', name: 'Deewar', en: 'wall and floor', nodes: ['door_wall'] },
    { id: 'book', name: 'Kitaab', en: 'book', nodes: ['book_book'] },
    { id: 'square', name: 'Guniya (set square)', en: 'steel square, a tool for right angles', nodes: ['book_tool'] },
  ],
  names: {
    hi: ['कोण की भुजाएँ', 'कोण', 'चाँदा', 'त्रिभुज के तीन कोने', 'त्रिभुज', 'सीधी रेखा', 'घड़ी की सुइयाँ', 'घड़ी', 'दरवाज़ा', 'दीवार', 'किताब', 'गुनिया'],
    bn: ['কোণের বাহু', 'কোণ', 'চাঁদা', 'ত্রিভুজের তিন কোনা', 'ত্রিভুজ', 'সরলরেখা', 'ঘড়ির কাঁটা', 'ঘড়ি', 'দরজা', 'দেয়াল', 'বই', 'মাটাম'],
    ta: ['கோணத்தின் கைகள்', 'கோணம்', 'கோணமானி', 'முக்கோணத்தின் மூன்று மூலைகள்', 'முக்கோணம்', 'நேர்கோடு', 'கடிகார முட்கள்', 'கடிகாரம்', 'கதவு', 'சுவர்', 'புத்தகம்', 'மூலைமட்டம்'],
    te: ['కోణం భుజాలు', 'కోణం', 'కోణమానిని', 'త్రిభుజం మూడు మూలలు', 'త్రిభుజం', 'సరళ రేఖ', 'గడియారం ముళ్ళు', 'గడియారం', 'తలుపు', 'గోడ', 'పుస్తకం', 'మూలమట్టం'],
    mr: ['कोनाच्या भुजा', 'कोन', 'कोनमापक', 'त्रिकोणाचे तीन कोपरे', 'त्रिकोण', 'सरळ रेषा', 'घड्याळाचे काटे', 'घड्याळ', 'दार', 'भिंत', 'पुस्तक', 'गुण्या'],
    gu: ['ખૂણાની ભુજાઓ', 'ખૂણો', 'કોણમાપક', 'ત્રિકોણના ત્રણ ખૂણા', 'ત્રિકોણ', 'સીધી રેખા', 'ઘડિયાળના કાંટા', 'ઘડિયાળ', 'બારણું', 'દીવાલ', 'ચોપડી', 'કાટખૂણિયું'],
    kn: ['ಕೋನದ ಬಾಹುಗಳು', 'ಕೋನ', 'ಕೋನಮಾಪಕ', 'ತ್ರಿಭುಜದ ಮೂರು ಮೂಲೆಗಳು', 'ತ್ರಿಭುಜ', 'ಸರಳ ರೇಖೆ', 'ಗಡಿಯಾರದ ಮುಳ್ಳುಗಳು', 'ಗಡಿಯಾರ', 'ಬಾಗಿಲು', 'ಗೋಡೆ', 'ಪುಸ್ತಕ', 'ಮೂಲೆಮಟ್ಟ'],
    ml: ['കോണിന്റെ ഭുജങ്ങൾ', 'കോൺ', 'കോൺമാപിനി', 'ത്രികോണത്തിന്റെ മൂന്ന് മൂലകൾ', 'ത്രികോണം', 'നേർരേഖ', 'ക്ലോക്കിന്റെ സൂചികൾ', 'ക്ലോക്ക്', 'വാതിൽ', 'ചുമർ', 'പുസ്തകം', 'മൂലമട്ടം'],
    pa: ['ਕੋਣ ਦੀਆਂ ਭੁਜਾਵਾਂ', 'ਕੋਣ', 'ਚਾਂਦਾ', 'ਤਿਕੋਣ ਦੇ ਤਿੰਨ ਕੋਨੇ', 'ਤਿਕੋਣ', 'ਸਿੱਧੀ ਰੇਖਾ', 'ਘੜੀ ਦੀਆਂ ਸੂਈਆਂ', 'ਘੜੀ', 'ਦਰਵਾਜ਼ਾ', 'ਕੰਧ', 'ਕਿਤਾਬ', 'ਗੁਣੀਆ'],
    od: ['କୋଣର ବାହୁ', 'କୋଣ', 'କୋଣମାପକ', 'ତ୍ରିଭୁଜର ତିନି କୋଣ', 'ତ୍ରିଭୁଜ', 'ସରଳ ରେଖା', 'ଘଣ୍ଟାର କଣ୍ଟା', 'ଘଣ୍ଟା', 'କବାଟ', 'କାନ୍ଥ', 'ବହି', 'ସମକୋଣ ମାପକ'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'An angle says how far one arm is turned away from the other, round the point where they meet. It is measured in degrees; a full turn is 360. How long the arms are does not matter. kind=thirty, fortyfive, ninety, obtuse, straight, full: a round protractor counts from 0 on the right, against the clock, with a long mark at every 30 and a short one at every 10. How to measure: put the middle of the protractor on the point where the arms meet, put 0 on one arm (the dark one), and read the number where the other arm (the red one) points. The orange area is the angle. Less than 90: sharp (acute). 90: right angle, marked with a small square. Between 90 and 180: wide (obtuse). 180: straight line, half a turn. 360: full turn, both arms lie on each other again. move=turn: the red arm closes to 0 and opens up to that angle. kind=triangle: corners of 50 (red), 60 (blue) and 70 (green) degrees. move=turn: they come off and lie side by side on the dark line with no gap: together 180, half a turn. This is so for every flat triangle, whatever its shape: tear one from paper and try. kind=clock: once round is 360 degrees; 12 hours, so 360 / 12 = 30 degrees from one number to the next, and 360 / 60 = 6 degrees for each minute. At rest it is 1 o’clock and the hands are 30 degrees apart; at 3 o’clock 90, at 6 o’clock 180. move=turn: the hour hand goes from 1 to 12, one piece of 30 degrees for each hour, twelve in all: 360. The minute hand is only drawn as it stands at each full hour; in a real clock it goes round once in every hour. kind=door: the door stands at 90 degrees to its wall. move=turn: it shuts (0) and opens to 90. Real doors can open wider. kind=book: the red tool is a square, as carpenters use it; it fits at the corner without a gap, so the corner is 90. move=turn: it goes to all four corners, 4 x 90 = 360. Other right angles: a sheet of paper, a phone, a window, the corner of a room, a wall and the floor. The model does NOT show parallel lines cut by a third line, angles beyond 180 except the full turn, radians, or triangles of other shapes: say so.',
  tries: ['90 degree kahan dikhta hai?', 'Trikon ke teeno kon jodo', 'Ghadi mein kitne degree hote hain?', 'Kon kaise naapte hain?'],
};
