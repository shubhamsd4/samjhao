import { MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [{ id: 'on', file: 'On', en: 'the switch is shut: electrons go round and the bulb shines', turn: 0, tilt: 6 }];

export const CIRCUIT: Body = {
  id: 'circuit', near: 0.4, glow: 0.35, inside: [], view: [0, 0.1, 1],
  words: ['circuit', 'circuits', 'electric current', 'bijli circuit', 'bijli bulb', 'bulb switch', 'bulb battery', 'battery bulb', 'vidyut paripath', 'vidyut dhara', 'paripath', 'bulb jalta', 'bulb glow', 'bulb glows', 'bulb light', 'bulb kaise', 'electrons way go', 'electrons way flow', 'electrons direction flow', 'electron kidhar'],
  stems: ['परिपथ', 'सर्किट', 'विद्युत धारा', 'बिजली धारा', 'বর্তনী', 'তড়িৎ প্রবাহ', 'বিদ্যুৎ প্রবাহ', 'மின்சுற்று', 'மின்னோட்ட', 'విద్యుత్ వలయ', 'విద్యుత్ ప్రవాహ', 'विद्युत परिपथ', 'विद्युतधारा', 'વિદ્યુત પરિપથ', 'વિદ્યુત પ્રવાહ', 'ವಿದ್ಯುತ್ ಮಂಡಲ', 'ವಿದ್ಯುತ್ ಪ್ರವಾಹ', 'സർക്യൂട്ട', 'വൈദ്യുത പ്രവാഹ', 'ਸਰਕਟ', 'ਬਿਜਲੀ ਧਾਰਾ', 'ବିଦ୍ୟୁତ ପରିପଥ', 'ବିଦ୍ୟୁତ୍ ପରିପଥ', 'ବିଦ୍ୟୁତ ସ୍ରୋତ', 'ବିଦ୍ୟୁତ୍ ସ୍ରୋତ', 'बल्ब जल', 'बल्ब पेट', 'बल्ब कसा', 'বাল্ব জ্বল', 'பல்பு எரி', 'பல்ப் எரி', 'బల్బ్ వెలు', 'బల్బు వెలు', 'બલ્બ ચાલુ', 'બલ્બ પ્રકાશ', 'બલ્બ સળગ', 'ಬಲ್ಬ್ ಉರಿ', 'ಬಲ್ಬ್ ಬೆಳಗ', 'ബൾബ് കത്തു', 'ബൾബ് പ്രകാശ', 'ਬਲਬ ਜਗ', 'ବଲ୍ବ ଜଳ', 'इलेक्ट्रॉन तरफ', 'इलेक्ट्रॉन दिश', 'ইলেকট্রন দিক', 'எலக்ட்ரான் பக்க', 'எலக்ட்ரான் திசை', 'ఎలక్ట్రాన్ వైపు', 'ఎలక్ట్రాన్ దిశ', 'ઇલેક્ટ્રોન તરફ', 'ઇલેક્ટ્રોન દિશ', 'ಎಲೆಕ್ಟ್ರಾನ್ ಕಡೆ', 'ಎಲೆಕ್ಟ್ರಾನ್ ದಿಕ್ಕ', 'ഇലക്ട്രോൺ ദിശ', 'ਇਲੈਕਟ੍ਰਾਨ ਪਾਸੇ', 'ਇਲੈਕਟ੍ਰਾਨ ਦਿਸ਼', 'ଇଲେକ୍ଟ୍ରନ ଆଡ', 'ଇଲେକ୍ଟ୍ରନ ଦିଗ', 'বৈদ্যুতিক সার্কিট', 'વીજળી સર્કિટ', 'ବିଦ୍ୟୁତ ସର୍କିଟ'],
  not: ['integrated', 'court', 'racing', 'formula', 'buddhist'],
  name: 'Bijli ka circuit', ask: 'Bulb kaise jalta hai?', file: '/models/circuit.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'battery', name: 'Cell (battery)', en: 'cell (battery)', nodes: ['battery'] },
    { id: 'switch', name: 'Switch', en: 'switch', nodes: ['switch'] },
    { id: 'bulb', name: 'Bulb', en: 'bulb', nodes: ['bulb'] },
    { id: 'wire', name: 'Taar', en: 'wires', nodes: ['wire'] },
    { id: 'electrons', name: 'Electron', en: 'electrons', nodes: ['electrons'] },
  ],
  names: {
    hi: ['सेल', 'स्विच', 'बल्ब', 'तार', 'इलेक्ट्रॉन'],
    bn: ['কোষ', 'সুইচ', 'বাল্ব', 'তার', 'ইলেকট্রন'],
    ta: ['மின்கலம்', 'சுவிட்ச்', 'பல்பு', 'கம்பிகள்', 'எலக்ட்ரான்கள்'],
    te: ['ఘటం', 'స్విచ్', 'బల్బు', 'తీగలు', 'ఎలక్ట్రాన్లు'],
    mr: ['विद्युत घट', 'स्विच', 'बल्ब', 'तारा', 'इलेक्ट्रॉन'],
    gu: ['કોષ', 'સ્વિચ', 'બલ્બ', 'તાર', 'ઇલેક્ટ્રોન'],
    kn: ['ವಿದ್ಯುತ್ ಕೋಶ', 'ಸ್ವಿಚ್', 'ಬಲ್ಬ್', 'ತಂತಿಗಳು', 'ಎಲೆಕ್ಟ್ರಾನ್‌ಗಳು'],
    ml: ['സെൽ', 'സ്വിച്ച്', 'ബൾബ്', 'വയറുകൾ', 'ഇലക്ട്രോണുകൾ'],
    pa: ['ਸੈੱਲ', 'ਸਵਿੱਚ', 'ਬਲਬ', 'ਤਾਰਾਂ', 'ਇਲੈਕਟ੍ਰਾਨ'],
    od: ['ସେଲ', 'ସୁଇଚ', 'ବଲ୍ବ', 'ତାର', 'ଇଲେକ୍ଟ୍ରନ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, ...TURNS, ZOOM],
  facts: 'One cell, a switch and a bulb joined by wires. move=0: the switch is open, there is a gap, nothing flows and the bulb is dark. move=on: the switch is shut, the path is closed all the way round, and the bulb shines. Current flows only in a closed circuit: a gap anywhere, a broken wire, a fused bulb or an open switch, stops it everywhere at once. The blue balls are electrons. They were in the wire all the time, also when the switch is open; the cell only pushes them round. In the wires they go from the minus end of the cell (black, left) to its plus end (gold, with the cap, right). By an old agreement the direction of the current is drawn the other way, from plus to minus: both are right, say which one you mean. In the bulb they push through a very thin wire, the filament, which gets so hot that it glows. Electrons are NOT used up in the bulb: as many come out as go in; what the bulb takes is energy, and a cell is flat when its chemicals are used up. The bulb lights at once because all the electrons start to move together, although each one creeps along, less than a millimetre in a second. Shown far larger and faster than they are. Copper and other metals carry current well (conductors); plastic, rubber and dry wood hardly do (insulators). Mains electricity at home, 230 volts in India, can kill: experiment only with cells. The model has one bulb and one cell. Two bulbs, in series and in parallel, are in the model twocircuits; meters and resistors are in none.',
  tries: ['Switch on karo', 'Electron kidhar jaate hain?', 'Taar toot jaye toh kya hoga?', 'Kya bulb electron kha jaata hai?'],
};
