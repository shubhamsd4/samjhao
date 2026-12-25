import { language, type Lang } from '../../shared/languages.ts';

/** The question on the home screen. Each one is written for its language, not translated word for word. */
const ASK: Record<Lang, string> = {
  hinglish: 'Kya samajhna hai?', en: 'What do you want to learn?', hi: 'क्या समझना है?', bn: 'কী বুঝতে চাও?', ta: 'என்ன புரியணும்?', te: 'ఏం తెలుసుకోవాలి?',
  mr: 'काय समजून घ्यायचं आहे?', gu: 'શું સમજવું છે?', kn: 'ಏನು ತಿಳಿಯಬೇಕು?', ml: 'എന്താണ് മനസ്സിലാക്കേണ്ടത്?', pa: 'ਕੀ ਸਮਝਣਾ ਹੈ?', od: 'କ’ଣ ବୁଝିବାକୁ ଅଛି?',
};
export const homeAsk = (id: string) => { const l = language(id).id; return { text: ASK[l], lang: l === 'hinglish' ? 'hi-Latn' : l === 'od' ? 'or' : l }; };
/** Words on the screen. Hints stay in plain English; big headings follow the lesson's language. */
export const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function words(lang: string) {
  const h = lang === 'hinglish', stop = h ? '“ruko”' : lang === 'en' ? '“wait”' : 'anything', go = h ? '“aage badho”' : '“continue”';
  return {
    reading: (n: number) => (h ? `Tumhari ${n > 1 ? 'files padhi ja rahi hain' : 'PDF padhi ja rahi hai'}.` : `Reading your ${n > 1 ? 'files' : 'PDF'}.`),
    watching: h ? 'Video dekha ja raha hai.' : 'Watching the video.',
    hearing: h ? 'Recording suni ja rahi hai.' : 'Listening to the recording.',
    planning: h ? 'Lesson ban raha hai.' : 'Making your lesson.',
    quickCheck: h ? 'Ek chhota sawaal.' : 'One quick question.', yourTurn: h ? 'Ab tum samjhao.' : 'Now you explain.',
    place: (n: number, of: number) => `${n} of ${of}`,
    stop: h || lang === 'en' ? `Say ${stop} or just ask` : 'Speak any time to stop it or ask', paused: `Paused. Say ${go}, or press play`,
    holding: `Waiting for you. Say ${go}`,
    listening: 'Take your time. It answers when you stop.', thinking: 'One second', making: 'Making this part, about 10 seconds', checking: 'Checking your explanation',
    quiz: 'Say it or tap it', explain: 'Just start talking', page: h ? 'Say “wapas chalo”' : 'Say “go back”', more: `Ask more, or say ${h ? '“haan”' : '“okay”'}`,
    guess: 'Say it, or draw it on the picture', guessSay: 'Say what you think', yourGuess: h ? 'Tumhara guess' : 'Your guess', drawn: h ? 'Ho gaya' : 'Done', erase: h ? 'Mita do' : 'Clear', justShow: h ? 'Seedha dikhao' : 'Just show me',
    muted: 'Your microphone is off', noMic: 'The microphone is blocked. Allow it in your browser, or type here.', offline: 'Listening again in a moment. You can type instead.', typeHere: 'Type a question or an answer',
    need: h ? 'Kya chahiye' : 'You need', todo: h ? 'Kya karna hai' : 'What to do', trying: `Tell me what you see, or say “skip”`,
    second: 'after a second look', missed: 'worth another look', skipped: 'skipped', known: 'you knew this', new: 'Learn something else',
  };
}
