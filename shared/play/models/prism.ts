import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const COLOURS = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'], ALL = COLOURS.join(' ');
const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id === 'prism' ? 'one_prism' : id], parts: parts.split(' ') });
const KINDS = [
  kind('prism', 'a glass prism that spreads white light into seven colours on a screen', `light glass screen ${ALL}`),
  kind('drop', 'one drop of rain, very large, and what light does in it', `light drop ${ALL}`),
  kind('bow', 'a child who has the Sun behind and sees a rainbow in the rain', `light drop bow child ${ALL}`),
  kind('sky', 'why the sky is blue: the particles of air throw blue light about', 'light air child red blue'),
];
const CLIPS: Clip[] = [{ id: 'go', file: 'Go', en: 'the one movement of every kind: beads of light run along the rays and show which way it goes' }], of = (c: string) => KINDS.filter((k) => k.parts.includes(c)).map((k) => `${k.id}_${c}`);

export const PRISM: Body = {
  id: 'prism', near: 0.75, glow: { light: 0.3, glass: 0.5, screen: 0.3, drop: 0.4, child: 0.25, air: 0.7, bow: 0.02, ...Object.fromEntries(COLOURS.map((c) => [c, 0.02])) }, inside: [], view: [0.1, 0.13, 1],
  words: ['rainbow', 'rainbows', 'prism light', 'light prism', 'prism rainbow', 'sky blue', 'blue sky', 'vibgyor', 'dispersion', 'dispersion light', 'light spectrum', 'light seven colours', 'light seven colors', 'indradhanush', 'indradhanus', 'prism roshni', 'prism prakash', 'aasman neela', 'aasmaan neela', 'asman neela', 'aakash neela', 'akash neela'],
  stems: ['इंद्रधनुष', 'इन्द्रधनुष', 'प्रिज़्म रोशनी', 'प्रिज्म रोशनी', 'प्रिज़्म प्रकाश', 'प्रिज्म प्रकाश', 'आसमान नील', 'आकाश नील', 'वर्ण विक्षेपण', 'রামধনু', 'রংধনু', 'প্রিজম আলো', 'আকাশ নীল', 'வானவில்', 'முப்பட்டக', 'வானம் நீல', 'ఇంద్రధనస్సు', 'ఇంద్రధనుస్సు', 'హరివిల్లు', 'పట్టక', 'ఆకాశం నీల', 'इंद्रधनुष्य', 'प्रिझम प्रकाश', 'आकाश निळ', 'મેઘધનુષ', 'ઇન્દ્રધનુષ', 'પ્રિઝમ પ્રકાશ', 'આકાશ વાદળી', 'આકાશ ભૂર', 'ಕಾಮನಬಿಲ್ಲ', 'ಪ್ರಿಸಂ', 'ಆಕಾಶ ನೀಲಿ', 'മഴവില്ല', 'മഴവില്ലി', 'പ്രിസ', 'ആകാശം നീല', 'ਸਤਰੰਗੀ ਪੀਂਘ', 'ਪ੍ਰਿਜ਼ਮ ਰੌਸ਼ਨੀ', 'ਅਸਮਾਨ ਨੀਲ', 'ਆਕਾਸ਼ ਨੀਲ', 'ଇନ୍ଦ୍ରଧନୁ', 'ପ୍ରିଜିମ ଆଲୋକ', 'ପ୍ରିଜିମ୍ ଆଲୋକ', 'ପ୍ରିଜମ ଆଲୋକ', 'ଆକାଶ ନୀଳ'],
  // The solid shape called a prism has a model of its own; a trout and a team can also be a rainbow.
  not: ['volume', 'triangular', 'trout', 'pride', 'surface', 'blueprint'],
  name: 'Indradhanush', ask: 'Indradhanush mein saat rang kahan se aate hain?', file: '/models/prism.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS, parts: [
    { id: 'light', name: 'Suraj ki safed roshni', en: 'white sunlight', nodes: ['prism_white', 'drop_white', 'bow_light', 'sky_white'] },
    { id: 'glass', name: 'Kaanch ka prism', en: 'glass prism', nodes: ['prism_glass'] },
    { id: 'screen', name: 'Parda', en: 'screen', nodes: ['prism_screen'] },
    { id: 'drop', name: 'Baarish ki boond', en: 'raindrop', nodes: ['drop_ball', 'bow_drops'] },
    { id: 'bow', name: 'Indradhanush', en: 'rainbow', nodes: ['bow_arc'] },
    { id: 'child', name: 'Dekhne wala', en: 'the one who looks', nodes: ['bow_child', 'sky_child'] },
    { id: 'air', name: 'Hawa ke kan', en: 'particles of air', nodes: ['sky_air'] },
    { id: 'red', name: 'Laal', en: 'red', nodes: of('red') },
    { id: 'orange', name: 'Narangi', en: 'orange', nodes: of('orange') },
    { id: 'yellow', name: 'Peela', en: 'yellow', nodes: of('yellow') },
    { id: 'green', name: 'Hara', en: 'green', nodes: of('green') },
    { id: 'blue', name: 'Neela', en: 'blue', nodes: of('blue') },
    { id: 'indigo', name: 'Jamuni-neela (indigo)', en: 'indigo', nodes: of('indigo') },
    { id: 'violet', name: 'Baingani', en: 'violet', nodes: of('violet') },
  ],
  names: {
    hi: ['सूरज की सफ़ेद रोशनी', 'काँच का प्रिज़्म', 'पर्दा', 'बारिश की बूँद', 'इंद्रधनुष', 'देखने वाला', 'हवा के कण', 'लाल', 'नारंगी', 'पीला', 'हरा', 'आसमानी', 'नीला', 'बैंगनी'],
    bn: ['সূর্যের সাদা আলো', 'কাচের প্রিজম', 'পর্দা', 'বৃষ্টির ফোঁটা', 'রামধনু', 'যে দেখছে', 'বাতাসের কণা', 'লাল', 'কমলা', 'হলুদ', 'সবুজ', 'আসমানি', 'নীল', 'বেগুনি'],
    ta: ['சூரியனின் வெள்ளை ஒளி', 'கண்ணாடி முப்பட்டகம்', 'திரை', 'மழைத்துளி', 'வானவில்', 'பார்ப்பவர்', 'காற்றுத் துகள்கள்', 'சிவப்பு', 'ஆரஞ்சு', 'மஞ்சள்', 'பச்சை', 'நீலம்', 'கருநீலம்', 'ஊதா'],
    te: ['సూర్యుని తెల్లని కాంతి', 'గాజు పట్టకం', 'తెర', 'వాన చినుకు', 'ఇంద్రధనస్సు', 'చూసేవారు', 'గాలి కణాలు', 'ఎరుపు', 'నారింజ', 'పసుపు', 'ఆకుపచ్చ', 'నీలం', 'ఇండిగో', 'ఊదా'],
    mr: ['सूर्याचा पांढरा प्रकाश', 'काचेचा प्रिझम', 'पडदा', 'पावसाचा थेंब', 'इंद्रधनुष्य', 'पाहणारा', 'हवेचे कण', 'तांबडा', 'नारिंगी', 'पिवळा', 'हिरवा', 'निळा', 'पारवा', 'जांभळा'],
    gu: ['સૂર્યનો સફેદ પ્રકાશ', 'કાચનો પ્રિઝમ', 'પડદો', 'વરસાદનું ટીપું', 'મેઘધનુષ્ય', 'જોનાર', 'હવાના કણો', 'લાલ', 'નારંગી', 'પીળો', 'લીલો', 'વાદળી', 'નીલો', 'જાંબલી'],
    kn: ['ಸೂರ್ಯನ ಬಿಳಿ ಬೆಳಕು', 'ಗಾಜಿನ ಪ್ರಿಸಂ', 'ಪರದೆ', 'ಮಳೆ ಹನಿ', 'ಕಾಮನಬಿಲ್ಲು', 'ನೋಡುವವರು', 'ಗಾಳಿಯ ಕಣಗಳು', 'ಕೆಂಪು', 'ಕಿತ್ತಳೆ', 'ಹಳದಿ', 'ಹಸಿರು', 'ನೀಲಿ', 'ಊದಾ ನೀಲಿ', 'ನೇರಳೆ'],
    ml: ['സൂര്യന്റെ വെളുത്ത പ്രകാശം', 'ചില്ലു പ്രിസം', 'സ്ക്രീൻ', 'മഴത്തുള്ളി', 'മഴവില്ല്', 'നോക്കുന്നയാൾ', 'വായുവിലെ കണങ്ങൾ', 'ചുവപ്പ്', 'ഓറഞ്ച്', 'മഞ്ഞ', 'പച്ച', 'നീല', 'കടുംനീല', 'വയലറ്റ്'],
    pa: ['ਸੂਰਜ ਦੀ ਚਿੱਟੀ ਰੌਸ਼ਨੀ', 'ਕੱਚ ਦਾ ਪ੍ਰਿਜ਼ਮ', 'ਪਰਦਾ', 'ਮੀਂਹ ਦੀ ਬੂੰਦ', 'ਸਤਰੰਗੀ ਪੀਂਘ', 'ਦੇਖਣ ਵਾਲਾ', 'ਹਵਾ ਦੇ ਕਣ', 'ਲਾਲ', 'ਸੰਤਰੀ', 'ਪੀਲਾ', 'ਹਰਾ', 'ਅਸਮਾਨੀ', 'ਨੀਲਾ', 'ਜਾਮਨੀ'],
    od: ['ସୂର୍ଯ୍ୟଙ୍କ ଧଳା ଆଲୋକ', 'କାଚ ପ୍ରିଜିମ୍', 'ପରଦା', 'ବର୍ଷା ଟୋପା', 'ଇନ୍ଦ୍ରଧନୁ', 'ଦେଖୁଥିବା ଲୋକ', 'ପବନର କଣିକା', 'ଲାଲ', 'କମଳା', 'ହଳଦିଆ', 'ସବୁଜ', 'ଆକାଶୀ', 'ନୀଳ', 'ବାଇଗଣୀ'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Four things, one at a time; move=go works in every one, and at move=0 everything stands still. White sunlight is a mixture of all colours. kind=prism: the white beam comes from the left and bends where it goes into the glass and again where it comes out. Each colour bends by another amount: red least, violet most. So they come out side by side and fall on the screen, from the top: red, orange, yellow, green, blue, indigo, violet. The prism does not colour the light, it only sorts what was there. kind=drop: a raindrop does the same. Light goes in near the top and bends, is thrown back once by the inner back wall, and bends again when it comes out below. Red comes out at about 42 degrees to the sunlight, violet at about 40 (the dashed line is level, like the sunlight). kind=bow: to see a rainbow you need the Sun behind you and rain in front. From each drop only one colour reaches your eye. Red leaves a drop more steeply downwards, so the drops that send red to you are the higher ones, at 42 degrees, and violet comes from lower ones, at 40: that is why red is on top of the bow, although red is the lowest ray that comes out of a single drop. All drops at the same angle round the line from the Sun through your head send the same colour: that makes it round, and each person sees a bow of their own. kind=sky: sunlight goes through the air. The tiny particles of air, nitrogen and oxygen, throw blue light about in all directions far more than red. So blue comes to your eye from every side of the sky, and the sky looks blue; what goes straight on is redder. In the morning and evening sunlight comes through much more air, most of the blue is gone, and the Sun looks red. Violet is thrown about even more, but sunlight has less of it and our eyes see it less well. Without air the sky is black, as on the Moon. Not true to life: the colours are spread much wider than they really are (in the prism about nine times), and the angles in bow and drop are drawn wider apart than 42 and 40 so that the colours can be told apart; real drops are millimetres small and the Sun is far away. The colours run into each other without borders; seven is an old way to count them. The beads only show the way: real light is far too fast to see. The model does NOT show the second, fainter bow, the light that goes out at the back of the drop, or colours put together to white again.',
  tries: ['Prism se roshni guzaro', 'Boond ke andar roshni kya karti hai?', 'Laal rang upar kyun hota hai?', 'Aasman neela kyun dikhta hai?'],
};
