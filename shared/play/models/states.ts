import { MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'solid', file: 'Solid', en: 'a solid: the particles shake in their places', turn: 19, tilt: 12 },
  { id: 'liquid', file: 'Liquid', en: 'a liquid: they slide past each other at the bottom of the box', turn: 19, tilt: 12 },
  { id: 'gas', file: 'Gas', en: 'a gas: they fly about in the whole box', turn: 19, tilt: 12 },
];

export const STATES: Body = {
  id: 'states', near: 1, glow: 0.25, inside: [], view: [0.35, 0.22, 1],
  words: ['ice water steam', 'barf paani bhaap', 'barf pani bhaap', 'बर्फ पानी भाप', 'solid liquid', 'solids liquids', 'states matter', 'state matter', 'thos drav', 'thos taral', 'thos dravya', 'padarth avastha', 'padarth avasthayen', 'padarth avasthaen', 'matter particles'],
  stems: ['ठोस द्रव', 'ठोस तरल', 'पदार्थ अवस्था', 'কঠিন তরল', 'পদার্থ অবস্থা', 'பருப்பொரு நிலை', 'திண்ம திரவ', 'திட திரவ', 'திண்ம நீர்ம', 'ఘన ద్రవ', 'పదార్థ స్థితి', 'स्थायू द्रव', 'ઘન પ્રવાહી', 'પદાર્થ અવસ્થા', 'ಘನ ದ್ರವ', 'ವಸ್ತು ಸ್ಥಿತಿ', 'ഖര ദ്രാവക', 'ദ്രവ്യ അവസ്ഥ', 'ਠੋਸ ਤਰਲ', 'ਠੋਸ ਦ੍ਰਵ', 'ਪਦਾਰਥ ਅਵਸਥਾ', 'କଠିନ ତରଳ', 'ପଦାର୍ଥ ଅବସ୍ଥା', 'बर्फ पानी भाप', 'বরফ জল বাষ্প', 'বরফ পানি বাষ্প', 'ஐஸ் தண்ணி நீராவி', 'ஐஸ் தண்ணீர் நீராவி', 'பனிக்கட்டி நீர் நீராவி', 'మంచు నీళ్ల ఆవిరి', 'మంచు నీళ్లు ఆవిరి', 'మంచు నీరు ఆవిరి', 'మంచు కణా', 'बर्फ पाणी वाफ', 'બરફ પાણી વરાળ', 'ಐಸ್ ನೀರು ಆವಿ', 'ಮಂಜುಗಡ್ಡೆ ನೀರು ಆವಿ', 'ഐസ വെള്ള നീരാവി', 'ഐസ് വെള്ള നീരാവി', 'ਬਰਫ ਪਾਣੀ ਭਾਫ', 'ବରଫ ପାଣି ବାମ୍ଫ', 'ବରଫ ପାଣି ବାଷ୍ପ'],
  not: ['waste'],
  name: 'Thos, drav, gas', ask: 'Barf, paani aur bhaap mein kya farak hai?', file: '/models/states.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'particles', name: 'Kan (particles)', en: 'particles', nodes: ['particles'] },
    { id: 'box', name: 'Dibba', en: 'box', nodes: ['box'] },
  ],
  names: {
    hi: ['कण', 'डिब्बा'],
    bn: ['কণা', 'বাক্স'],
    ta: ['துகள்கள்', 'பெட்டி'],
    te: ['కణాలు', 'పెట్టె'],
    mr: ['कण', 'डबा'],
    gu: ['કણો', 'ડબ્બો'],
    kn: ['ಕಣಗಳು', 'ಪೆಟ್ಟಿಗೆ'],
    ml: ['കണങ്ങൾ', 'പെട്ടി'],
    pa: ['ਕਣ', 'ਡੱਬਾ'],
    od: ['କଣିକା', 'ବାକ୍ସ'],
  },
  clips: CLIPS, knobs: [MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'The same 48 particles in the same closed box, as a solid, a liquid or a gas. Solid (move=solid), such as ice: they sit close together in rows and only shake in their places, so a solid keeps its shape and its volume. Liquid (move=liquid), such as water: they are still close together but slide past each other, so a liquid flows and takes the shape of its vessel, but keeps its volume. Gas (move=gas), such as water vapour: they are far apart and fly about quickly in every direction, so a gas fills all of the box and can be pressed together. Heat makes particles move faster: ice melts at 0 degrees Celsius and water boils at 100, at sea level. It is the same matter all the time: when ice melts the particles do not change, and they do not grow or melt themselves; only how they move and how far apart they are. Between the particles there is nothing, not air. Shown simply: a real gas has its particles about ten times further apart than a liquid at normal pressure, there are far more of them, and they also hit each other. Ice is a special case: its particles have more room between them than in water, which is why ice floats; that is not shown. The model jumps from one state to the next: it does not show the melting itself.',
  tries: ['Barf ke kan dikhao', 'Ab ise gas bana do', 'Gas poore dibbe mein kyun phailti hai?', 'Paani behta kyun hai?'],
};
