/** Every language the tutor can teach in. `roman` means captions use Latin letters. */
export const LANGUAGES = [
  { id: 'hinglish', name: 'Hinglish', say: 'Hinglish: casual Hindi mixed with common English words, the way a friendly Indian tutor talks', tts: 'hi-IN', stt: 'hi-IN', sttMode: 'translit', roman: true, script: 'Devanagari' },
  { id: 'en', name: 'English', say: 'simple Indian English', tts: 'en-IN', stt: 'en-IN', sttMode: 'transcribe', roman: false, script: 'Latin' },
  { id: 'hi', name: 'हिन्दी', say: 'simple spoken Hindi', tts: 'hi-IN', stt: 'hi-IN', sttMode: 'codemix', roman: false, script: 'Devanagari' },
  { id: 'bn', name: 'বাংলা', say: 'simple spoken Bengali', tts: 'bn-IN', stt: 'bn-IN', sttMode: 'codemix', roman: false, script: 'Bengali' },
  { id: 'ta', name: 'தமிழ்', say: 'simple spoken Tamil', tts: 'ta-IN', stt: 'ta-IN', sttMode: 'codemix', roman: false, script: 'Tamil' },
  { id: 'te', name: 'తెలుగు', say: 'simple spoken Telugu', tts: 'te-IN', stt: 'te-IN', sttMode: 'codemix', roman: false, script: 'Telugu' },
  { id: 'mr', name: 'मराठी', say: 'simple spoken Marathi', tts: 'mr-IN', stt: 'mr-IN', sttMode: 'codemix', roman: false, script: 'Devanagari' },
  { id: 'gu', name: 'ગુજરાતી', say: 'simple spoken Gujarati', tts: 'gu-IN', stt: 'gu-IN', sttMode: 'codemix', roman: false, script: 'Gujarati' },
  { id: 'kn', name: 'ಕನ್ನಡ', say: 'simple spoken Kannada', tts: 'kn-IN', stt: 'kn-IN', sttMode: 'codemix', roman: false, script: 'Kannada' },
  { id: 'ml', name: 'മലയാളം', say: 'simple spoken Malayalam', tts: 'ml-IN', stt: 'ml-IN', sttMode: 'codemix', roman: false, script: 'Malayalam' },
  { id: 'pa', name: 'ਪੰਜਾਬੀ', say: 'simple spoken Punjabi', tts: 'pa-IN', stt: 'pa-IN', sttMode: 'codemix', roman: false, script: 'Gurmukhi' },
  { id: 'od', name: 'ଓଡ଼ିଆ', say: 'simple spoken Odia', tts: 'od-IN', stt: 'or-IN', sttMode: 'codemix', roman: false, script: 'Oriya' },
] as const;

export type Lang = (typeof LANGUAGES)[number]['id'];
/** The language a line is written in, told by its letters, so one answer in another language is also spoken in it. */
export function spokenIn(text: string, lang: Lang): Lang {
  const own = language(lang).script, other = LANGUAGES.find((l) => l.script !== 'Latin' && l.script !== own && (l.script !== 'Devanagari' || own !== 'Devanagari') && new RegExp(`\\p{Script=${l.script}}{2}`, 'u').test(text));
  if (other) return other.script === 'Devanagari' ? 'hi' : other.id;
  return own !== 'Latin' && /^[^\p{L}]*([a-z'’-]+[^\p{L}]+){3}/iu.test(text) && !/[^\u0000-\u024F\u2000-\u206F\u20B9]/u.test(text) ? 'en' : lang;
}
export const language = (id: string) => LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];

const MARATHI = new Set('आहे आहेत आणि म्हणजे म्हणून नाही नाहीत पण मध्ये काय कसा कशी कसे आपण आपला आपली आपले तुम्ही तुला तुझा तुझी तुझे मला त्याचा त्याची त्याचे त्यांच्या त्यांच्यात त्याच्या तिथे इथे खूप फक्त झाला झाली झाले होतो होता येतो येते जाते करतो करते असतो असते असतात साठी सुद्धा चला बघा'.split(' '));
const HINDI = new Set('है हैं हूँ और नहीं में का की के को से यह ये वह वो क्या क्यों लेकिन पर भी तो यानी यहाँ वहाँ आप तुम हम अपना अपनी अपने था थी थे गया गई रहा रही रहे होता सबसे इसे उसे'.split(' '));
/** Whether a line is in another language than the lesson. Hindi and Marathi share their letters, so those two are told apart by their most common words. */
export function strayed(text: string, lang: Lang): boolean {
  const own = language(lang).script;
  if (own !== 'Devanagari') return own !== 'Latin' && !new RegExp(`\\p{Script=${own}}`, 'u').test(text) && spokenIn(text, lang) !== lang && spokenIn(text, lang) !== 'en';
  const words = text.split(/[^\p{L}\p{M}]+/u), mr = words.filter((w) => MARATHI.has(w)).length, hi = words.filter((w) => HINDI.has(w)).length;
  return lang === 'mr' ? hi > mr : mr > hi;
}
