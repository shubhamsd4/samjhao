import { MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'evaporate', file: 'Evaporate', en: 'evaporation: the Sun warms the sea, and water goes up as vapour, a little from the trees too', turn: 8, tilt: 16 },
  { id: 'condense', file: 'Condense', en: 'condensation: vapour cools high up, turns into tiny drops, and the cloud grows', turn: 8, tilt: 12 },
  { id: 'rain', file: 'Rain', en: 'rain falls from the grey cloud on the mountain and the land', turn: 8, tilt: 16 },
  { id: 'flow', file: 'Flow', en: 'the water goes back: down the river, and into the ground and slowly through it to the sea', turn: 8, tilt: 16 },
  { id: 'round', file: 'Round', en: 'one full round of 20 seconds: vapour, a cloud grows, it drifts to the mountain, rain, the water runs back to the sea', turn: 8, tilt: 16 },
];
const SIDE = { turn: 8, tilt: 16 };

export const WATERCYCLE: Body = {
  id: 'watercycle', near: 0.42, view: [0.14, 0.3, 1], inside: [], glow: { sea: 0.08, river: 0.08, groundwater: 0.12, vapour: 0.08, rain: 0.06, sun: 0.4, clouds: 0.7, mountain: 0.55 },
  best: { sun: SIDE, sea: SIDE, vapour: { move: 1, ...SIDE }, clouds: SIDE, rain: { move: 3, ...SIDE }, mountain: { turn: 12, tilt: 22 }, river: { move: 4, turn: 8, tilt: 36, zoom: 140 }, groundwater: { move: 4, turn: 6, tilt: 8 }, soil: { turn: 6, tilt: 8 }, trees: { turn: 8, tilt: 26 } },
  words: ['water cycle', 'rain', 'rains', 'rainfall', 'rainy', 'evaporation', 'evaporate', 'evaporates', 'condensation', 'condense', 'precipitation', 'clouds', 'groundwater', 'cloud form', 'cloud made', 'water vapour', 'water vapor', 'baarish', 'barish', 'baarishen', 'badal', 'baadal', 'jal chakra', 'jalchakra', 'paani chakra', 'pani chakra', 'vashpikaran', 'vaashpikaran', 'bhap banta', 'paani bhaap', 'pani bhaap', 'पानी चक्र', 'बादल', 'बादलों', 'ढग', 'মেঘ', 'মেঘের', 'মেঘে', 'மழை', 'மழைத்', 'వాన', 'મેઘ', 'વાદળ', 'વાદળો', 'વાદળાં', 'ಮೋಡ', 'ಮೋಡಗಳು', 'ಮಳೆ', 'മഴ', 'ਮੀਂਹ', 'ਬੱਦਲ', 'ମେଘ', 'ବର୍ଷା'],
  stems: ['जल चक्र', 'जलचक्र', 'बारिश', 'वाष्पीकरण', 'वाष्पन', 'संघनन', 'भूजल', 'पाऊस', 'पावसा', 'बाष्पीभवन', 'जलचक्र', 'জলচক্র', 'বৃষ্টি', 'বাষ্পীভব', 'ঘনীভব', 'நீர் சுழற்சி', 'நீர்ச்சுழற்சி', 'மழை', 'ஆவியாத', 'மேகம்', 'మేఘా', 'మేఘం', 'నీటి చక్ర', 'జలచక్ర', 'వర్షం', 'వర్షపు', 'వాన నీ', 'బాష్పీభవ', 'જળચક્ર', 'જલચક્ર', 'વરસાદ', 'બાષ્પીભવન', 'ಜಲಚಕ್ರ', 'ಮಳೆ', 'ಬಾಷ್ಪೀಕರಣ', 'ആവിയാ', 'ജലചക്ര', 'മഴവെള്ള', 'മേഘ', 'ਜਲ ਚੱਕਰ', 'ਮੀਂਹ', 'ਬੱਦਲ', 'ਵਾਸ਼ਪੀਕਰਨ', 'ଜଳଚକ୍ର', 'ବର୍ଷା', 'ବାଷ୍ପୀଭବନ', 'ବାଦଲ'],
  not: ['barf', 'acid', 'rainbow', 'comput', 'storage', 'google', 'इंद्रधनुष', 'indradhanush', 'forest', 'rainforest', 'computing'],
  name: 'Paani ka chakra', ask: 'Baarish ka paani aata kahan se hai?', file: '/models/watercycle.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'sun', name: 'Suraj', en: 'Sun', nodes: ['sun'] },
    { id: 'sea', name: 'Samundar', en: 'sea', nodes: ['sea'] },
    { id: 'vapour', name: 'Bhaap (vapour)', en: 'water vapour', nodes: ['vapour'] },
    { id: 'clouds', name: 'Baadal', en: 'clouds', nodes: ['clouds'] },
    { id: 'rain', name: 'Baarish', en: 'rain', nodes: ['rain'] },
    { id: 'mountain', name: 'Pahaad aur zameen', en: 'mountain and land', nodes: ['mountain'] },
    { id: 'river', name: 'Nadi', en: 'river', nodes: ['river'] },
    { id: 'groundwater', name: 'Zameen ke neeche ka paani', en: 'groundwater', nodes: ['groundwater', 'soaking'] },
    { id: 'soil', name: 'Mitti aur chattan', en: 'soil and rock', nodes: ['soil'] },
    { id: 'trees', name: 'Ped', en: 'trees', nodes: ['trees'] },
  ],
  names: {
    hi: ['सूर्य', 'समुद्र', 'भाप (जलवाष्प)', 'बादल', 'बारिश', 'पहाड़ और ज़मीन', 'नदी', 'भूजल', 'मिट्टी और चट्टान', 'पेड़'],
    bn: ['সূর্য', 'সমুদ্র', 'জলীয় বাষ্প', 'মেঘ', 'বৃষ্টি', 'পাহাড় ও জমি', 'নদী', 'ভূগর্ভের জল', 'মাটি ও পাথর', 'গাছ'],
    ta: ['சூரியன்', 'கடல்', 'நீராவி', 'மேகங்கள்', 'மழை', 'மலையும் நிலமும்', 'ஆறு', 'நிலத்தடி நீர்', 'மண்ணும் பாறையும்', 'மரங்கள்'],
    te: ['సూర్యుడు', 'సముద్రం', 'నీటి ఆవిరి', 'మేఘాలు', 'వాన', 'కొండ, నేల', 'నది', 'భూగర్భ జలం', 'మట్టి, రాయి', 'చెట్లు'],
    mr: ['सूर्य', 'समुद्र', 'पाण्याची वाफ', 'ढग', 'पाऊस', 'डोंगर आणि जमीन', 'नदी', 'भूजल', 'माती आणि खडक', 'झाडे'],
    gu: ['સૂર્ય', 'દરિયો', 'પાણીની વરાળ', 'વાદળો', 'વરસાદ', 'પહાડ અને જમીન', 'નદી', 'ભૂગર્ભ જળ', 'માટી અને ખડક', 'ઝાડ'],
    kn: ['ಸೂರ್ಯ', 'ಸಮುದ್ರ', 'ನೀರಾವಿ', 'ಮೋಡಗಳು', 'ಮಳೆ', 'ಬೆಟ್ಟ ಮತ್ತು ನೆಲ', 'ನದಿ', 'ಅಂತರ್ಜಲ', 'ಮಣ್ಣು ಮತ್ತು ಬಂಡೆ', 'ಮರಗಳು'],
    ml: ['സൂര്യൻ', 'കടൽ', 'നീരാവി', 'മേഘങ്ങൾ', 'മഴ', 'മലയും കരയും', 'പുഴ', 'ഭൂഗർഭജലം', 'മണ്ണും പാറയും', 'മരങ്ങൾ'],
    pa: ['ਸੂਰਜ', 'ਸਮੁੰਦਰ', 'ਪਾਣੀ ਦੀ ਭਾਫ਼', 'ਬੱਦਲ', 'ਮੀਂਹ', 'ਪਹਾੜ ਅਤੇ ਜ਼ਮੀਨ', 'ਦਰਿਆ', 'ਧਰਤੀ ਹੇਠਲਾ ਪਾਣੀ', 'ਮਿੱਟੀ ਅਤੇ ਚੱਟਾਨ', 'ਰੁੱਖ'],
    od: ['ସୂର୍ଯ୍ୟ', 'ସମୁଦ୍ର', 'ଜଳୀୟ ବାଷ୍ପ', 'ମେଘ', 'ବର୍ଷା', 'ପାହାଡ଼ ଓ ଜମି', 'ନଦୀ', 'ଭୂତଳ ଜଳ', 'ମାଟି ଓ ପଥର', 'ଗଛ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, ...TURNS, ZOOM],
  facts: 'A block cut out of the land: sea on the left, a snowy mountain on the right, a river from the mountain to the sea, two clouds and the Sun. The cut sides show what is under the ground. The same water goes round again and again; hardly any is lost and hardly any is new. move=evaporate: the Sun warms the sea and some water turns into vapour, a gas that nobody can see; it is drawn as pale wavy arrows. This happens at every temperature, water need not boil. The salt stays in the sea, so rain is not salty. Trees give off vapour too, from their leaves (transpiration), and so do rivers, lakes and wet clothes. About nine tenths of the vapour comes from seas, lakes and rivers and about one tenth from plants. move=condense: higher up the air is colder, and the vapour turns into tiny drops of water around bits of dust or salt. Millions of them together are a cloud: a cloud is drops of water or bits of ice, NOT vapour and not cotton. The same happens on the outside of a cold glass. move=rain: the droplets join, and when they are too heavy they fall as rain; where it is very cold, as snow. Winds blow clouds from the sea to the land and up the mountains, where they cool and rain out; the monsoon brings India most of its rain in this way. move=flow: after the rain some water runs down in rivers to the sea, some soaks into the ground (dark blue arrows). The blue layer is groundwater: water in the gaps between sand and stones, not an underground lake; it lies above solid rock, and wells and hand pumps reach it. It moves very slowly to the sea, for months to thousands of years. Some rain is used by plants or evaporates again. move=round: all of it, one after the other; there one cloud grows, drifts and rains itself empty. Vapour and rain can only be seen in their movements. NOT true to life: sizes and heights (clouds and mountain are far apart from each other and larger), the speed, and that everything happens in one place. The model does not show wells, lakes, melting of the snow, or lightning. For the river itself there is the model river, for ice, water and vapour as particles the model states.',
  tries: ['Paani bhaap kaise banta hai?', 'Baadal kaise bante hain?', 'Baarish ke baad paani kahan jaata hai?', 'Poora chakkar dikhao'],
};
