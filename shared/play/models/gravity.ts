import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [`kind_${id}`], parts: parts.split(' ') });
const KINDS = [
  kind('centre', 'the Earth with children on every side, and balls that fall', 'earth child ball pull'),
  kind('balls', 'a heavy and a light ball that are let go together', 'heavy light pull marks'),
  kind('feather', 'an iron ball and a feather, in a tube with air (left) and in one without air (right)', 'heavy feather air empty'),
  kind('orbit', 'the Moon on its way round the Earth', 'earth moon pull ahead straight'),
  kind('weight', 'the same child and the same block on the Earth (left) and on the Moon (right)', 'earth moon child spring block pull'),
];
const CLIPS: Clip[] = [{ id: 'go', file: 'Go', en: 'the one movement of every kind. centre: the balls fall to the Earth and bounce. balls, feather: the things are let go together, and lifted up again. orbit: the Moon goes round. weight: both children jump equally hard at the same moment' }];

export const GRAVITY: Body = {
  id: 'gravity', near: 0.8, glow: { earth: 0.12, moon: 0.25, child: 0.3, ball: 0.6, block: 0.5, feather: 0.5 }, inside: [], view: [0.08, 0.16, 1],
  best: { straight: { zoom: 170 } },
  words: ['gravity', 'gravitation', 'gravitational', 'things fall', 'things fall down', 'thing fall first', 'heavy fall', 'fall moon', 'moon fall', 'weigh moon', 'weight moon', 'free fall', 'gurutvakarshan', 'gurutvakarsan', 'gurutva', 'cheezein girti', 'cheez girti', 'cheezen girti', 'cheeze girti', 'bhaari girti', 'bhari girti', 'chand girta', 'chaand girta', 'chand wazan', 'chaand wazan', 'chand vajan'],
  stems: ['गुरुत्व', 'चीज़ गिर', 'चीज़ें गिर', 'भारी गिर', 'चाँद गिर', 'चांद गिर', 'चाँद वज़न', 'चांद वज़न', 'चाँद वजन', 'মাধ্যাকর্ষণ', 'মহাকর্ষ', 'অভিকর্ষ', 'জিনিস নিচ পড়', 'ভারী পড়', 'চাঁদ পড়', 'চাঁদে ওজন', 'ஈர்ப்பு', 'புவியீர்ப்பு', 'பொருள்கள் விழு', 'கனமான விழு', 'நிலா விழ', 'நிலாவுல எடை', 'நிலாவில் எடை', 'గురుత్వ', 'వస్తువు పడ', 'బరువైన పడ', 'చంద్రుడు పడ', 'చంద్రుడి బరువు', 'वस्तू पडत', 'जड पडत', 'चंद्र पडत', 'चंद्रावर वजन', 'ગુરુત્વ', 'વસ્તુઓ પડે', 'વસ્તુ પડે', 'ભારે પડે', 'ચંદ્ર પડતો', 'ચંદ્ર વજન', 'ಗುರುತ್ವ', 'ವಸ್ತುಗಳು ಬೀಳು', 'ವಸ್ತು ಬೀಳು', 'ಚಂದ್ರ ಬೀಳ', 'ಚಂದ್ರನ ತೂಕ', 'ഗുരുത്വ', 'സാധനങ്ങൾ വീഴു', 'സാധനം വീഴു', 'ചന്ദ്രൻ വീഴ', 'ചന്ദ്രനിൽ ഭാരം', 'ਗੁਰੂਤਾ', 'ਗੁਰੁਤਾ', 'ਚੀਜ਼ਾਂ ਡਿੱਗ', 'ਚੀਜ਼ ਡਿੱਗ', 'ਚੰਦ ਡਿੱਗ', 'ਚੰਦ ਭਾਰ', 'ମାଧ୍ୟାକର୍ଷଣ', 'ଅଭିକର୍ଷ', 'ଜିନିଷ ପଡ଼', 'ଜହ୍ନ ପଡ଼', 'ଜହ୍ନ ଓଜନ', 'ଜହ୍ନରେ ଓଜନ'],
  not: ['asleep', 'neend', 'specific', 'share', 'market', 'teeth', 'hair', 'बाल'],
  name: 'Gurutvakarshan', ask: 'Cheezein neeche hi kyun girti hain?', file: '/models/gravity.glb',
  credit: 'Samjhao; pictures of the Earth and the Moon by Solar System Scope', source: 'https://www.solarsystemscope.com/textures/', licence: 'CC BY 4.0', changed: 'fits',
  kinds: KINDS, parts: [
    { id: 'earth', name: 'Prithvi', en: 'Earth', nodes: ['centre_earth', 'orbit_earth', 'weight_earth'] },
    { id: 'moon', name: 'Chaand', en: 'Moon', nodes: ['orbit_moon', 'weight_moon'] },
    { id: 'child', name: 'Bachche', en: 'children', nodes: ['centre_children', 'weight_children'] },
    { id: 'ball', name: 'Girti hui gend', en: 'falling balls', nodes: ['centre_balls'] },
    { id: 'pull', name: 'Khinchaav (gravity)', en: 'pull of gravity', nodes: ['centre_pulls', 'balls_pulls', 'orbit_pulls', 'weight_pulls'] },
    { id: 'heavy', name: 'Bhaari gend', en: 'heavy ball', nodes: ['balls_heavy', 'feather_irons'] },
    { id: 'light', name: 'Halki gend', en: 'light ball', nodes: ['balls_light'] },
    { id: 'marks', name: 'Barabar samay ke nishaan', en: 'marks at equal times', nodes: ['balls_marks'] },
    { id: 'feather', name: 'Pankh', en: 'feather', nodes: ['feather_plumes'] },
    { id: 'air', name: 'Hawa wali nali', en: 'tube with air', nodes: ['feather_air'] },
    { id: 'empty', name: 'Bina hawa ki nali', en: 'tube without air', nodes: ['feather_empty'] },
    { id: 'ahead', name: 'Aage ki chaal', en: 'speed forwards', nodes: ['orbit_ahead'] },
    { id: 'straight', name: 'Seedha raasta', en: 'straight way without gravity', nodes: ['orbit_straight'] },
    { id: 'spring', name: 'Spring taraazu', en: 'spring balance', nodes: ['weight_springs'] },
    { id: 'block', name: 'Ek hi cheez (1 kg)', en: 'the same block of 1 kg', nodes: ['weight_blocks'] },
  ],
  names: {
    hi: ['पृथ्वी', 'चाँद', 'बच्चे', 'गिरती हुई गेंदें', 'गुरुत्वाकर्षण का खिंचाव', 'भारी गेंद', 'हल्की गेंद', 'बराबर समय के निशान', 'पंख', 'हवा वाली नली', 'बिना हवा की नली', 'आगे की चाल', 'सीधा रास्ता', 'कमानीदार तुला', 'वही एक चीज़'],
    bn: ['পৃথিবী', 'চাঁদ', 'ছেলেমেয়েরা', 'পড়ন্ত বল', 'মাধ্যাকর্ষণের টান', 'ভারী বল', 'হালকা বল', 'সমান সময়ের দাগ', 'পালক', 'বাতাস ভরা নল', 'বাতাসহীন নল', 'সামনের গতি', 'সোজা পথ', 'স্প্রিং তুলা', 'একই জিনিস'],
    ta: ['பூமி', 'நிலா', 'குழந்தைகள்', 'விழும் பந்துகள்', 'ஈர்ப்பு விசை', 'கனமான பந்து', 'லேசான பந்து', 'சம நேரக் குறிகள்', 'இறகு', 'காற்று உள்ள குழாய்', 'காற்று இல்லாத குழாய்', 'முன்னோக்கிய வேகம்', 'நேரான பாதை', 'வில் தராசு', 'அதே பொருள்'],
    te: ['భూమి', 'చంద్రుడు', 'పిల్లలు', 'పడుతున్న బంతులు', 'గురుత్వాకర్షణ లాగుడు', 'బరువైన బంతి', 'తేలికైన బంతి', 'సమాన సమయ గుర్తులు', 'ఈక', 'గాలి ఉన్న గొట్టం', 'గాలి లేని గొట్టం', 'ముందుకు వేగం', 'నేరు దారి', 'స్ప్రింగ్ త్రాసు', 'అదే వస్తువు'],
    mr: ['पृथ्वी', 'चंद्र', 'मुले', 'पडणारे चेंडू', 'गुरुत्वाकर्षणाची ओढ', 'जड चेंडू', 'हलका चेंडू', 'समान वेळेच्या खुणा', 'पीस', 'हवा असलेली नळी', 'हवा नसलेली नळी', 'पुढे जाण्याचा वेग', 'सरळ मार्ग', 'ताणकाटा', 'तीच वस्तू'],
    gu: ['પૃથ્વી', 'ચંદ્ર', 'બાળકો', 'પડતા દડા', 'ગુરુત્વાકર્ષણનું ખેંચાણ', 'ભારે દડો', 'હલકો દડો', 'સરખા સમયનાં નિશાન', 'પીંછું', 'હવાવાળી નળી', 'હવા વગરની નળી', 'આગળની ગતિ', 'સીધો રસ્તો', 'સ્પ્રિંગ કાંટો', 'એ જ વસ્તુ'],
    kn: ['ಭೂಮಿ', 'ಚಂದ್ರ', 'ಮಕ್ಕಳು', 'ಬೀಳುವ ಚೆಂಡುಗಳು', 'ಗುರುತ್ವಾಕರ್ಷಣೆಯ ಸೆಳೆತ', 'ಭಾರವಾದ ಚೆಂಡು', 'ಹಗುರವಾದ ಚೆಂಡು', 'ಸಮಾನ ಸಮಯದ ಗುರುತುಗಳು', 'ಗರಿ', 'ಗಾಳಿ ಇರುವ ಕೊಳವೆ', 'ಗಾಳಿಯಿಲ್ಲದ ಕೊಳವೆ', 'ಮುಂದಿನ ವೇಗ', 'ನೇರ ದಾರಿ', 'ಸ್ಪ್ರಿಂಗ್ ತಕ್ಕಡಿ', 'ಅದೇ ವಸ್ತು'],
    ml: ['ഭൂമി', 'ചന്ദ്രൻ', 'കുട്ടികൾ', 'വീഴുന്ന പന്തുകൾ', 'ഗുരുത്വാകർഷണ വലിവ്', 'ഭാരമുള്ള പന്ത്', 'ഭാരം കുറഞ്ഞ പന്ത്', 'തുല്യ സമയ അടയാളങ്ങൾ', 'തൂവൽ', 'വായുവുള്ള കുഴൽ', 'വായുവില്ലാത്ത കുഴൽ', 'മുന്നോട്ടുള്ള വേഗം', 'നേർവഴി', 'സ്പ്രിങ് ത്രാസ്', 'അതേ വസ്തു'],
    pa: ['ਧਰਤੀ', 'ਚੰਦ', 'ਬੱਚੇ', 'ਡਿੱਗਦੀਆਂ ਗੇਂਦਾਂ', 'ਗੁਰੂਤਾ ਖਿੱਚ', 'ਭਾਰੀ ਗੇਂਦ', 'ਹਲਕੀ ਗੇਂਦ', 'ਬਰਾਬਰ ਸਮੇਂ ਦੇ ਨਿਸ਼ਾਨ', 'ਖੰਭ', 'ਹਵਾ ਵਾਲੀ ਨਲੀ', 'ਬਿਨਾਂ ਹਵਾ ਵਾਲੀ ਨਲੀ', 'ਅੱਗੇ ਦੀ ਚਾਲ', 'ਸਿੱਧਾ ਰਾਹ', 'ਸਪਰਿੰਗ ਤੱਕੜੀ', 'ਉਹੀ ਚੀਜ਼'],
    od: ['ପୃଥିବୀ', 'ଜହ୍ନ', 'ପିଲାମାନେ', 'ପଡ଼ୁଥିବା ବଲ', 'ମାଧ୍ୟାକର୍ଷଣ ଟାଣ', 'ଓଜନିଆ ବଲ', 'ହାଲୁକା ବଲ', 'ସମାନ ସମୟର ଚିହ୍ନ', 'ପର', 'ପବନ ଥିବା ନଳୀ', 'ପବନ ନଥିବା ନଳୀ', 'ଆଗକୁ ବେଗ', 'ସିଧା ବାଟ', 'ସ୍ପ୍ରିଙ୍ଗ ତରାଜୁ', 'ସେହି ଜିନିଷ'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Five things, one at a time; move=go works in every one, and at move=0 it stands still. Red arrows always show the pull of gravity. kind=centre: the Earth pulls everything towards its middle, from every side. So "down" is another direction in each country, and nobody falls off the other side of the Earth: for each child the feet are down and the sky is up. move=go: every ball falls towards the middle of the Earth and bounces. The children and balls are enormously too big. kind=balls: a heavy iron ball and a light ball of the same size are let go at the same moment, and reach the ground together. The Earth pulls the heavy one more (long arrow), but it is also harder to set in motion, by just as much, so both get faster at the same rate, 9.8 metres per second more in every second. The marks in the middle are at equal times: they get further and further apart, because a falling thing gets faster and faster. Air holds a light ball back a tiny bit, which is not shown. kind=feather: left there is air, the small blue dots; the feather is held up by it, sways and comes down long after the iron ball. Right the air has been pumped out: feather and ball land together. So it is the air that makes a feather slow, not its small weight. This was also shown on the Moon in 1971, with a hammer and a feather. After each fall the things are lifted up again; that is not gravity. kind=orbit: the Moon is pulled by the Earth all the time and really is falling. But it also moves forwards very fast (green arrow), about 1 kilometre in a second. Without gravity it would fly straight on (dashed line); gravity bends its way towards the Earth, by the small red arrow, and so it falls round the Earth again and again and never comes nearer. A round takes about 27 days. Not to scale: the Moon is really about 30 Earths away from the Earth, and its way is not an exact circle. kind=weight: the Moon has far less mass than the Earth and pulls only about a sixth as strongly. The block has the same mass on both, 1 kg, but on the Moon it stretches the spring only a sixth as far. Somebody who weighs 30 kg on a scale on Earth would read 5 kg there, though there is just as much of them. move=go: both children jump off equally fast at the same moment; on the Moon the jump goes six times as high and lasts six times as long. The child there wears a suit because there is no air; that the Moon has no air is not the reason for its small pull. A real suit is heavy, which is left out. The model does NOT show tides, other planets, a rocket, or people who float in a space station: they float because they and the station are falling together, not because there is no gravity.',
  tries: ['Prithvi ke doosri taraf log kyun nahi girte?', 'Bhaari aur halki gend saath girao', 'Chaand hum par kyun nahi girta?', 'Chaand par kitna ooncha kood sakte hain?'],
};
