/** Speaking to the chat box: a question with an "um" and a correction, said by Bulbul in every language, comes back as clean text. With the real services: about ₹3. `npx tsx evals/dictate.ts [hi,en]` */
import { call, dictate, json } from '../server/sarvam.ts';
import { LANGUAGES } from '../shared/languages.ts';

/** What is said, what must be in the text, and what must be gone. */
const SAID: Record<string, [string, RegExp, RegExp]> = {
  hinglish: ['उम्म, मुझे gravity समझाओ, नहीं नहीं, friction समझाओ।', /friction/i, /gravity|umm|[\u0900-\u097f]/i],
  en: ['Um, teach me about gravity, no sorry, about friction.', /friction/i, /gravity|\bum\b/i],
  hi: ['उम्म, मुझे गुरुत्वाकर्षण, नहीं नहीं, घर्षण समझाओ।', /घर्षण/, /गुरुत्वाकर्षण|उम्म/],
  bn: ['উম, আমাকে মাধ্যাকর্ষণ, না না, ঘর্ষণ বোঝাও।', /ঘর্ষণ/, /মাধ্যাকর্ষণ/],
  ta: ['ம்ம், எனக்கு ஈர்ப்பு விசை, இல்ல இல்ல, உராய்வு பத்தி சொல்லுங்க.', /உராய்வு/, /ஈர்ப்பு/],
  te: ['అమ్, నాకు గురుత్వాకర్షణ, కాదు కాదు, ఘర్షణ గురించి చెప్పండి.', /ఘర్షణ/, /గురుత్వాకర్షణ/],
  mr: ['अं, मला गुरुत्वाकर्षण, नाही नाही, घर्षण समजावून सांगा.', /घर्षण/, /गुरुत्वाकर्षण/],
  gu: ['અમ્મ, મને ગુરુત્વાકર્ષણ, ના ના, ઘર્ષણ સમજાવો.', /ઘર્ષણ/, /ગુરુત્વાકર્ષણ/],
  kn: ['ಅಮ್, ನನಗೆ ಗುರುತ್ವಾಕರ್ಷಣೆ, ಅಲ್ಲ ಅಲ್ಲ, ಘರ್ಷಣೆ ಬಗ್ಗೆ ಹೇಳಿ.', /ಘರ್ಷಣೆ/, /ಗುರುತ್ವಾಕರ್ಷಣೆ/],
  ml: ['ഉം, എനിക്ക് ഗുരുത്വാകർഷണം, അല്ല അല്ല, ഘർഷണം പറഞ്ഞുതരൂ.', /ഘർഷണ/, /ഗുരുത്വാകർഷണ/],
  pa: ['ਅੰਮ, ਮੈਨੂੰ ਗੁਰੂਤਾ ਖਿੱਚ, ਨਹੀਂ ਨਹੀਂ, ਰਗੜ ਸਮਝਾਓ।', /ਰਗੜ/, /ਗੁਰੂਤਾ/],
  od: ['ଉମ୍, ମୋତେ ମାଧ୍ୟାକର୍ଷଣ, ନା ନା, ଘର୍ଷଣ ବୁଝାଅ।', /ଘର୍ଷଣ/, /ମାଧ୍ୟାକର୍ଷଣ/],
};
const only = process.argv[2]?.split(',');
const rows = await Promise.all(LANGUAGES.filter((l) => !only || only.includes(l.id)).map(async (l) => {
  const [say, has, gone] = SAID[l.id];
  try {
    const made = await (await call('/text-to-speech', json({ text: say, language_code: l.tts, target_language_code: l.tts, model: 'bulbul:v3', speech_sample_rate: 16000 }))).json() as { audios: string[] };
    const t = Date.now(), text = await dictate(new Blob([Buffer.from(made.audios[0], 'base64')], { type: 'audio/wav' }), l.id);
    return { ok: has.test(text) && !gone.test(text), id: l.id, ms: Date.now() - t, say, text };
  } catch (e) { return { ok: false, id: l.id, ms: 0, say, text: String(e).slice(0, 300) }; }
}));
for (const r of rows) console.log(r.ok ? 'ok  ' : 'FAIL', r.id.padEnd(8), `${r.ms} ms`, '|', r.say, '->', r.text);
const quiet = Buffer.alloc(44 + 32000 * 3); quiet.write('RIFF', 0, 'latin1'); quiet.writeUInt32LE(36 + 96000, 4); quiet.write('WAVEfmt ', 8, 'latin1'); quiet.writeUInt32LE(16, 16); quiet.writeUInt16LE(1, 20); quiet.writeUInt16LE(1, 22); quiet.writeUInt32LE(16000, 24); quiet.writeUInt32LE(32000, 28); quiet.writeUInt16LE(2, 32); quiet.writeUInt16LE(16, 34); quiet.write('data', 36, 'latin1'); quiet.writeUInt32LE(96000, 40);
const none = await dictate(new Blob([quiet], { type: 'audio/wav' }), 'hinglish').catch((e) => String(e)); console.log(none ? 'FAIL' : 'ok  ', 'silence comes back empty', none);
console.log(`${rows.filter((r) => r.ok).length} of ${rows.length}`);
