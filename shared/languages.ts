/** Every language the tutor can teach in. `roman` means captions use Latin letters. */
export const LANGUAGES = [
  { id: 'hinglish', name: 'Hinglish', say: 'Hinglish: casual Hindi mixed with common English words, the way a friendly Indian tutor talks', tts: 'hi-IN', voice: 'ishita_hi_edtech', stt: 'hi-IN', sttMode: 'translit', roman: true, script: 'Devanagari' },
  { id: 'en', name: 'English', say: 'simple Indian English', tts: 'en-IN', voice: 'aparna_en_edtech', stt: 'en-IN', sttMode: 'transcribe', roman: false, script: 'Latin' },
  { id: 'hi', name: 'हिन्दी', say: 'simple spoken Hindi', tts: 'hi-IN', voice: 'ishita_hi_edtech', stt: 'hi-IN', sttMode: 'codemix', roman: false, script: 'Devanagari' },
  { id: 'bn', name: 'বাংলা', say: 'simple spoken Bengali', tts: 'bn-IN', voice: 'roopa_bn_conversational', stt: 'bn-IN', sttMode: 'codemix', roman: false, script: 'Bengali' },
  { id: 'ta', name: 'தமிழ்', say: 'simple spoken Tamil', tts: 'ta-IN', voice: 'meenakshi_ta_narration', stt: 'ta-IN', sttMode: 'codemix', roman: false, script: 'Tamil' },
  { id: 'te', name: 'తెలుగు', say: 'simple spoken Telugu', tts: 'te-IN', voice: 'lavanya_te_narration', stt: 'te-IN', sttMode: 'codemix', roman: false, script: 'Telugu' },
  { id: 'mr', name: 'मराठी', say: 'simple spoken Marathi', tts: 'mr-IN', voice: 'neha_mr_narration', stt: 'mr-IN', sttMode: 'codemix', roman: false, script: 'Devanagari' },
  { id: 'gu', name: 'ગુજરાતી', say: 'simple spoken Gujarati', tts: 'gu-IN', voice: 'pooja_gu_conversational', stt: 'gu-IN', sttMode: 'codemix', roman: false, script: 'Gujarati' },
  { id: 'kn', name: 'ಕನ್ನಡ', say: 'simple spoken Kannada', tts: 'kn-IN', voice: 'chaitra_kn_narration', stt: 'kn-IN', sttMode: 'codemix', roman: false, script: 'Kannada' },
  { id: 'ml', name: 'മലയാളം', say: 'simple spoken Malayalam', tts: 'ml-IN', voice: 'anagha_ml_companion', stt: 'ml-IN', sttMode: 'codemix', roman: false, script: 'Malayalam' },
  { id: 'pa', name: 'ਪੰਜਾਬੀ', say: 'simple spoken Punjabi', tts: 'pa-IN', voice: 'harpreet_pa_narration', stt: 'pa-IN', sttMode: 'codemix', roman: false, script: 'Gurmukhi' },
  { id: 'od', name: 'ଓଡ଼ିଆ', say: 'simple spoken Odia', tts: 'od-IN', voice: 'jyotirmayee_or_edtech', stt: 'or-IN', sttMode: 'codemix', roman: false, script: 'Oriya' },
] as const;

export type Lang = (typeof LANGUAGES)[number]['id'];
export const language = (id: string) => LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];
