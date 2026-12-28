import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id], parts: parts.split(' ') });
const SPLIT = ['half', 'third', 'quarter', 'sixth', 'eighth'], KINDS = [
  kind('half', 'one pizza in 2 equal pieces, each 1/2', 'piece others board'),
  kind('third', 'one pizza in 3 equal pieces, each 1/3', 'piece others board'),
  kind('quarter', 'one pizza in 4 equal pieces, each 1/4', 'piece others board'),
  kind('sixth', 'one pizza in 6 equal pieces, each 1/6', 'piece others board'),
  kind('eighth', 'one pizza in 8 equal pieces, each 1/8', 'piece others board'),
  kind('compare', '1/2 and 1/4 side by side: which is bigger', 'halfpiece quarterpiece board'),
  kind('equal', '1/2 beside 2/4: they are equal', 'halfpiece quarterpiece board'),
  kind('add', 'adding: 1/4 + 1/2 = 3/4', 'halfpiece quarterpiece board'),
], PAIRS = ['compare', 'equal', 'add'];
const CLIPS: Clip[] = [{ id: 'show', file: 'Show', en: 'what happens, in every kind. half to eighth: the pieces come apart and one is lifted out. compare: the quarter is laid on the half and covers only one part of it, then the other. equal: the two quarters are laid on the half and cover it exactly. add: the half is cut into two quarters, and all pieces go together on the empty board: three quarters' }];

export const FRACTIONS: Body = {
  id: 'fractions', near: 1, glow: { piece: 0.45, others: 0.3, halfpiece: 0.3, quarterpiece: 0.4, board: 0.4 }, inside: [], view: [0, 0.95, 1],
  words: ['fraction', 'fractions', 'half quarter', 'half or quarter', 'one fourth', 'numerator', 'denominator', 'equivalent fractions', 'like fractions', 'pizza pieces', 'pizza slices', 'bhinn', 'bhinna', 'aadha chauthai', 'aadha chauthaai', 'ek chauthai', 'pav aadha', 'ansh har', 'भिन्न', 'भिन्नों', 'ಭಿನ್ನರಾಶಿ', 'ಭಿನ್ನರಾಶಿಗಳು'],
  stems: ['आधा चौथाई', 'आधे चौथाई', 'पिज़्ज़ा टुकड़', 'ভগ্নাংশ', 'অর্ধেক চার ভাগ', 'পিৎজা', 'பின்னங்கள', 'பின்னம்', 'அரையா காலா', 'భిన్నా', 'భిన్నం', 'సగం పావు', 'अपूर्णांक', 'अर्धा पाव', 'અપૂર્ણાંક', 'અડધો પા', 'ಭಿನ್ನರಾಶಿ', 'ಅರ್ಧ ಕಾಲು', 'ഭിന്നസംഖ്യ', 'അരയാണോ കാലാണോ', 'ਭਿੰਨ', 'ਅੱਧਾ ਚੌਥਾ', 'ଭଗ୍ନାଂଶ', 'ଅଧା ଚାରି ଭାଗ'],
  not: ['distillation', 'bhinnata', 'atom', 'mole', 'half life'],
  name: 'Bhinn (fractions)', ask: 'Aadha aur ek chauthai mein bada kaun?', file: '/models/fractions.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS,
  parts: [
    { id: 'piece', name: 'Ek tukda', en: 'one piece', nodes: SPLIT.map((k) => `${k}_piece`) },
    { id: 'others', name: 'Baaki tukde', en: 'the other pieces', nodes: SPLIT.map((k) => `${k}_others`) },
    { id: 'halfpiece', name: 'Aadha', en: 'the half', nodes: PAIRS.map((k) => `${k}_half`) },
    { id: 'quarterpiece', name: 'Chauthai', en: 'the quarter', nodes: PAIRS.map((k) => `${k}_quarter`) },
    { id: 'board', name: 'Lakdi ki patti', en: 'wooden board', nodes: [...SPLIT.map((k) => `${k}_board`), 'compare_b1', 'compare_b2', 'equal_b1', 'equal_b2', 'add_b1', 'add_b2', 'add_b3'] },
  ],
  names: {
    hi: ['एक टुकड़ा', 'बाकी टुकड़े', 'आधा', 'चौथाई', 'लकड़ी का तख्ता'],
    bn: ['এক টুকরো', 'বাকি টুকরো', 'অর্ধেক', 'চার ভাগের এক ভাগ', 'কাঠের তক্তা'],
    ta: ['ஒரு துண்டு', 'மற்ற துண்டுகள்', 'அரை', 'கால்', 'மரப் பலகை'],
    te: ['ఒక ముక్క', 'మిగతా ముక్కలు', 'సగం', 'పావు', 'చెక్క పలక'],
    mr: ['एक तुकडा', 'बाकीचे तुकडे', 'अर्धा', 'पाव', 'लाकडी फळी'],
    gu: ['એક ટુકડો', 'બાકીના ટુકડા', 'અડધો', 'પા ભાગ', 'લાકડાનું પાટિયું'],
    kn: ['ಒಂದು ತುಂಡು', 'ಉಳಿದ ತುಂಡುಗಳು', 'ಅರ್ಧ', 'ಕಾಲು', 'ಮರದ ಹಲಗೆ'],
    ml: ['ഒരു കഷണം', 'ബാക്കി കഷണങ്ങൾ', 'അര', 'കാൽ', 'മരപ്പലക'],
    pa: ['ਇੱਕ ਟੁਕੜਾ', 'ਬਾਕੀ ਟੁਕੜੇ', 'ਅੱਧਾ', 'ਚੌਥਾ ਹਿੱਸਾ', 'ਲੱਕੜ ਦਾ ਫੱਟਾ'],
    od: ['ଗୋଟିଏ ଖଣ୍ଡ', 'ବାକି ଖଣ୍ଡ', 'ଅଧା', 'ଚାରି ଭାଗରୁ ଭାଗେ', 'କାଠ ପଟା'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'A fraction is a part of a whole that is cut into EQUAL pieces. The number below (denominator) says into how many equal pieces the whole is cut, the number on top (numerator) how many of them we take. All pizzas here are of the same size: fractions can only be compared when the whole is the same. The white cards on the pieces show the fraction. kind=half, third, quarter, sixth, eighth: one pizza in 2, 3, 4, 6 or 8 equal pieces; move=show takes them apart and lifts one out. The more pieces, the smaller each one: 1/8 is smaller than 1/4 although 8 is more than 4. All pieces together are the whole: 8/8 = 1. kind=compare: 1/2 left, 1/4 right. move=show lays the quarter on the half: it covers only one part, and then the other; two quarters fit, so 1/2 is bigger, just twice as big. kind=equal: 1/2 left, two quarters, 2/4, right. move=show lays both on the half: they cover it exactly, so 1/2 = 2/4. Top and bottom were both multiplied by 2: more pieces, but smaller ones, the same amount of pizza. In the same way 1/2 = 3/6 = 4/8. kind=add: 1/4 + 1/2. Pieces of different size cannot be counted together, so first the half gets one more cut and is 2/4; now all pieces are quarters: 1/4 + 2/4 = 3/4. Only the tops are added, the bottom stays, because the size of a piece does not change. It is wrong to add the bottoms: 1/4 + 1/2 is not 2/6. For any two fractions first find a common denominator. The model does NOT show other fractions such as fifths, more than one whole (mixed numbers), subtracting, multiplying or dividing, or a number line: say so and explain with words or a drawing. It does not matter that the toppings are not alike on all pieces; only the size counts.',
  tries: ['Pizza ko 8 tukdon mein kaato', '1/2 aur 2/4 barabar kyun hain?', '1/4 aur 1/2 ko jodo', 'Aadha bada ya chauthai?'],
};
