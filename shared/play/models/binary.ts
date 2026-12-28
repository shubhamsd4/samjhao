import { MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'five', file: 'Five', en: 'how 5 is written: the lamps worth 4 and 1 go on, their values fly up and are added, 4 + 1 = 5, which is 00000101' },
  { id: 'count', file: 'Count', en: 'counting up from 0 to 15' },
  { id: 'lettera', file: 'LetterA', en: 'the letter A: 64 + 1 = 65, and 65 stands for A, 01000001' },
  { id: 'letters', file: 'Letters', en: 'all capital letters from A to Z, one after another; with moment it stops at one letter, to spell a name' },
  { id: 'byte', file: 'Byte', en: 'the eight lamps go on one by one, counted below: 8 bits make one byte, and all eight on is 255. The pink bracket grows with them' },
];

export const BINARY: Body = {
  id: 'binary', near: 1, inside: [], view: [0.1, 0.12, 1], best: { letter: { move: 4 } }, glow: { letter: 0.5, lamps: 0.6 },
  words: ['binary', 'byte', 'bytes', 'bits bytes', 'bits computer', 'bit computer', '0 1', '0 1ରେ', '0 1తోనే', '0 1తో', '0 1లతో', '0s 1s', 'zeros ones', 'zero one computer', 'dvi aadhaari', 'बिट', 'बाइट', 'বিট বাইট', 'বাইট', 'பிட்', 'பைட்', 'బిట్', 'బైట్', 'બિટ', 'બાઇટ', 'ಬಿಟ್', 'ಬೈಟ್', 'ബിറ്റ്', 'ബൈറ്റ്', 'ਬਿੱਟ', 'ਬਾਈਟ', 'ବିଟ', 'ବାଇଟ', 'ବିଟ୍', 'ବାଇଟ୍'],
  stems: ['बाइनरी', 'बायनरी', 'द्विआधारी', 'द्विमान', 'বাইনারি', 'দ্বিমিক', 'பைனரி', 'இருமம்', 'இரும எண்', 'బైనరీ', 'ద్విసంఖ్యా', 'બાઇનરી', 'દ્વિઅંકી', 'ಬೈನರಿ', 'ದ್ವಿಮಾನ', 'ബൈനറി', 'ദ്വയാങ്ക', 'ਬਾਈਨਰੀ', 'ਬਾਇਨਰੀ', 'ବାଇନାରି', 'ଦ୍ୱିମିକ'],
  not: ['fission', 'stars', 'probability', 'cricket', 'सांख्यिकी', 'प्रायिकता'],
  name: '0 aur 1 (binary)', ask: 'Computer sirf 0 aur 1 se sab kuch kaise karta hai?', file: '/models/binary.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  clips: CLIPS,
  parts: [
    { id: 'lamps', name: 'Aath bulb (on, off)', en: 'eight lamps (on, off)', nodes: ['lamps'] },
    { id: 'digits', name: '0 aur 1', en: '0 and 1', nodes: ['digits'] },
    { id: 'values', name: 'Har jagah ki keemat', en: 'place values', nodes: ['values'] },
    { id: 'number', name: 'Jodkar bani sankhya', en: 'the number they add up to', nodes: ['number'] },
    { id: 'letter', name: 'Akshar', en: 'the letter', nodes: ['letter'] },
    { id: 'bit', name: 'Ek bit', en: 'one bit', nodes: ['bit'] },
    { id: 'byte', name: 'Ek byte (8 bit)', en: 'one byte (8 bits)', nodes: ['byte'] },
  ],
  names: {
    hi: ['आठ बल्ब', '0 और 1', 'स्थानीय मान', 'जोड़कर बनी संख्या', 'अक्षर', 'एक बिट', 'एक बाइट (8 बिट)'],
    bn: ['আটটি বাতি', '0 আর 1', 'স্থানীয় মান', 'যোগ করে পাওয়া সংখ্যা', 'অক্ষর', 'এক বিট', 'এক বাইট (8 বিট)'],
    ta: ['எட்டு விளக்குகள்', '0-ம் 1-ம்', 'இட மதிப்பு', 'கூட்டி வந்த எண்', 'எழுத்து', 'ஒரு பிட்', 'ஒரு பைட் (8 பிட்)'],
    te: ['ఎనిమిది దీపాలు', '0, 1', 'స్థాన విలువలు', 'కలిపితే వచ్చే సంఖ్య', 'అక్షరం', 'ఒక బిట్', 'ఒక బైట్ (8 బిట్లు)'],
    mr: ['आठ दिवे', '0 आणि 1', 'स्थानिक किंमत', 'बेरजेने आलेली संख्या', 'अक्षर', 'एक बिट', 'एक बाइट (8 बिट)'],
    gu: ['આઠ દીવા', '0 અને 1', 'સ્થાન કિંમત', 'સરવાળાથી બનેલી સંખ્યા', 'અક્ષર', 'એક બિટ', 'એક બાઇટ (8 બિટ)'],
    kn: ['ಎಂಟು ದೀಪಗಳು', '0 ಮತ್ತು 1', 'ಸ್ಥಾನ ಬೆಲೆ', 'ಕೂಡಿ ಬಂದ ಸಂಖ್ಯೆ', 'ಅಕ್ಷರ', 'ಒಂದು ಬಿಟ್', 'ಒಂದು ಬೈಟ್ (8 ಬಿಟ್)'],
    ml: ['എട്ട് വിളക്കുകൾ', '0-ഉം 1-ഉം', 'സ്ഥാനവില', 'കൂട്ടിക്കിട്ടുന്ന സംഖ്യ', 'അക്ഷരം', 'ഒരു ബിറ്റ്', 'ഒരു ബൈറ്റ് (8 ബിറ്റ്)'],
    pa: ['ਅੱਠ ਬਲਬ', '0 ਅਤੇ 1', 'ਸਥਾਨਕ ਮੁੱਲ', 'ਜੋੜ ਕੇ ਬਣੀ ਸੰਖਿਆ', 'ਅੱਖਰ', 'ਇੱਕ ਬਿੱਟ', 'ਇੱਕ ਬਾਈਟ (8 ਬਿੱਟ)'],
    od: ['ଆଠଟି ବତୀ', '0 ଆଉ 1', 'ସ୍ଥାନୀୟ ମାନ', 'ମିଶାଇ ମିଳିଥିବା ସଂଖ୍ୟା', 'ଅକ୍ଷର', 'ଏକ ବିଟ୍', 'ଏକ ବାଇଟ୍ (8 ବିଟ୍)'],
  },
  knobs: [MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Eight lamps in a row. A lamp that is on means 1, a lamp that is off means 0, and the tile below it says so. Below that stands what each place is worth: from the right 1, 2, 4, 8, 16, 32, 64, 128, each twice the one before, as our usual places are worth 1, 10, 100. The values of the lit lamps, which turn yellow, are added, and the left screen shows the sum. At rest it shows 5: 00000101, because 4 + 1 = 5. One lamp is one bit (green frame on the left, with a 1 above it), all eight together are one byte (pink bracket below, with an 8). With 8 bits there are 256 different patterns, for the numbers 0 to 255. A computer has no lamps: it has billions of tiny switches, transistors, that let current through or not. On and off are easy to tell apart, so it makes few mistakes. Everything else is agreed: a number can stand for a letter, for how bright a point of a picture is, or for how loud a sound is at one moment. The right screen shows the letter; it is dark until move=lettera or move=letters. In the usual table (ASCII) A is 65, B is 66 and so on to Z, 90. TO WRITE A NAME: move=letters speed=0 and moment for each letter, one line for each letter, in capital letters of English. Each letter with its bits and, in brackets, its moment: A 01000001 (1.9) B 01000010 (5.8) C 01000011 (9.6) D 01000100 (13.5) E 01000101 (17.3) F 01000110 (21.2) G 01000111 (25.0) H 01001000 (28.8) I 01001001 (32.7) J 01001010 (36.5) K 01001011 (40.4) L 01001100 (44.2) M 01001101 (48.1) N 01001110 (51.9) O 01001111 (55.8) P 01010000 (59.6) Q 01010001 (63.5) R 01010010 (67.3) S 01010011 (71.2) T 01010100 (75.0) U 01010101 (78.8) V 01010110 (82.7) W 01010111 (86.5) X 01011000 (90.4) Y 01011001 (94.2) Z 01011010 (98.1). Small letters are 32 more: a is 97. Letters of Indian languages have numbers too, in a larger table (Unicode), and need more than one byte; the model does not show them. TO SHOW ONE NUMBER from 0 to 15: move=count speed=0 and moment: 0 at 3.1, 1 at 9.4, 2 at 15.6, 3 at 21.9, 4 at 28.1, 5 at 34.4, 6 at 40.6, 7 at 46.9, 8 at 53.1, 9 at 59.4, 10 at 65.6, 11 at 71.9, 12 at 78.1, 13 at 84.4, 14 at 90.6, 15 at 96.9. Larger numbers can only be told, not shown, except 65 to 90 with move=letters, and 255 at the end of move=byte. 1000 bytes are a kilobyte (some count 1024), a photo is a few million bytes. The model shows no sums, no pictures and no sound made of bits.',
  tries: ['5 ko binary mein likho', 'Mera naam 0 aur 1 mein likho', '0 se 15 tak gino', 'Bit aur byte kya hai?'],
};
