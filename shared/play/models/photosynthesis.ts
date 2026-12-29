import { MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'water', file: 'Water', en: 'water climbs from the roots through the stem into the leaves, and in the large piece out of the vein to the green cells', turn: 10, tilt: 10 },
  { id: 'gases', file: 'Gases', en: 'by day: light falls on the leaves, carbon dioxide goes in through the stomata, oxygen comes out through them', turn: 10, tilt: 6 },
  { id: 'food', file: 'Food', en: 'by day: light falls on the leaves, and the sugar that they make goes through the veins down to the roots', turn: 10, tilt: 10 },
  { id: 'day', file: 'Day', en: 'photosynthesis, everything together: light, water, carbon dioxide in, oxygen out, sugar moving away', turn: 10, tilt: 10 },
  { id: 'night', file: 'Night', en: 'night: the Moon is out, no sugar is made. The plant only breathes: a little oxygen goes in and a little carbon dioxide comes out', turn: 10, tilt: 6 },
];
const PIECE = { turn: 12, tilt: 8 };

export const PHOTOSYNTHESIS: Body = {
  id: 'photosynthesis', near: 0.5, view: [0.18, 0.17, 1], inside: [], glow: { cells: 0.6, water: 0.25, carbon: 0.12, oxygen: 0.2, sugar: 0.5, sun: 0.4 },
  best: { water: { move: 1, turn: 10, tilt: 10 }, carbon: { move: 2, ...PIECE, tilt: 2 }, oxygen: { move: 2, ...PIECE, tilt: 2 }, sugar: { move: 3, turn: 10, tilt: 10 }, skin: { ...PIECE, tilt: 18 }, cells: { ...PIECE, zoom: 150 }, chloroplast: { ...PIECE, zoom: 190 }, vein: PIECE, stomata: { turn: 14, tilt: -24, zoom: 130 }, soil: { turn: 10, tilt: 12 }, roots: { turn: 0, tilt: 4 } },
  words: ['photosynthesis', 'photosynthesize', 'leaf food', 'leaves food', 'plants food', 'plant food', 'leaf sunlight', 'leaves sunlight', 'plants sunlight', 'stomata', 'stoma', 'chlorophyll', 'patta khaana', 'patta khana', 'patta dhoop', 'patte khaana', 'patte khana', 'patti khaana', 'patti khana', 'pattiyan khana', 'pattiyan khaana', 'paudhe khana', 'paudhe khaana', 'paudha khana', 'paudha khaana', 'paudhe bhojan', 'paudha bhojan', 'prakash sanshleshan', 'prakash sansleshan', 'prakashsanshleshan', 'पान अन्न', 'पाने अन्न', 'पानं अन्न', 'பச்சையம்', 'ఆకు ఆహారం', 'ఆకులు ఆహారం'],
  stems: ['प्रकाश संश्ल', 'प्रकाशसंश्ल', 'पत्ती धूप', 'पत्ती खाना', 'पत्ती भोजन', 'पत्तियाँ खाना', 'पत्ते खाना', 'पत्ता खाना', 'पौधे खाना', 'पौधे भोजन', 'पर्णहरित', 'क्लोरोफिल', 'सालोकसंश्ले', 'সালোকসংশ্লেষ', 'পাতা খাবার', 'পাতা খাদ্য', 'গাছ খাবার', 'গাছ খাদ্য', 'ক্লোরোফিল', 'পত্ররন্ধ্র', 'ஒளிச்சேர்க்கை', 'இலை உணவு', 'இலைகள் உணவு', 'தாவர உணவு', 'இலைத்துளை', 'కిరణజన్య', 'ఆకు ఆహార', 'మొక్క ఆహార', 'పత్రహరిత', 'పత్రరంధ్ర', 'वनस्पती अन्न', 'हरितद्रव्य', 'પ્રકાશસંશ્લેષણ', 'પ્રકાશ સંશ્લેષણ', 'પાંદડ ખોરાક', 'પાન ખોરાક', 'છોડ ખોરાક', 'વનસ્પતિ ખોરાક', 'ક્લોરોફિલ', 'ದ್ಯುತಿಸಂಶ್ಲೇಷ', 'ಎಲೆ ಆಹಾರ', 'ಗಿಡ ಆಹಾರ', 'ಸಸ್ಯ ಆಹಾರ', 'പ്രകാശസംശ്ലേഷ', 'ഇല ആഹാര', 'ഇലകൾ ആഹാര', 'ചെടി ആഹാര', 'ഹരിതകം', 'ਪ੍ਰਕਾਸ਼ ਸੰਸ਼ਲੇਸ਼', 'ਪੱਤਾ ਭੋਜਨ', 'ਪੱਤੇ ਭੋਜਨ', 'ਪੌਦੇ ਭੋਜਨ', 'ਪੱਤਾ ਖਾਣਾ', 'ਕਲੋਰੋਫਿਲ', 'ଆଲୋକଶ୍ଳେଷଣ', 'ପତ୍ର ଖାଦ୍ୟ', 'ଗଛ ଖାଦ୍ୟ'],
  not: ['cell', 'koshika', 'कोशिका', 'पेशी', 'কোষ', 'செல்', 'కణ', 'કોષ', 'વનસ્પતિકોષ', 'ಕೋಶ', 'ಜೀವಕೋಶ', 'കോശ', 'സസ്യകോശ', 'ਸੈੱਲ', 'କୋଷ', 'chloroplast', 'poison', 'seed'],
  name: 'Patta khaana kaise banata hai', ask: 'Patta dhoop se khaana kaise banata hai?', file: '/models/photosynthesis.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'sun', name: 'Suraj', en: 'Sun', nodes: ['sun'] },
    { id: 'leaves', name: 'Patte', en: 'leaves', nodes: ['leaves'] },
    { id: 'stem', name: 'Tana', en: 'stem', nodes: ['stem'] },
    { id: 'roots', name: 'Jadein', en: 'roots', nodes: ['roots'] },
    { id: 'soil', name: 'Mitti', en: 'soil', nodes: ['soil'] },
    { id: 'skin', name: 'Patte ki khaal', en: 'skin of the leaf', nodes: ['skin'] },
    { id: 'cells', name: 'Hari koshikayen', en: 'green cells', nodes: ['cells'] },
    { id: 'chloroplast', name: 'Hare daane (chloroplast)', en: 'green grains (chloroplasts)', nodes: ['chloroplast'] },
    { id: 'vein', name: 'Patte ki nas', en: 'vein', nodes: ['vein'] },
    { id: 'stomata', name: 'Chhote chhed (stomata)', en: 'stomata, tiny openings', nodes: ['stomata'] },
    { id: 'water', name: 'Paani', en: 'water', nodes: ['water'] },
    { id: 'carbon', name: 'Carbon dioxide', en: 'carbon dioxide', nodes: ['carbon'] },
    { id: 'oxygen', name: 'Oxygen', en: 'oxygen', nodes: ['oxygen'] },
    { id: 'sugar', name: 'Khaana (shakkar)', en: 'food (sugar)', nodes: ['sugar'] },
  ],
  names: {
    hi: ['सूर्य', 'पत्तियाँ', 'तना', 'जड़ें', 'मिट्टी', 'पत्ती की त्वचा', 'हरी कोशिकाएँ', 'हरितलवक', 'पत्ती की शिरा', 'रंध्र', 'पानी', 'कार्बन डाइऑक्साइड', 'ऑक्सीजन', 'भोजन (शर्करा)'],
    bn: ['সূর্য', 'পাতা', 'কাণ্ড', 'শিকড়', 'মাটি', 'পাতার ত্বক', 'সবুজ কোষ', 'ক্লোরোপ্লাস্ট', 'পাতার শিরা', 'পত্ররন্ধ্র', 'জল', 'কার্বন ডাইঅক্সাইড', 'অক্সিজেন', 'খাদ্য (শর্করা)'],
    ta: ['சூரியன்', 'இலைகள்', 'தண்டு', 'வேர்கள்', 'மண்', 'இலையின் தோல்', 'பச்சை செல்கள்', 'பசுங்கணிகம்', 'இலை நரம்பு', 'இலைத்துளைகள்', 'தண்ணீர்', 'கார்பன் டை ஆக்சைடு', 'ஆக்சிஜன்', 'உணவு (சர்க்கரை)'],
    te: ['సూర్యుడు', 'ఆకులు', 'కాండం', 'వేర్లు', 'మట్టి', 'ఆకు చర్మం', 'ఆకుపచ్చ కణాలు', 'హరితరేణువులు', 'ఆకు ఈనె', 'పత్రరంధ్రాలు', 'నీరు', 'కార్బన్ డయాక్సైడ్', 'ఆక్సిజన్', 'ఆహారం (చక్కెర)'],
    mr: ['सूर्य', 'पाने', 'खोड', 'मुळे', 'माती', 'पानाची त्वचा', 'हिरव्या पेशी', 'हरितलवक', 'पानाची शीर', 'पर्णरंध्रे', 'पाणी', 'कार्बन डायऑक्साइड', 'ऑक्सिजन', 'अन्न (साखर)'],
    gu: ['સૂર્ય', 'પાંદડાં', 'થડ', 'મૂળ', 'માટી', 'પાંદડાની ત્વચા', 'લીલા કોષો', 'હરિતકણ', 'પાંદડાની નસ', 'પર્ણરંધ્રો', 'પાણી', 'કાર્બન ડાયોક્સાઇડ', 'ઓક્સિજન', 'ખોરાક (શર્કરા)'],
    kn: ['ಸೂರ್ಯ', 'ಎಲೆಗಳು', 'ಕಾಂಡ', 'ಬೇರುಗಳು', 'ಮಣ್ಣು', 'ಎಲೆಯ ಚರ್ಮ', 'ಹಸಿರು ಜೀವಕೋಶಗಳು', 'ಹರಿತ್ತಿನ ಕಣಗಳು', 'ಎಲೆಯ ನಾಳ', 'ಪತ್ರರಂಧ್ರಗಳು', 'ನೀರು', 'ಕಾರ್ಬನ್ ಡೈಆಕ್ಸೈಡ್', 'ಆಮ್ಲಜನಕ', 'ಆಹಾರ (ಸಕ್ಕರೆ)'],
    ml: ['സൂര്യൻ', 'ഇലകൾ', 'തണ്ട്', 'വേരുകൾ', 'മണ്ണ്', 'ഇലയുടെ തൊലി', 'പച്ച കോശങ്ങൾ', 'ഹരിതകണങ്ങൾ', 'ഇലയുടെ ഞരമ്പ്', 'ആസ്യരന്ധ്രങ്ങൾ', 'വെള്ളം', 'കാർബൺ ഡൈ ഓക്സൈഡ്', 'ഓക്സിജൻ', 'ആഹാരം (പഞ്ചസാര)'],
    pa: ['ਸੂਰਜ', 'ਪੱਤੇ', 'ਤਣਾ', 'ਜੜ੍ਹਾਂ', 'ਮਿੱਟੀ', 'ਪੱਤੇ ਦੀ ਚਮੜੀ', 'ਹਰੇ ਸੈੱਲ', 'ਹਰੇ ਦਾਣੇ', 'ਪੱਤੇ ਦੀ ਨਾੜੀ', 'ਪੱਤੇ ਦੇ ਛੇਕ', 'ਪਾਣੀ', 'ਕਾਰਬਨ ਡਾਈਆਕਸਾਈਡ', 'ਆਕਸੀਜਨ', 'ਭੋਜਨ (ਸ਼ੱਕਰ)'],
    od: ['ସୂର୍ଯ୍ୟ', 'ପତ୍ର', 'କାଣ୍ଡ', 'ଚେର', 'ମାଟି', 'ପତ୍ରର ଚର୍ମ', 'ସବୁଜ କୋଷ', 'ହରିତଲବକ', 'ପତ୍ରର ଶିରା', 'ପତ୍ରରନ୍ଧ୍ର', 'ପାଣି', 'କାର୍ବନ ଡାଇଅକ୍ସାଇଡ', 'ଅମ୍ଳଜାନ', 'ଖାଦ୍ୟ (ଶର୍କରା)'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, ...TURNS, ZOOM],
  facts: 'On the left a small plant in soil that is cut away in front, so that its roots show. On the right a tiny piece from one of its leaves (the ring shows where), drawn thousands of times larger and cut, so that its cells show. From top to bottom: the upper skin, clear, so light goes through; tall green cells close together, which do most of the work; loose round green cells with air between them; the lower skin with stomata, tiny openings, each between two bean-shaped cells that open and shut it. The dark green grains in the cells are chloroplasts: the green stuff in them, chlorophyll, catches the light. The round bundle is a vein: blue pipes (xylem) bring water, orange pipes (phloem) take sugar away. Photosynthesis: with the energy of light the leaf makes sugar out of water and carbon dioxide, and oxygen is left over. 6 CO2 + 6 H2O gives C6H12O6 + 6 O2. move=water: water goes from the soil into the fine root hairs, up the stem and out of the veins to the cells; it is pulled up mostly because water evaporates from the leaves. move=gases: carbon dioxide (one dark ball between two red ones) goes in through the stomata, oxygen (two red balls) comes out through the same stomata. move=food: sugar (orange) goes to every part that needs it, also to the roots; the plant keeps some as starch. The food of a plant is this sugar, NOT the soil; from the soil it takes water and a little minerals. move=day: all of it together. move=night: without light there is no photosynthesis, so no sugar and no oxygen are made. But the plant breathes (respiration): it uses oxygen and gives off carbon dioxide. It does this by day too, all the time; by day photosynthesis is much stronger, so on the whole oxygen comes out. In most plants the stomata are nearly shut at night. Water, carbon dioxide, oxygen and sugar can only be seen in their movements. NOT true to life: sizes, distances and colours; the gases and the water are far too small to see and have no colour; the gases go in and out at all the leaves, but are shown only in the large piece. The model does not show the steps inside a chloroplast, starch, or water evaporating from the leaf. For one plant cell there is the model plantcell.',
  tries: ['Paani patte tak kaise pahunchta hai?', 'Oxygen kahan se nikalti hai?', 'Raat ko kya hota hai?', 'Patte ke chhed dikhao'],
};
