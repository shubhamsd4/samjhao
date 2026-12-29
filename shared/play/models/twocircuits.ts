import { MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'on', file: 'On', en: 'both switches are shut: dim bulbs in series, bright ones in parallel', turn: 0, tilt: 5 },
  { id: 'out', file: 'Bulb out', en: 'one bulb is taken out of each circuit: in series all goes dark, in parallel the other one shines on', turn: 0, tilt: 5 },
];

export const TWOCIRCUITS: Body = {
  id: 'twocircuits', near: 0.5, glow: 0.3, inside: [], view: [0, 0.08, 1], best: { seriesbulbs: { zoom: 100 }, parallelbulbs: { zoom: 100 } },
  words: ['series parallel', 'series circuit', 'parallel circuit', 'series circuits', 'parallel circuits', 'series connection', 'parallel connection', 'two bulbs', 'do bulb', 'shrenikram', 'samantarkram', 'shreni kram', 'circuit home', 'circuits home', 'circuit ghar', 'series bulb', 'parallel bulb'],
  stems: ['श्रेणीक्रम', 'समांतरक्रम', 'समानांतर क्रम', 'श्रेणी समांतर', 'श्रेणी परिपथ', 'पार्श्वक्रम', 'সিরিজ প্যারালাল', 'শ্রেণি সমান্তরাল', 'শ্রেণী সমান্তরাল', 'தொடர் பக்க', 'தொடர் இணை', 'தொடர் சுற்று', 'శ్రేణి సమాంతర', 'एकसर समांतर', 'શ્રેણી સમાંતર', 'ಸರಣಿ ಸಮಾಂತರ', 'ശ്രേണി സമാന്തര', 'ਲੜੀ ਸਮਾਂਤਰ', 'ଶ୍ରେଣୀ ସମାନ୍ତର', 'सीरीज पैरेलल', 'सीरीज़ पैरेलल', 'सर्किट घर', 'ശ്രേണീ സമാന്തര', 'ਲੜੀਵਾਰ ਸਰਕਟ', 'ਲੜੀਵਾਰ ਸਮਾਂਤਰ', 'ਸਰਕਟ ਘਰ', 'ସିରିଜ ପାରାଲାଲ', 'सीरीज बल्ब', 'पैरेलल बल्ब', 'श्रेणी बल्ब', 'সিরিজ বাল্ব', 'শ্রেণি বাল্ব', 'தொடர் பல்பு', 'శ్రేణి బల్బ్', 'एकसर बल्ब', 'શ્રેણી બલ્બ', 'ಸರಣಿ ಬಲ್ಬ್', 'ശ്രേണീ ബൾബ്', 'ਲੜੀਵਾਰ ਬਲਬ', 'ସିରିଜ ବଲ୍ବ'],
  not: ['taylor', 'fourier', 'netflix', 'lines', 'integrated'],
  name: 'Series aur parallel', ask: 'Series aur parallel mein kya farak hai?', file: '/models/twocircuits.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'seriesbulbs', name: 'Series ke bulb', en: 'bulbs in series', nodes: ['seriesbulbs'] },
    { id: 'parallelbulbs', name: 'Parallel ke bulb', en: 'bulbs in parallel', nodes: ['parallelbulbs'] },
    { id: 'cells', name: 'Cell', en: 'cells', nodes: ['cells'] },
    { id: 'switches', name: 'Switch', en: 'switches', nodes: ['switches'] },
    { id: 'wires', name: 'Taar', en: 'wires', nodes: ['wires'] },
    { id: 'electrons', name: 'Electron', en: 'electrons', nodes: ['electrons'] },
  ],
  names: {
    hi: ['श्रेणीक्रम के बल्ब', 'समांतर क्रम के बल्ब', 'सेल', 'स्विच', 'तार', 'इलेक्ट्रॉन'],
    bn: ['শ্রেণি সমবায়ের বাল্ব', 'সমান্তরাল সমবায়ের বাল্ব', 'কোষ', 'সুইচ', 'তার', 'ইলেকট্রন'],
    ta: ['தொடர் இணைப்பு பல்புகள்', 'பக்க இணைப்பு பல்புகள்', 'மின்கலங்கள்', 'சுவிட்சுகள்', 'கம்பிகள்', 'எலக்ட்ரான்கள்'],
    te: ['శ్రేణి సంధానం బల్బులు', 'సమాంతర సంధానం బల్బులు', 'ఘటాలు', 'స్విచ్‌లు', 'తీగలు', 'ఎలక్ట్రాన్లు'],
    mr: ['एकसर जोडणीचे बल्ब', 'समांतर जोडणीचे बल्ब', 'विद्युत घट', 'स्विच', 'तारा', 'इलेक्ट्रॉन'],
    gu: ['શ્રેણી જોડાણના બલ્બ', 'સમાંતર જોડાણના બલ્બ', 'કોષ', 'સ્વિચ', 'તાર', 'ઇલેક્ટ્રોન'],
    kn: ['ಸರಣಿ ಜೋಡಣೆಯ ಬಲ್ಬ್‌ಗಳು', 'ಸಮಾಂತರ ಜೋಡಣೆಯ ಬಲ್ಬ್‌ಗಳು', 'ವಿದ್ಯುತ್ ಕೋಶಗಳು', 'ಸ್ವಿಚ್‌ಗಳು', 'ತಂತಿಗಳು', 'ಎಲೆಕ್ಟ್ರಾನ್‌ಗಳು'],
    ml: ['ശ്രേണി ബന്ധനത്തിലെ ബൾബുകൾ', 'സമാന്തര ബന്ധനത്തിലെ ബൾബുകൾ', 'സെല്ലുകൾ', 'സ്വിച്ചുകൾ', 'വയറുകൾ', 'ഇലക്ട്രോണുകൾ'],
    pa: ['ਲੜੀਬੱਧ ਬਲਬ', 'ਸਮਾਂਤਰ ਬਲਬ', 'ਸੈੱਲ', 'ਸਵਿੱਚ', 'ਤਾਰਾਂ', 'ਇਲੈਕਟ੍ਰਾਨ'],
    od: ['ଶ୍ରେଣୀ ସଂଯୋଗର ବଲ୍ବ', 'ସମାନ୍ତର ସଂଯୋଗର ବଲ୍ବ', 'ସେଲ', 'ସୁଇଚ', 'ତାର', 'ଇଲେକ୍ଟ୍ରନ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, ...TURNS, ZOOM],
  facts: 'Two circuits side by side, each with one cell of the same kind, one switch and two bulbs of the same kind. Left: series, both bulbs in one single loop, one after the other. Right: parallel, each bulb in a path of its own from the cell and back. move=0: the switches are open and everything is dark. move=on: the switches are shut. In series the bulbs are dimmer, because they share the push (voltage) of the cell: each gets half of it. In parallel each bulb gets all of it, so both are as bright as one bulb alone. The electrons move more slowly on the left: the current there is half of what goes through one bulb on the right, and in the wires next to the right cell the currents of both bulbs add up, four times the current of the left circuit. So the cell on the right is flat sooner. move=out: one bulb of each circuit is taken out. In series the loop is broken and the other bulb goes dark too; in parallel the other bulb shines on as before. That is why the lamps, fans and sockets at home are in parallel: each works by itself and gets the full 230 volts. A chain of old festival lights in series goes dark when one lamp fails. The sums are exact for ideal bulbs whose resistance does not change; in real ones it changes a little with heat. Ask the learner what will happen before you take the bulb out. Electrons are drawn far larger and faster than they are, and are not used up in the bulb. The model has only these two circuits: no other number of bulbs or cells, no meters. What a circuit is, with one bulb, is in the model circuit. Never experiment with mains electricity, only with cells.',
  tries: ['Dono switch on karo', 'Ek bulb nikal do', 'Series mein bulb dheema kyun hai?', 'Ghar mein kaunsa circuit hota hai?'],
};
