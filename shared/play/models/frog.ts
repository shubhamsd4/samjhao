import { MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'sit', file: 'idle', en: 'it sits and breathes', turn: 38, tilt: 16 },
  { id: 'hop', file: 'hop', en: 'it hops', turn: 62, tilt: 8 },
  { id: 'swim', file: 'swim', en: 'it swims', turn: 50, tilt: 38 },
  { id: 'call', file: 'call', en: 'it calls, and its throat swells', turn: 48, tilt: 6 },
];
export const FROG: Body = {
  id: 'frog', words: ['frog', 'frogs', 'amphibian', 'amphibians', 'mendhak', 'mendak', 'medhak', 'ব্যাঙ', 'ব্যাঙের', 'ব্যাঙেরা', 'ব্যাঙকে', 'కప్ప', 'కప్పలు', 'కప్పల', 'కప్పలో', 'ବେଙ୍ଗ', 'ବେଙ୍ଗର', 'ବେଙ୍ଗମାନେ'], stems: ['मेंढक', 'मेढक', 'தவளை', 'बेडूक', 'बेडक', 'દેડક', 'ಕಪ್ಪೆ', 'തവള', 'ਡੱਡੂ'],
  inside: [], best: { eyes: { turn: 50, tilt: 26 }, eardrum: { turn: 88, tilt: 12 }, nostrils: { turn: 22, tilt: 28, zoom: 105 }, mouth: { turn: 50, tilt: 4 }, throat: { turn: 35, tilt: -6 }, feet: { turn: 60, tilt: 45 }, hindlegs: { turn: 75, tilt: 20 } },
  name: 'Mendhak', ask: 'Mendhak paani aur zameen dono par kaise rehta hai?', file: '/models/frog.glb', clips: CLIPS,
  credit: 'Henry Luo, PolyAnimal', source: 'https://github.com/henry-luo/polyanimal', licence: 'MIT', changed: 'fits',
  parts: [
    { id: 'head', name: 'Sir', en: 'head', nodes: ['head'] },
    { id: 'eyes', name: 'Aankhein', en: 'eyes', nodes: ['eyes'] },
    { id: 'eardrum', name: 'Kaan ka parda', en: 'eardrum', nodes: ['eardrum'] },
    { id: 'nostrils', name: 'Nathune', en: 'nostrils', nodes: ['nostrils'] },
    { id: 'mouth', name: 'Munh', en: 'mouth', nodes: ['mouth'] },
    { id: 'throat', name: 'Gala', en: 'throat with the vocal sac', nodes: ['throat'] },
    { id: 'body', name: 'Dhad', en: 'body', nodes: ['body'] },
    { id: 'frontlegs', name: 'Aage ke pair', en: 'front legs', nodes: ['frontlegs'] },
    { id: 'hindlegs', name: 'Peeche ke pair', en: 'hind legs', nodes: ['hindlegs'] },
    { id: 'feet', name: 'Jhilli wale panje', en: 'webbed feet', nodes: ['feet'] },
  ],
  names: {
    hi: ['सिर', 'आँखें', 'कान का पर्दा', 'नथुने', 'मुँह', 'गला', 'धड़', 'आगे के पैर', 'पीछे के पैर', 'झिल्ली वाले पंजे'],
    bn: ['মাথা', 'চোখ', 'কানের পর্দা', 'নাকের ছিদ্র', 'মুখ', 'গলা', 'ধড়', 'সামনের পা', 'পিছনের পা', 'চামড়া-জোড়া পা'],
    ta: ['தலை', 'கண்கள்', 'செவிப்பறை', 'மூக்குத் துளைகள்', 'வாய்', 'தொண்டை', 'உடல்', 'முன் கால்கள்', 'பின் கால்கள்', 'சவ்வுப் பாதங்கள்'],
    te: ['తల', 'కళ్ళు', 'కర్ణభేరి', 'ముక్కు రంధ్రాలు', 'నోరు', 'గొంతు', 'మొండెం', 'ముందు కాళ్ళు', 'వెనక కాళ్ళు', 'పొర ఉన్న పాదాలు'],
    mr: ['डोकं', 'डोळे', 'कानाचा पडदा', 'नाकपुड्या', 'तोंड', 'गळा', 'धड', 'पुढचे पाय', 'मागचे पाय', 'पडदा असलेले पंजे'],
    gu: ['માથું', 'આંખો', 'કાનનો પડદો', 'નસકોરાં', 'મોં', 'ગળું', 'ધડ', 'આગળના પગ', 'પાછળના પગ', 'પડદાવાળા પંજા'],
    kn: ['ತಲೆ', 'ಕಣ್ಣುಗಳು', 'ಕಿವಿಯ ತಮಟೆ', 'ಮೂಗಿನ ಹೊಳ್ಳೆಗಳು', 'ಬಾಯಿ', 'ಗಂಟಲು', 'ದೇಹ', 'ಮುಂಗಾಲುಗಳು', 'ಹಿಂಗಾಲುಗಳು', 'ಜಾಲಪಾದಗಳು'],
    ml: ['തല', 'കണ്ണുകൾ', 'കർണപടം', 'മൂക്കിന്റെ ദ്വാരങ്ങൾ', 'വായ', 'തൊണ്ട', 'ഉടൽ', 'മുൻകാലുകൾ', 'പിൻകാലുകൾ', 'ചർമം ചേർന്ന പാദങ്ങൾ'],
    pa: ['ਸਿਰ', 'ਅੱਖਾਂ', 'ਕੰਨ ਦਾ ਪਰਦਾ', 'ਨਾਸਾਂ', 'ਮੂੰਹ', 'ਗਲਾ', 'ਧੜ', 'ਅਗਲੀਆਂ ਲੱਤਾਂ', 'ਪਿਛਲੀਆਂ ਲੱਤਾਂ', 'ਝਿੱਲੀ ਵਾਲੇ ਪੰਜੇ'],
    od: ['ମୁଣ୍ଡ', 'ଆଖି', 'କାନର ପରଦା', 'ନାକପୁଡ଼ା', 'ପାଟି', 'ଗଳା', 'ଦେହ', 'ଆଗ ଗୋଡ଼', 'ପଛ ଗୋଡ଼', 'ଚମଡ଼ା ଯୋଡ଼ା ପାଦ'],
  },
  knobs: [{ ...MOVE(CLIPS), value: 1 }, SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'An American bullfrog, a male: the round eardrum behind the eye is bigger than the eye, and the throat is yellow. A frog is an amphibian: it lives in water when young, and on land and in water when grown. It breathes with lungs and also through its thin, moist skin, which is why it must not dry out. The ear has no outer flap, only the eardrum. The eyes sit on top of the head, so it can look out while the rest is under water. Front feet have 4 toes without webs, hind feet have 5 toes with skin between them, for swimming. Long, strong hind legs push it off in a hop; both kick together in swimming. When it calls, air fills the vocal sac in the throat, which makes the sound louder. It hops and swims in one place here. The mouth stays shut: the model does not show the sticky tongue, teeth, bones, muscles or organs inside, and it makes no sound: say so if asked. The common Indian frogs have the same parts. For egg, tadpole and froglet there is the model froglife.',
  tries: ['Mendhak ko kudao', 'Mendhak tairta kaise hai?', 'Mendhak ke kaan kahan hain?', 'Mendhak aawaaz kaise nikaalta hai?'],
};
