import { MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [{ id: 'erupt', file: 'Erupt', en: 'it erupts: magma rises, lava runs down the sides, ash and gas go up', turn: 45, tilt: 26 }];

export const VOLCANO: Body = {
  id: 'volcano', near: 0.4, glow: 0.45, view: [1, 0.55, 1], inside: [], best: { lava: { move: 1, turn: 45, tilt: 34 }, magma: { move: 1, turn: 45, tilt: 14 }, ash: { move: 1, turn: 45, tilt: 14 }, chamber: { turn: 45, tilt: 12 }, vent: { turn: 45, tilt: 12 }, crater: { turn: 45, tilt: 45 }, sidevent: { turn: 30, tilt: 14 }, crust: { turn: 45, tilt: 14 }, layers: { turn: 45, tilt: 16 } },
  words: ['volcano', 'volcanoes', 'volcanic', 'lava', 'magma', 'jwalamukhi', 'jvalamukhi', 'eruption', 'erupts'],
  stems: ['ज्वालामुखी', 'आग्नेयगिरी', 'আগ্নেয়গিরি', 'எரிமலை', 'అగ్నిపర్వత', 'જ્વાળામુખી', 'ಜ್ವಾಲಾಮುಖಿ', 'അഗ്നിപർവ്വത', 'അഗ്നിപർവത', 'ਜਵਾਲਾਮੁਖੀ', 'ଆଗ୍ନେୟଗିରି'],
  not: ['lamp', 'cake', 'temple', 'mandir', 'solar'],
  name: 'Jwalamukhi', ask: 'Jwalamukhi kaise phat-ta hai?', file: '/models/volcano.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'cone', name: 'Pahaad (cone)', en: 'cone', nodes: ['cone'] },
    { id: 'crater', name: 'Crater (munh)', en: 'crater', nodes: ['crater'] },
    { id: 'vent', name: 'Nali (vent)', en: 'main vent', nodes: ['vent'] },
    { id: 'sidevent', name: 'Bagal ki nali', en: 'side vent', nodes: ['sidevent'] },
    { id: 'chamber', name: 'Magma ka bhandaar', en: 'magma chamber', nodes: ['chamber'] },
    { id: 'magma', name: 'Magma', en: 'magma', nodes: ['magma'] },
    { id: 'lava', name: 'Lava', en: 'lava', nodes: ['lava'] },
    { id: 'ash', name: 'Raakh aur gas', en: 'ash and gas', nodes: ['ash'] },
    { id: 'layers', name: 'Raakh aur lava ki partein', en: 'layers of ash and lava', nodes: ['layers'] },
    { id: 'crust', name: 'Bhoo-parpati (crust)', en: 'crust', nodes: ['crust'] },
  ],
  names: {
    hi: ['शंकु', 'क्रेटर', 'मुख्य नली', 'बगल की नली', 'मैग्मा कक्ष', 'मैग्मा', 'लावा', 'राख और गैस', 'राख और लावा की परतें', 'भूपर्पटी'],
    bn: ['শঙ্কু', 'জ্বালামুখ', 'প্রধান নালি', 'পার্শ্ব নালি', 'ম্যাগমা কক্ষ', 'ম্যাগমা', 'লাভা', 'ছাই ও গ্যাস', 'ছাই ও লাভার স্তর', 'ভূত্বক'],
    ta: ['கூம்பு', 'எரிமலை வாய்', 'முதன்மைத் துளை', 'பக்கத் துளை', 'மாக்மா அறை', 'மாக்மா', 'லாவா', 'சாம்பலும் வாயுவும்', 'சாம்பல் லாவா அடுக்குகள்', 'மேலோடு'],
    te: ['శంఖువు', 'అగ్నిబిలం', 'ప్రధాన నాళం', 'పక్క నాళం', 'మాగ్మా గది', 'మాగ్మా', 'లావా', 'బూడిద, వాయువు', 'బూడిద, లావా పొరలు', 'భూపటలం'],
    mr: ['शंकू', 'ज्वालामुख', 'मुख्य नलिका', 'बाजूची नलिका', 'मॅग्मा कक्ष', 'मॅग्मा', 'लाव्हा', 'राख आणि वायू', 'राख आणि लाव्हाचे थर', 'भूकवच'],
    gu: ['શંકુ', 'જ્વાળામુખ', 'મુખ્ય નળી', 'બાજુની નળી', 'મેગ્મા ખંડ', 'મેગ્મા', 'લાવા', 'રાખ અને વાયુ', 'રાખ અને લાવાના સ્તરો', 'પોપડો'],
    kn: ['ಶಂಕು', 'ಕುಳಿ', 'ಮುಖ್ಯ ನಾಳ', 'ಪಕ್ಕದ ನಾಳ', 'ಮ್ಯಾಗ್ಮಾ ಕೋಣೆ', 'ಮ್ಯಾಗ್ಮಾ', 'ಲಾವಾ', 'ಬೂದಿ ಮತ್ತು ಅನಿಲ', 'ಬೂದಿ ಮತ್ತು ಲಾವಾ ಪದರಗಳು', 'ಭೂಕವಚ'],
    ml: ['സ്തൂപിക', 'അഗ്നിമുഖം', 'പ്രധാന നാളി', 'വശത്തെ നാളി', 'മാഗ്മ അറ', 'മാഗ്മ', 'ലാവ', 'ചാരവും വാതകവും', 'ചാരത്തിന്റെയും ലാവയുടെയും പാളികൾ', 'ഭൂവൽക്കം'],
    pa: ['ਸ਼ੰਕੂ', 'ਕ੍ਰੇਟਰ', 'ਮੁੱਖ ਨਲੀ', 'ਪਾਸੇ ਦੀ ਨਲੀ', 'ਮੈਗਮਾ ਕਮਰਾ', 'ਮੈਗਮਾ', 'ਲਾਵਾ', 'ਸੁਆਹ ਅਤੇ ਗੈਸ', 'ਸੁਆਹ ਅਤੇ ਲਾਵੇ ਦੀਆਂ ਪਰਤਾਂ', 'ਪੇਪੜੀ'],
    od: ['ଶଙ୍କୁ', 'ଜ୍ୱାଳାମୁଖ', 'ମୁଖ୍ୟ ନଳୀ', 'ପାର୍ଶ୍ୱ ନଳୀ', 'ମାଗ୍ମା କକ୍ଷ', 'ମାଗ୍ମା', 'ଲାଭା', 'ପାଉଁଶ ଓ ଗ୍ୟାସ', 'ପାଉଁଶ ଓ ଲାଭାର ସ୍ତର', 'ଭୂତ୍ୱକ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, ...TURNS, ZOOM],
  facts: 'A volcano with a quarter cut away, so that its inside shows. It is a stratovolcano, the steep kind built of many layers, such as Fuji in Japan; others are wide and flat (shield volcanoes, as in Hawaii). Deep below is the magma chamber: rock so hot that it is melted, with gas dissolved in it. Magma is melted rock under the ground; the same rock is called lava once it comes out. move=0: it is quiet. move=erupt: magma rises through the vent because it is lighter than the solid rock around it, and because gas in it makes bubbles as the pressure falls, like a shaken bottle of a fizzy drink that is opened. Lava runs down the sides, ash and gas go up. Lava is about 700 to 1,200 degrees Celsius. Ash is not burnt stuff: it is rock and glass broken into powder. Each eruption adds a layer of ash or lava, and that is how the mountain grows. A side vent lets some magma out on the slope. Most volcanoes are at the edges of plates (see the model plates), many around the Pacific, the Ring of Fire. India\'s only active volcano is on Barren Island in the Andaman Sea. Volcanoes can be active, dormant (quiet for a long time) or extinct. Ash and lava destroy, but in time they make very fertile soil, such as the black soil of the Deccan, which comes from ancient lava. NOT true to life: the chamber is really several kilometres down and far larger than the mountain is drawn, the lava streams are thicker, and nothing explodes here. An eruption can last hours or years.',
  tries: ['Eruption dikhao', 'Magma aur lava mein kya farak hai?', 'Andar se kaat ke dikhao', 'India mein jwalamukhi kahan hai?'],
};
