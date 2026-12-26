import type { Line } from './types.ts';

/** Words that are always there, for the two moments that can't wait for a line to be written: a raised hand, and a phone when no other words came. They fit every teacher, so they take no side on "tum" or "aap", or on he or she. */
const READY: Record<'hand' | 'phone', Record<string, string | [say: string, caption: string]>> = {
  hand: {
    hinglish: ['हाँ, क्या पूछना है?', 'Haan, kya poochhna hai?'], en: 'Yes, what would you like to ask?', hi: 'हाँ, क्या पूछना है?', bn: 'হ্যাঁ, কী জানার আছে?', ta: 'சொல்லுங்க, என்ன கேட்கணும்?', te: 'చెప్పండి, ఏం అడగాలి?',
    mr: 'हो, काय विचारायचं आहे?', gu: 'હા, શું પૂછવું છે?', kn: 'ಹೇಳಿ, ಏನು ಕೇಳಬೇಕು?', ml: 'പറയൂ, എന്താണ് ചോദിക്കാനുള്ളത്?', pa: 'ਹਾਂ, ਕੀ ਪੁੱਛਣਾ ਹੈ?', od: 'ହଁ, କଣ ପଚାରିବାର ଅଛି?',
  },
  phone: {
    hinglish: ['अरे, इधर इधर! फ़ोन बस दो मिनट side में, फिर साथ में आगे चलते हैं।', 'Arre, idhar idhar! Phone bas do minute side mein, phir saath mein aage chalte hain.'], en: 'Hello hello, over here! Phone aside for just two minutes, and we go on together.', hi: 'अरे, इधर इधर! फ़ोन बस दो मिनट के लिए एक तरफ़, फिर साथ में आगे चलते हैं।',
    bn: 'এই যে, এদিকে! ফোনটা মাত্র দু মিনিট পাশে থাক, তারপর একসঙ্গে এগোই।', ta: 'ஹலோ, இங்க பாருங்க! ஃபோன் ரெண்டு நிமிஷம் பக்கத்துல இருக்கட்டும், சேர்ந்து தொடரலாம்.', te: 'హలో, ఇటు చూడండి! ఫోన్ రెండు నిమిషాలు పక్కన పెడదాం, కలిసి ముందుకు వెళ్దాం.', mr: 'अरे, इकडे इकडे! फोन फक्त दोन मिनिटं बाजूला, मग सोबत पुढे जाऊ.',
    gu: 'અરે, આ બાજુ! ફોન બસ બે મિનિટ બાજુમાં, પછી સાથે આગળ વધીએ.', kn: 'ಹಲೋ, ಇಲ್ಲಿ ನೋಡಿ! ಫೋನ್ ಎರಡೇ ನಿಮಿಷ ಪಕ್ಕಕ್ಕೆ ಇರಲಿ, ಒಟ್ಟಿಗೆ ಮುಂದುವರಿಯೋಣ.', ml: 'ഹലോ, ഇങ്ങോട്ട് നോക്കൂ! ഫോൺ രണ്ട് മിനിറ്റ് മാറ്റി വെക്കാം, നമുക്ക് ഒരുമിച്ച് തുടരാം.', pa: 'ਓਏ, ਇੱਧਰ ਇੱਧਰ! ਫ਼ੋਨ ਬਸ ਦੋ ਮਿੰਟ ਪਾਸੇ, ਫਿਰ ਇਕੱਠੇ ਅੱਗੇ ਚੱਲਦੇ ਹਾਂ।', od: 'ଆରେ, ଏପଟେ! ଫୋନ୍ ମାତ୍ର ଦୁଇ ମିନିଟ୍ ପାଖରେ ଥାଉ, ତାପରେ ସାଙ୍ଗରେ ଆଗକୁ ବଢ଼ିବା।',
  },
};
export const ready = (what: 'hand' | 'phone', lang: string): Line => { const x = READY[what][lang] ?? READY[what].hinglish, [say, caption] = typeof x === 'string' ? [x, x] : x; return { say, caption, focus: [] }; };
