import { OPEN, TURNS, ZOOM, type Body } from '../card.ts';

export const EARTHLAYERS: Body = {
  id: 'earthlayers', near: 0.7, inside: ['uppermantle', 'lowermantle', 'outercore', 'innercore'],
  words: ['layers earth', 'earth layers', 'layer earth', 'inside earth', 'structure earth', 'interior earth', 'earth core', 'earths core', 'earth mantle', 'earth crust', 'inner core', 'outer core', 'crust mantle', 'prithvi andar', 'prithvi parat', 'prithvi parten', 'prithvi partein', 'prithvi parton', 'dharti andar', 'dharti parten'],
  stems: ['पृथ्वी अंदर', 'पृथ्वी परत', 'पृथ्वी भीतर', 'पृथ्वी आंतरिक', 'धरती अंदर', 'धरती परत', 'पृथ्वी अंतरंग', 'পৃথিবী স্তর', 'পৃথিবী ভিতর', 'পৃথিবী ভেতর', 'পৃথিবী অভ্যন্তর', 'பூமி அடுக்கு', 'பூமி உள்', 'భూమి పొర', 'భూమి లోప', 'भूगर्भ', 'પૃથ્વી અંદર', 'પૃથ્વી સ્તર', 'પૃથ્વી પેટાળ', 'ಭೂಮಿ ಪದರ', 'ಭೂಮಿ ಒಳ', 'ഭൂമി പാളി', 'ഭൂമി ഉള്ള', 'ഭൂമി അകത്ത', 'ਧਰਤੀ ਪਰਤ', 'ਧਰਤੀ ਅੰਦਰ', 'ପୃଥିବୀ ସ୍ତର', 'ପୃଥିବୀ ଭିତର'],
  not: ['ozone', 'atmospher'],
  name: 'Prithvi ke andar', ask: 'Prithvi ke andar kya hai?', file: '/models/earthlayers.glb',
  credit: 'Solar System Scope (picture of the surface, from NASA data)', source: 'https://www.solarsystemscope.com/textures/', licence: 'CC BY 4.0', changed: 'fits',
  parts: [
    { id: 'crust', name: 'Bhoo-parpati (crust)', en: 'crust', nodes: ['crust'] },
    { id: 'uppermantle', name: 'Upari mantle', en: 'upper mantle', nodes: ['uppermantle'] },
    { id: 'lowermantle', name: 'Nichla mantle', en: 'lower mantle', nodes: ['lowermantle'] },
    { id: 'outercore', name: 'Bahari core', en: 'outer core', nodes: ['outercore'] },
    { id: 'innercore', name: 'Andruni core', en: 'inner core', nodes: ['innercore'] },
  ],
  names: {
    hi: ['भूपर्पटी', 'ऊपरी मेंटल', 'निचला मेंटल', 'बाहरी क्रोड', 'आंतरिक क्रोड'],
    bn: ['ভূত্বক', 'ঊর্ধ্ব গুরুমণ্ডল', 'নিম্ন গুরুমণ্ডল', 'বহিঃকেন্দ্রমণ্ডল', 'অন্তঃকেন্দ্রমণ্ডল'],
    ta: ['மேலோடு', 'மேல் கவசம்', 'கீழ் கவசம்', 'வெளிக்கரு', 'உட்கரு'],
    te: ['భూపటలం', 'ఎగువ ప్రావారం', 'దిగువ ప్రావారం', 'బాహ్య కేంద్ర మండలం', 'అంతర కేంద్ర మండలం'],
    mr: ['भूकवच', 'वरचे प्रावरण', 'खालचे प्रावरण', 'बाह्य गाभा', 'आंतर गाभा'],
    gu: ['પોપડો', 'ઉપલું મેન્ટલ', 'નીચલું મેન્ટલ', 'બાહ્ય ભૂગર્ભ', 'આંતરિક ભૂગર્ભ'],
    kn: ['ಭೂಕವಚ', 'ಮೇಲಿನ ಮ್ಯಾಂಟಲ್', 'ಕೆಳಗಿನ ಮ್ಯಾಂಟಲ್', 'ಹೊರ ಕೇಂದ್ರಗೋಳ', 'ಒಳ ಕೇಂದ್ರಗೋಳ'],
    ml: ['ഭൂവൽക്കം', 'മുകൾ മാന്റിൽ', 'താഴത്തെ മാന്റിൽ', 'പുറക്കാമ്പ്', 'അകക്കാമ്പ്'],
    pa: ['ਪੇਪੜੀ', 'ਉਪਰਲਾ ਮੈਂਟਲ', 'ਹੇਠਲਾ ਮੈਂਟਲ', 'ਬਾਹਰੀ ਕੋਰ', 'ਅੰਦਰੂਨੀ ਕੋਰ'],
    od: ['ଭୂତ୍ୱକ', 'ଉପର ମ୍ୟାଣ୍ଟଲ', 'ତଳ ମ୍ୟାଣ୍ଟଲ', 'ବାହ୍ୟ କୋର', 'ଆନ୍ତରିକ କୋର'],
  },
  knobs: [OPEN, ...TURNS, ZOOM],
  facts: 'Shut, it is the Earth from outside; open=100 cuts it in half. The crust is the thin solid rock we live on: about 5 to 10 km thick under the oceans and about 35 km on average under the land, up to about 70 km under high mountains such as the Himalaya. Below it is the mantle, down to about 2,890 km, which is most of the Earth: about 84 percent of its volume. It is NOT a sea of lava: it is solid rock, so hot that it flows very slowly, a few centimetres in a year, and that moves the plates which carry the continents. The upper mantle, with its transition zone, goes down to about 660 km. The outer core, from about 2,890 to 5,150 km, is liquid iron and nickel; its movement makes the Earth\'s magnetic field, which turns a compass. The inner core is a solid ball of iron and nickel with a radius of about 1,220 km. It is about as hot as the surface of the Sun, about 5,000 to 6,000 degrees Celsius, but stays solid because of the enormous pressure. The centre is about 6,371 km down. Nobody has been there: the deepest hole is about 12 km. We know the layers from how earthquake waves pass through. The sizes of the layers are true here, except the crust, which is drawn thicker: at true size it would be thinner than a line. The colours are chosen to tell the layers apart. Plates and earthquakes are in the model plates, a volcano in the model volcano.',
  tries: ['Prithvi ko kaat ke dikhao', 'Sabse garam hissa kaunsa hai?', 'Inner core pighalta kyun nahi?', 'Hum kis parat par rehte hain?'],
};
