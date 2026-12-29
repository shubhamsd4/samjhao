import { MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'open', file: 'Open', en: 'the large bean opens like a book and shows what is inside it, then shuts again. moment 0 is shut, 50 is open', turn: 6, tilt: 8 },
  { id: 'grow', file: 'Grow', en: 'one bean grows from a dry seed to a young plant. moment 5 is the dry seed, 25 the root is out, 42 the bent shoot comes up, 60 the seed leaves open, 75 green leaves, 90 the young plant', turn: 6, tilt: 8 },
  { id: 'needs', file: 'Needs', en: 'what a seed needs: water (blue drops), air (pale bubbles) and warmth (red waves) come to it, it swells and its root comes out', turn: 6, tilt: 8 },
];
const BEAN = { turn: 0, tilt: 4 }, ALL = { turn: 6, tilt: 8 };

export const SEED: Body = {
  id: 'seed', near: 0.34, view: [0.1, 0.14, 1], inside: [], glow: { water: 0.25, air: 0.35, warmth: 0.5 },
  best: { tinyroot: BEAN, tinyshoot: BEAN, coat: ALL, cotyledons: ALL, root: ALL, stem: ALL, leaves: ALL, soil: { turn: 10, tilt: 14 }, water: { move: 3, ...ALL }, air: { move: 3, ...ALL }, warmth: { move: 3, ...ALL } },
  words: ['seed', 'seeds', 'seedling', 'seedlings', 'germinate', 'germinates', 'germination', 'sprout', 'sprouts', 'sprouting', 'cotyledon', 'cotyledons', 'beej', 'beejon', 'ankuran', 'ankur', 'बीज', 'बीजों', 'बी', 'बीपासून', 'बीमधून', 'बीचे', 'बियाणे', 'बियांना', 'বীজ', 'বীজের', 'বীজে', 'বীজকে', 'બીજ', 'બીજમાંથી', 'બીજમાં', 'બીજને', 'બીજની', 'બીજના', 'બીજનું', 'ಬೀಜ', 'ಬೀಜದಿಂದ', 'ಬೀಜದ', 'ಬೀಜಕ್ಕೆ', 'ಬೀಜದೊಳಗೆ', 'ಬೀಜಗಳು', 'ਬੀਜ', 'ਬੀਜਾਂ', 'ବୀଜ', 'ବୀଜରୁ', 'ବୀଜର'],
  stems: ['अंकुर', 'बीजपत्र', 'অঙ্কুর', 'அங்குர', 'விதை', 'முளை', 'విత్తన', 'మొలకె', 'अंकुरण', 'અંકુર', 'ಮೊಳಕೆ', 'വിത്തി', 'വിത്ത്', 'മുളയ്ക്ക', 'ਪੁੰਗਰ', 'ମଞ୍ଜି', 'ଅଙ୍କୁର'],
  not: ['funding', 'fund', 'startup', 'money', 'oil', 'algebra'],
  name: 'Beej se paudha', ask: 'Beej mein se paudha kaise nikalta hai?', file: '/models/seed.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'coat', name: 'Beej ka chhilka', en: 'seed coat', nodes: ['coat'] },
    { id: 'cotyledons', name: 'Beejpatra (cotyledons)', en: 'seed leaves (cotyledons)', nodes: ['cotyledons'] },
    { id: 'tinyroot', name: 'Nanhi jad (radicle)', en: 'tiny root (radicle)', nodes: ['tinyroot'] },
    { id: 'tinyshoot', name: 'Nanha ankur (plumule)', en: 'tiny shoot (plumule)', nodes: ['tinyshoot'] },
    { id: 'root', name: 'Jad', en: 'root', nodes: ['root'] },
    { id: 'stem', name: 'Tana', en: 'stem', nodes: ['stem'] },
    { id: 'leaves', name: 'Hare patte', en: 'green leaves', nodes: ['leaves'] },
    { id: 'soil', name: 'Mitti', en: 'soil', nodes: ['soil'] },
    { id: 'water', name: 'Paani', en: 'water', nodes: ['water'] },
    { id: 'air', name: 'Hawa', en: 'air', nodes: ['air'] },
    { id: 'warmth', name: 'Garmi', en: 'warmth', nodes: ['warmth'] },
  ],
  names: {
    hi: ['बीज का छिलका', 'बीजपत्र', 'नन्ही जड़ (मूलांकुर)', 'नन्हा अंकुर (प्रांकुर)', 'जड़', 'तना', 'हरी पत्तियाँ', 'मिट्टी', 'पानी', 'हवा', 'गर्मी'],
    bn: ['বীজের খোসা', 'বীজপত্র', 'ছোট্ট মূল (ভ্রূণমূল)', 'ছোট্ট অঙ্কুর (ভ্রূণমুকুল)', 'শিকড়', 'কাণ্ড', 'সবুজ পাতা', 'মাটি', 'জল', 'বাতাস', 'উষ্ণতা'],
    ta: ['விதை உறை', 'விதையிலைகள்', 'முளைவேர்', 'முளைக்குருத்து', 'வேர்', 'தண்டு', 'பச்சை இலைகள்', 'மண்', 'தண்ணீர்', 'காற்று', 'வெப்பம்'],
    te: ['విత్తన కవచం', 'బీజదళాలు', 'చిన్న వేరు (ప్రథమమూలం)', 'చిన్న మొలక (ప్రథమకాండం)', 'వేరు', 'కాండం', 'పచ్చని ఆకులు', 'మట్టి', 'నీరు', 'గాలి', 'వెచ్చదనం'],
    mr: ['बीजावरण', 'बीजपत्रे', 'आदिमूळ', 'आदिकोंब', 'मूळ', 'खोड', 'हिरवी पाने', 'माती', 'पाणी', 'हवा', 'ऊब'],
    gu: ['બીજની છાલ', 'બીજપત્રો', 'નાનું મૂળ (આદિમૂળ)', 'નાનો અંકુર (ભ્રૂણાગ્ર)', 'મૂળ', 'થડ', 'લીલાં પાંદડાં', 'માટી', 'પાણી', 'હવા', 'ગરમી'],
    kn: ['ಬೀಜದ ಸಿಪ್ಪೆ', 'ಬೀಜದಳಗಳು', 'ಪುಟ್ಟ ಬೇರು', 'ಪುಟ್ಟ ಮೊಳಕೆ', 'ಬೇರು', 'ಕಾಂಡ', 'ಹಸಿರು ಎಲೆಗಳು', 'ಮಣ್ಣು', 'ನೀರು', 'ಗಾಳಿ', 'ಬೆಚ್ಚಗಿನ ವಾತಾವರಣ'],
    ml: ['വിത്തിന്റെ പുറംതോട്', 'ബീജപത്രങ്ങൾ', 'കുഞ്ഞുവേര് (ബീജമൂലം)', 'കുഞ്ഞുമുള (ബീജശീർഷം)', 'വേര്', 'തണ്ട്', 'പച്ച ഇലകൾ', 'മണ്ണ്', 'വെള്ളം', 'വായു', 'ചൂട്'],
    pa: ['ਬੀਜ ਦਾ ਛਿਲਕਾ', 'ਬੀਜ ਪੱਤਰ', 'ਨਿੱਕੀ ਜੜ੍ਹ', 'ਨਿੱਕਾ ਪੁੰਗਰ', 'ਜੜ੍ਹ', 'ਤਣਾ', 'ਹਰੇ ਪੱਤੇ', 'ਮਿੱਟੀ', 'ਪਾਣੀ', 'ਹਵਾ', 'ਨਿੱਘ'],
    od: ['ମଞ୍ଜିର ଚୋପା', 'ବୀଜପତ୍ର', 'ଛୋଟ ଚେର (ଭ୍ରୂଣମୂଳ)', 'ଛୋଟ ଗଜା (ଭ୍ରୂଣମୁକୁଳ)', 'ଚେର', 'କାଣ୍ଡ', 'ସବୁଜ ପତ୍ର', 'ମାଟି', 'ପାଣି', 'ପବନ', 'ଉଷ୍ମତା'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'A bean seed (a kidney bean, rajma) and how it becomes a plant. The soil is cut away in front. move=0 shows five stages side by side, from left to right: 1 the dry seed; 2 the root has come out and grows down; 3 the shoot pushes up, bent like a hook, so that its tender tip is not hurt; 4 the shoot is straight, and the two halves of the bean are now above the ground as seed leaves; 5 a young plant with green leaves of its own, and the seed leaves are shrinking. Above on the left is one bean, shown much larger and open. Inside a seed: the brown seed coat protects it; the two thick halves are the cotyledons, the store of food; between them lies the baby plant: the tiny root (radicle) and the tiny shoot (plumule) with two folded leaves. The root comes out FIRST, always before the shoot and the leaves: it holds the plant and drinks water. move=needs: a seed needs water, air (oxygen, to breathe) and the right warmth. Water makes it swell, the coat splits, and the plant inside wakes up. Most seeds do NOT need light or soil to sprout: rajma sprouts on wet cotton in a dark cupboard. A few tiny seeds, such as lettuce, do need light. Until it has green leaves the plant lives on the food in its cotyledons; then it makes its own food from light, for which there is the model photosynthesis. If a seed lies in too much water it gets no air and rots. A bean takes about 2 to 4 days for its root and about two weeks to reach the last stage; the movement is far quicker. Beans, gram and mustard have two cotyledons (dicots). Maize, wheat and rice have one (monocots), and in peas, gram and maize the seed stays under the ground: these are not shown. In the movements grow and needs the row of five steps aside for the one that grows. Not true to life: water, air and warmth are drawn as drops, bubbles and waves; you cannot see them like this in soil. The model does not show how the seed was made in a flower: for that there is the model flower.',
  tries: ['Beej ke andar kya hai?', 'Pehle jad nikalti hai ya patta?', 'Beej ko ugne ke liye kya chahiye?', 'Poora paudha ugta hua dikhao'],
};
