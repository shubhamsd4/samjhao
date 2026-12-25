/** Words on the screen. Hints stay in plain English; big headings follow the lesson's language. */
export const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function words(lang: string) {
  const h = lang === 'hinglish', stop = h ? '“ruko”' : lang === 'en' ? '“wait”' : 'anything', go = h ? '“aage badho”' : '“continue”';
  return {
    reading: (n: number) => (h ? `Tumhari ${n > 1 ? 'files' : 'PDF'} padh rahi hoon.` : `Reading your ${n > 1 ? 'files' : 'PDF'}.`),
    watching: h ? 'Video dekh rahi hoon.' : 'Watching the video.',
    planning: h ? 'Lesson bana rahi hoon.' : 'Making your lesson.',
    yourTurn: h ? 'Ab tum samjhao.' : 'Now you explain.',
    place: (n: number, of: number) => `${n} of ${of}`,
    practise: h || lang === 'en' ? `Say ${stop}` : 'Say it out loud', stop: h || lang === 'en' ? `Say ${stop} or just ask` : 'Speak any time to stop it or ask', paused: `Paused. Say ${go}, or press play`,
    listening: 'Take your time. It answers when you stop.', thinking: 'One second', checking: 'Checking your explanation',
    quiz: 'Say it or tap it', explain: 'Just start talking', page: h ? 'Say “wapas chalo”' : 'Say “go back”', more: `Ask more, or say ${h ? '“haan”' : '“okay”'}`,
    muted: 'Your microphone is off', noMic: 'The microphone is blocked. Allow it in your browser, or type here.', offline: 'Listening again in a moment. You can type instead.', typeHere: 'Type a question or an answer',
    second: 'after a second look', missed: 'worth another look', skipped: 'skipped', new: 'Learn something else',
  };
}
