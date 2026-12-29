import { SPEED, TURNS, ZOOM, type Body } from '../card.ts';

export const ATOM: Body = {
  id: 'atom', near: 0.3, glow: 0.3, inside: [], view: [0.1, 0.15, 1], best: { innershell: { zoom: 100 }, outershell: { zoom: 100 }, electrons: { zoom: 100 } },
  words: ['atom', 'atoms', 'atomic', 'electron', 'electrons', 'proton', 'protons', 'neutron', 'neutrons', 'parmanu', 'paramanu', 'अणू', 'அணு', 'அணுவின்', 'அணுக்கள்', 'அணுவில்', 'ಪರಮಾಣು', 'ആറ്റം'],
  stems: ['परमाणु', 'इलेक्ट्रॉन', 'প্রোটন', 'পরমাণু', 'ইলেকট্রন', 'எலக்ட்ரான்', 'புரோட்டான்', 'పరమాణు', 'ఎలక్ట్రాన్', 'इलेक्ट्रॉन्स', 'પરમાણુ', 'ઇલેક્ટ્રોન', 'ಎಲೆಕ್ಟ್ರಾನ್', 'ആറ്റത്തി', 'ഇലക്ട്രോൺ', 'ਪਰਮਾਣੂ', 'ਇਲੈਕਟ੍ਰਾਨ', 'ପରମାଣୁ', 'ଇଲେକ୍ଟ୍ରନ', 'அணுவுக்குள்', 'அணுவிற்குள்', 'अणूच्या', 'अणूत', 'अणूमध', 'ಪರಮಾಣುವಿನ'],
  not: ['bomb', 'nuclear', 'weapon', 'microscope', 'बम', 'বোমা', 'குண்டு', 'బాంబు', 'अणुबॉम्ब', 'બોમ્બ', 'ಬಾಂಬ್', 'ബോംബ', 'ਬੰਬ', 'ବୋମା'],
  name: 'Parmanu', ask: 'Parmanu ke andar kya hota hai?', file: '/models/atom.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'protons', name: 'Proton', en: 'protons', nodes: ['protons'] },
    { id: 'neutrons', name: 'Neutron', en: 'neutrons', nodes: ['neutrons'] },
    { id: 'electrons', name: 'Electron', en: 'electrons', nodes: ['electrons'] },
    { id: 'innershell', name: 'Andar ka shell (K)', en: 'inner shell (K)', nodes: ['innershell'] },
    { id: 'outershell', name: 'Bahar ka shell (L)', en: 'outer shell (L)', nodes: ['outershell'] },
  ],
  names: {
    hi: ['प्रोटॉन', 'न्यूट्रॉन', 'इलेक्ट्रॉन', 'भीतरी कक्षा', 'बाहरी कक्षा'],
    bn: ['প্রোটন', 'নিউট্রন', 'ইলেকট্রন', 'ভিতরের কক্ষ', 'বাইরের কক্ষ'],
    ta: ['புரோட்டான்கள்', 'நியூட்ரான்கள்', 'எலக்ட்ரான்கள்', 'உள் கூடு', 'வெளிக் கூடு'],
    te: ['ప్రోటాన్లు', 'న్యూట్రాన్లు', 'ఎలక్ట్రాన్లు', 'లోపలి కక్ష్య', 'బయటి కక్ష్య'],
    mr: ['प्रोटॉन', 'न्यूट्रॉन', 'इलेक्ट्रॉन', 'आतील कवच', 'बाहेरील कवच'],
    gu: ['પ્રોટોન', 'ન્યુટ્રોન', 'ઇલેક્ટ્રોન', 'અંદરની કક્ષા', 'બહારની કક્ષા'],
    kn: ['ಪ್ರೋಟಾನ್‌ಗಳು', 'ನ್ಯೂಟ್ರಾನ್‌ಗಳು', 'ಎಲೆಕ್ಟ್ರಾನ್‌ಗಳು', 'ಒಳ ಕವಚ', 'ಹೊರ ಕವಚ'],
    ml: ['പ്രോട്ടോണുകൾ', 'ന്യൂട്രോണുകൾ', 'ഇലക്ട്രോണുകൾ', 'അകത്തെ ഷെൽ', 'പുറത്തെ ഷെൽ'],
    pa: ['ਪ੍ਰੋਟਾਨ', 'ਨਿਊਟ੍ਰਾਨ', 'ਇਲੈਕਟ੍ਰਾਨ', 'ਅੰਦਰਲਾ ਸ਼ੈੱਲ', 'ਬਾਹਰਲਾ ਸ਼ੈੱਲ'],
    od: ['ପ୍ରୋଟନ', 'ନ୍ୟୁଟ୍ରନ', 'ଇଲେକ୍ଟ୍ରନ', 'ଭିତର କକ୍ଷ', 'ବାହାର କକ୍ଷ'],
  },
  knobs: [SPEED, ...TURNS, ZOOM],
  facts: 'It is one atom of carbon, drawn as school books draw it. In the middle is the nucleus: 6 red protons (charge plus) and 6 grey neutrons (no charge). Around it are 6 blue electrons (charge minus): 2 on the inner shell (K) and 4 on the outer shell (L). The inner shell holds at most 2, the outer one here at most 8. The number of protons, the atomic number, decides which element it is: 6 is always carbon. As many electrons as protons make the atom neutral. Protons and neutrons together give the mass number, here 12. The 4 outer electrons are what carbon joins to other atoms with. An atom that loses or gains electrons is an ion; one with another number of neutrons is an isotope, such as carbon-14 with 8. NOT true to life, so say it when sizes or paths come up: the nucleus is about 20,000 to 100,000 times smaller than the atom: if the atom were a cricket stadium, the nucleus would be a small pea in its middle, and nearly all the rest is empty. Electrons are far smaller and lighter than protons, about 1,836 times lighter, and they do not really run on rings: they are somewhere in a cloud around the nucleus, and the shells are levels of energy. The model shows only carbon: for another element say how its numbers differ, and do not count its parts on the screen. Atoms joined together are in the model molecules.',
  tries: ['Electron ko dheere ghumao', 'Nucleus paas se dikhao', 'Atom ke beech mein kya hai?', 'Carbon mein kitne proton hote hain?'],
};
