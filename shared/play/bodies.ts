/** The library of 3D models. A model is kept here once and used in every lesson: a file in public/models and one entry below. */
import type { Lang } from '../languages.ts';
export interface Part { id: string; name: string; en: string; /** The model file's own names for it. */ nodes: string[] }
export interface Knob { id: string; label: string; min: number; max: number; value: number; unit: string; means: string; /** Only set when somebody asks: otherwise the model finds its own view. */ free?: boolean; /** Goes round: 270 is the same as -90. */ round?: boolean }
export interface Body { id: string; /** Words that a lesson about it has in it. */ words: string[]; /** Beginnings of such words, for languages that add endings to them. */ stems: string[]; /** Parts that can only be seen when it is open. */ inside: string[]; name: string; ask: string; file: string; credit: string; source: string; licence: string; parts: Part[]; /** What the parts are called in every other language, in the order of `parts`. */ names: Record<Exclude<Lang, 'en' | 'hinglish'>, string[]>; knobs: Knob[]; facts: string; tries: string[] }

/** Every model can be turned to an exact angle. */
const TURNS: Knob[] = [
  { id: 'turn', label: 'Ghumao', min: -180, max: 180, value: 0, unit: '°', free: true, round: true, means: "the side it is looked at from, in degrees: 0 is the front, 90 the body's own left side, 180 the back, -90 its right side. Set it only for a wish about the side or the angle; otherwise the lit part is turned to the learner by itself" },
  { id: 'tilt', label: 'Jhukao', min: -80, max: 80, value: 0, unit: '°', free: true, means: 'how high it is looked at from, in degrees: 80 is from above, 0 level, -80 from below. Set it only for such a wish' },
];

export const HEART: Body = {
  id: 'heart', words: ['heart', 'hearts', 'heartbeat', 'cardiac', 'ventricle', 'ventricles', 'atrium', 'atria', 'dil', 'dhadkan', 'दिल', 'धड़कन', 'हार्ट', 'হার্ট', 'ஹார்ட்', 'హార్ట్', 'હાર્ટ', 'ಹಾರ್ಟ್', 'ഹാർട്ട്', 'ਦਿਲ', 'ਹਾਰਟ', 'ହାର୍ଟ'], stems: ['हृदय', 'হৃদ', 'হৃৎ', 'இதய', 'గుండె', 'హృదయ', 'હૃદય', 'ಹೃದಯ', 'ഹൃദയ', 'ହୃଦ'], inside: ['septum', 'tricuspid', 'pulmonary', 'mitral', 'aortic', 'papillary'], name: 'Dil', ask: 'Dil khoon ko ek hi taraf kaise dhakelta hai?', file: '/models/heart.glb',
  credit: 'Human Reference Atlas, heart-female v1.3', source: 'https://humanatlas.io/3d-reference-library', licence: 'CC BY 4.0, rang aur harkat humne jodi',
  parts: [
    { id: 'ra', name: 'Right atrium', en: 'right atrium', nodes: ['VH_F_right_cardiac_atrium'] },
    { id: 'rv', name: 'Right ventricle', en: 'right ventricle', nodes: ['VH_F_right_ventricle'] },
    { id: 'la', name: 'Left atrium', en: 'left atrium', nodes: ['VH_F_left_cardiac_atrium'] },
    { id: 'lv', name: 'Left ventricle', en: 'left ventricle', nodes: ['VH_F_left_ventricle'] },
    { id: 'septum', name: 'Beech ki deewar', en: 'interventricular septum', nodes: ['VH_F_interventricular_septum'] },
    { id: 'tricuspid', name: 'Tricuspid valve', en: 'tricuspid valve', nodes: ['VH_F_tricuspid_valve'] },
    { id: 'pulmonary', name: 'Pulmonary valve', en: 'pulmonary valve', nodes: ['VH_F_pulmonary_valve'] },
    { id: 'mitral', name: 'Mitral valve', en: 'mitral valve', nodes: ['VH_F_mitral_valve'] },
    { id: 'aortic', name: 'Aortic valve', en: 'aortic valve', nodes: ['VH_F_aortic_valve'] },
    { id: 'papillary', name: 'Papillary muscles', en: 'papillary muscles', nodes: ['VH_F_papillary_muscle_of_heart_ant', 'VH_F_papillary_muscle_of_heart_antlat', 'VH_F_papillary_muscle_of_heart_med', 'VH_F_papillary_muscle_of_heart_pos', 'VH_F_papillary_muscle_of_heart_posmed'] },
  ],
  names: {
    hi: ['दायाँ एट्रियम', 'दायाँ वेंट्रिकल', 'बायाँ एट्रियम', 'बायाँ वेंट्रिकल', 'बीच की दीवार', 'ट्राइकस्पिड वाल्व', 'पल्मोनरी वाल्व', 'माइट्रल वाल्व', 'एओर्टिक वाल्व', 'पैपिलरी मांसपेशियाँ'],
    bn: ['ডান অ্যাট্রিয়াম', 'ডান ভেন্ট্রিকল', 'বাঁ অ্যাট্রিয়াম', 'বাঁ ভেন্ট্রিকল', 'মাঝের দেয়াল', 'ট্রাইকাসপিড ভালভ', 'পালমোনারি ভালভ', 'মাইট্রাল ভালভ', 'অ্যাওর্টিক ভালভ', 'প্যাপিলারি পেশি'],
    ta: ['வலது ஏட்ரியம்', 'வலது வென்ட்ரிக்கிள்', 'இடது ஏட்ரியம்', 'இடது வென்ட்ரிக்கிள்', 'நடுச் சுவர்', 'ட்ரைகஸ்பிட் வால்வு', 'பல்மனரி வால்வு', 'மிட்ரல் வால்வு', 'அயோர்டிக் வால்வு', 'பாப்பில்லரி தசைகள்'],
    te: ['కుడి ఏట్రియం', 'కుడి వెంట్రికల్', 'ఎడమ ఏట్రియం', 'ఎడమ వెంట్రికల్', 'మధ్య గోడ', 'ట్రైకస్పిడ్ వాల్వ్', 'పల్మనరీ వాల్వ్', 'మైట్రల్ వాల్వ్', 'అయోర్టిక్ వాల్వ్', 'పాపిల్లరీ కండరాలు'],
    mr: ['उजवं एट्रियम', 'उजवं व्हेंट्रिकल', 'डावं एट्रियम', 'डावं व्हेंट्रिकल', 'मधली भिंत', 'ट्रायकस्पिड व्हॉल्व्ह', 'पल्मोनरी व्हॉल्व्ह', 'मायट्रल व्हॉल्व्ह', 'एओर्टिक व्हॉल्व्ह', 'पॅपिलरी स्नायू'],
    gu: ['જમણું એટ્રિયમ', 'જમણું વેન્ટ્રિકલ', 'ડાબું એટ્રિયમ', 'ડાબું વેન્ટ્રિકલ', 'વચ્ચેની દીવાલ', 'ટ્રાઇકસ્પિડ વાલ્વ', 'પલ્મોનરી વાલ્વ', 'માઇટ્રલ વાલ્વ', 'એઓર્ટિક વાલ્વ', 'પેપિલરી સ્નાયુઓ'],
    kn: ['ಬಲ ಏಟ್ರಿಯಂ', 'ಬಲ ವೆಂಟ್ರಿಕಲ್', 'ಎಡ ಏಟ್ರಿಯಂ', 'ಎಡ ವೆಂಟ್ರಿಕಲ್', 'ಮಧ್ಯದ ಗೋಡೆ', 'ಟ್ರೈಕಸ್ಪಿಡ್ ವಾಲ್ವ್', 'ಪಲ್ಮನರಿ ವಾಲ್ವ್', 'ಮೈಟ್ರಲ್ ವಾಲ್ವ್', 'ಅಯೋರ್ಟಿಕ್ ವಾಲ್ವ್', 'ಪ್ಯಾಪಿಲರಿ ಸ್ನಾಯುಗಳು'],
    ml: ['വലത് ഏട്രിയം', 'വലത് വെൻട്രിക്കിൾ', 'ഇടത് ഏട്രിയം', 'ഇടത് വെൻട്രിക്കിൾ', 'നടുവിലെ ഭിത്തി', 'ട്രൈകസ്പിഡ് വാൽവ്', 'പൾമണറി വാൽവ്', 'മൈട്രൽ വാൽവ്', 'അയോർട്ടിക് വാൽവ്', 'പാപ്പിലറി പേശികൾ'],
    pa: ['ਸੱਜਾ ਐਟ੍ਰੀਅਮ', 'ਸੱਜਾ ਵੈਂਟ੍ਰੀਕਲ', 'ਖੱਬਾ ਐਟ੍ਰੀਅਮ', 'ਖੱਬਾ ਵੈਂਟ੍ਰੀਕਲ', 'ਵਿਚਕਾਰਲੀ ਕੰਧ', 'ਟ੍ਰਾਈਕਸਪਿਡ ਵਾਲਵ', 'ਪਲਮਨਰੀ ਵਾਲਵ', 'ਮਾਈਟ੍ਰਲ ਵਾਲਵ', 'ਏਓਰਟਿਕ ਵਾਲਵ', 'ਪੈਪਿਲਰੀ ਮਾਸਪੇਸ਼ੀਆਂ'],
    od: ['ଡାହାଣ ଆଟ୍ରିଅମ୍', 'ଡାହାଣ ଭେଣ୍ଟ୍ରିକଲ୍', 'ବାମ ଆଟ୍ରିଅମ୍', 'ବାମ ଭେଣ୍ଟ୍ରିକଲ୍', 'ମଝି କାନ୍ଥ', 'ଟ୍ରାଇକସ୍ପିଡ୍ ଭଲ୍ଭ', 'ପଲ୍ମୋନାରୀ ଭଲ୍ଭ', 'ମାଇଟ୍ରାଲ୍ ଭଲ୍ଭ', 'ଏଓର୍ଟିକ୍ ଭଲ୍ଭ', 'ପାପିଲାରୀ ମାଂସପେଶୀ'],
  },
  knobs: [
    { id: 'beat', label: 'Dhadkan', min: 40, max: 190, value: 72, unit: '/min', means: 'heartbeats a minute: about 60 asleep, 72 at rest, 110 walking fast, 160 running hard' },
    { id: 'open', label: 'Andar dekho', min: 0, max: 100, value: 0, unit: '%', means: 'how far the front is cut away: 0 is the whole heart from outside, 100 shows the inside, with the blood moving through it' },
    { id: 'speed', label: 'Raftaar', min: 10, max: 100, value: 100, unit: '%', means: 'speed of time: 100 is real, 20 is slow motion, best to see valves open and shut' },
    ...TURNS,
  ],
  facts: 'Blue dots are blood with little oxygen: body, right atrium, tricuspid valve, right ventricle, pulmonary valve, lungs. Red dots are blood full of oxygen: lungs, left atrium, mitral valve, left ventricle, aortic valve, body. The atria squeeze first, then both ventricles together. The model has no large blood vessels and no coronary arteries: say so if asked to show them. One beat moves about 70 ml.',
  tries: ['Khoon ka poora raasta dikhao', 'Daudne par dil mein kya hota hai?', 'Valve ulta khoon kaise rokta hai?', 'Left side ki deewar moti kyun hai?'],
};
export const BODIES: Record<string, Body> = { heart: HEART };

/** The model a text is about, if the library has one. */
export const bodyFor = (text: string): Body | null => { const has = new Set(text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []); return Object.values(BODIES).find((b) => b.words.some((w) => has.has(w.normalize('NFC'))) || [...has].some((h) => b.stems.some((w) => h.startsWith(w.normalize('NFC'))))) ?? null; };
export const rest = (b: Body): Record<string, number> => Object.fromEntries(b.knobs.filter((k) => !k.free).map((k) => [k.id, k.value]));
export interface View { part: string; at: Record<string, number>; hide: string[] }
/** Each step's changes, added up, so every line knows by itself how the model is set.
 * A part inside is never lit in a shut model, a lit part is never hidden, a new heart rate is not shown in slow motion, and an angle stays until another part is lit. */
export function settle(b: Body, steps: Move[], from: View = { part: '', at: rest(b), hide: [] }): View[] {
  let { part, at, hide } = from;
  return steps.map((s) => {
    const sets = Object.fromEntries(s.set.map((x) => [x.id, x.to])), was = at.speed;
    at = { ...at }; if (s.part !== part || ['turn', 'tilt'].some((k) => k in sets)) { delete at.turn; delete at.tilt; }
    Object.assign(at, sets);
    if ('beat' in sets && at.speed === was && 'speed' in at) at.speed = 100;
    part = s.hide.includes(s.part) ? '' : s.part;
    hide = [...new Set([...hide.filter((p) => !s.back.includes(p)), ...s.hide])].filter((p) => p !== part);
    if (b.inside.includes(part) && at.open < 60 && !hide.length) at.open = 100;
    return { part, at, hide };
  });
}
/** What the learner sees a part called. */
export const nameOf = (b: Body, id: string, lang: Lang): string => { const i = b.parts.findIndex((p) => p.id === id); return i < 0 ? '' : lang === 'en' ? b.parts[i].en : lang === 'hinglish' ? b.parts[i].name : b.names[lang][i]; };
/** What a teacher needs to know to use the model. */
export const sheet = (b: Body, lang: Lang = 'en') => `PARTS (each one can also be hidden, to see what is behind it, and brought back)\n${b.parts.map((p) => `${p.id}: ${p.en}${lang === 'en' ? '' : `, on the screen "${nameOf(b, p.id, lang)}"`}`).join('\n')}\n${lang === 'en' ? '' : 'When you speak of a part, call it what the screen calls it.\n'}KNOBS\n${b.knobs.map((k) => `${k.id}: ${k.min} to ${k.max}. ${k.means}`).join('\n')}\nFACTS\n${b.facts}`;
/** One line's view, as a lesson writer notes it: "mitral open=100 speed=25 hide=rv". */
export function note(b: Body, text: string): Move {
  const pairs = [...text.toLowerCase().matchAll(/([a-z]+)\s*=\s*([a-z]+(?:\s*,\s*[a-z]+)*|-?[\d.]+)/g)], list = (k: string) => pairs.filter((m) => m[1] === k).flatMap((m) => m[2].split(/\s*,\s*/));
  let words = text.toLowerCase(); for (const m of pairs) words = words.replace(m[0], ' ');
  return known(b, { part: (words.match(/[a-z]+/g) ?? []).find((w) => b.parts.some((p) => p.id === w)), set: pairs.map((m) => ({ id: m[1], to: Number(m[2]) })), hide: list('hide'), back: list('back') });
}

/** What the learner sees from here on. `back` brings hidden parts back; 'all' is every part. */
export interface Move { part: string; set: { id: string; to: number }[]; hide: string[]; back: string[] }
/** One moment of an answer: what is said, and what the learner sees while it is said. */
export interface Beat extends Move { say: string }
/** Keeps to what the model has: known parts, known knobs, values within their range. */
function known(b: Body, s: any): Move {
  const set = (Array.isArray(s?.set) ? s.set : []).flatMap((x: any) => { const k = b.knobs.find((k) => k.id === x?.id), n = Number(x?.to), to = k?.round ? ((((n + 180) % 360) + 360) % 360) - 180 : n; return k && Number.isFinite(to) ? [{ id: k.id, to: Math.min(k.max, Math.max(k.min, to)) }] : []; });
  const ids = b.parts.map((p) => p.id), some = (x: unknown): string[] => (Array.isArray(x) ? ids.filter((i) => x.includes(i)) : []);
  return { part: ids.includes(s?.part) ? s.part : '', set, hide: some(s?.hide), back: Array.isArray(s?.back) && s.back.includes('all') ? ids : some(s?.back) };
}
export const tidy = (b: Body, steps: unknown): Beat[] => (Array.isArray(steps) ? steps : []).slice(0, 6).flatMap((s: any) => { const say = String(s?.say ?? '').trim(); return say ? [{ say, ...known(b, s) }] : []; });
