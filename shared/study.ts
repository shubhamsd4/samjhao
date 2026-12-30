import { teacher } from './teachers.ts';
import type { HelpFor } from './help.ts';
import type { Lang } from './languages.ts';
import type { Cite, Line, MadeSlide, Visual } from './types.ts';

/** Where the learner is in what they read or watch by themselves. `text` is what stands on that page, for a page that was not read by the server. */
export interface Spot { source: string; page?: number; time?: number; /** When what they chose in a video ends. */ until?: number; /** The words they chose. */ line?: string; /** Those words are what can be seen in the picture of the video. */ seen?: boolean; /** Their browser can show her the picture. */ sees?: boolean; text?: string; /** The furthest they have got: the pages they were on, or the second they reached. */ read?: number[] }
/** The most letters they can choose at once: about a full page. What is marked on the page is all sent to her, so it ends at the same place. */
export const LONGEST = 4000;
export interface Turn { heard: string; said: string }

export const ACTS = ['quiz', 'cards', 'next', 'back', 'page', 'play', 'pause', 'rewind', 'teach', 'translate', 'clear', 'screen', 'end'] as const;
/** Something the screen does because they asked for it. */
export type Act = (typeof ACTS)[number];
export const SCOPES = ['line', 'page', 'read', 'all'] as const;
export type Scope = (typeof SCOPES)[number];

/** What happened besides questions, for the owner's page. `stuck` and `fast` are what the teacher offered without being asked, `yes` is that they took it, and `teach` is that the teacher took over. */
export const DID = ['quiz', 'cards', 'translate', 'stuck', 'fast', 'yes', 'teach'] as const;
export type Did = (typeof DID)[number];

/** Sent while an answer is being written. */
export type AskPart =
  /** Something else matters more now, so the video stays where it is. `help` is who to call. */
  | { part: 'wait'; help: HelpFor[] }
  | { part: 'cite'; cite: Cite }
  /** `show` explains the picture, so it waits until that is there. `more` is said only while it is still being drawn. */
  | { part: 'line'; line: Line; when?: 'show' | 'more' }
  | { part: 'slide'; slide: MadeSlide }
  | { part: 'do'; act: Act; n?: number; scope?: Scope }
  /** They asked for another language. Everything after this is in it. */
  | { part: 'lang'; lang: Lang }
  /** Something about them was kept, because they asked for it. */
  | { part: 'saved'; id: number; fact: string }
  | { part: 'end'; asks?: boolean }
  | { part: 'error'; message?: string };

/** One quiz question or flashcard. A card has no options. */
export interface Item { id: string; ask: Line; options: string[]; answer: number; /** What is right, in a few words: the back of a card, and what is said after a quiz answer. */ back: Line; cite: Cite; /** What it is about, in a few English words, for what is kept about what they know. */ idea?: string; /** A 3D model that helps to work it out: first with nothing named, then with what shows the answer. */ visual?: Visual }
export type Kind = 'quiz' | 'cards';
export interface PracticeAsk { kind: Kind; scope: Scope; spot: Spot; n: number; /** Questions they had before, so that new ones come. */ had: string[] }
export interface Marked { right: boolean; line: Line; /** It was no answer, but something that has to be answered with care. */ other?: boolean }

export const SAY = ['read', 'watch', 'line', 'stuck', 'fast', 'phone', 'good', 'tired', 'gone', 'back', 'last', 'camera', 'seen', 'open', 'right', 'wrong', 'card', 'finish', 'none', 'failed', 'again', 'forgot', 'screen', 'over', 'level', 'fit'] as const;
/** What the teacher says at moments that come up again and again. It is written down, so it is said at once and costs nothing. */
export type Say = (typeof SAY)[number];

/** `{he|she}` depends on the teacher. Hindi words are in Devanagari, because that is what the voice reads best. */
const HINDI: Record<Say, string> = {
  read: 'आराम से पढ़ो। जहाँ अटको, बताओ या line चुनो।',
  watch: 'मैं भी देख {रहा|रही} हूँ। सवाल आते ही video रुक जाएगा।',
  line: 'यह वाला हिस्सा? समझाऊँ?',
  stuck: 'इस page पर थोड़ा समय हो गया। कोई line समझाऊँ?',
  fast: 'थोड़ा तेज़ जा रहे हैं। एक छोटा quiz लेकर देखें?',
  phone: 'Phone थोड़ी देर बाद। पहले यह page साथ में खत्म करते हैं।',
  good: 'वाह! यह वाला पक्का हो गया।',
  tired: 'पाँच minute का break ले लो। यह page यहीं मिलेगा।',
  gone: 'आराम से आओ। मैं यहीं हूँ।',
  back: 'आ गए? चलो, यहीं से आगे पढ़ते हैं।',
  last: 'पिछली बार यह हिस्सा पूछा था। अब समझ आ गया?',
  camera: 'Camera on करें? फिर पता चलेगा कि कब रुककर समझाना है।',
  seen: 'अब मैं देख {सकता|सकती} हूँ। आराम से पढ़ो।',
  open: 'बताओ, मैं सुन {रहा|रही} हूँ।',
  right: 'बिल्कुल सही!',
  wrong: 'यह नहीं। सही जवाब देखो।',
  card: 'जवाब बोलो, या card पलटो।',
  finish: 'हो गया! जो छूटा, उसे एक बार और देख लो।',
  none: 'यहाँ से अच्छे सवाल नहीं बन पाए। दूसरा हिस्सा चुनो।',
  failed: 'यह अभी नहीं हो पाया। एक बार फिर कहो।',
  again: 'एक बार फिर बोलो?',
  forgot: 'ठीक है, यह याद नहीं रखा।',
  screen: 'Video के नीचे frame वाला button दबाओ। फिर मैं भी देख {सकता|सकती} हूँ।',
  over: 'ठीक है, अब यहाँ से मैं {समझाता|समझाती} हूँ।',
  level: 'यह topic तुम्हारे लिए नया है, या थोड़ा आता है?',
  fit: 'ठीक है, उसी हिसाब से {समझाऊँगा|समझाऊँगी}।',
};
export const ENGLISH: Record<Say, string> = {
  read: 'Take your time. When you get stuck, ask me or pick a line.',
  watch: 'I’m watching too. The video stops as soon as you ask.',
  line: 'This part? Shall I explain it?',
  stuck: 'You’ve been on this page a while. Shall I explain a line?',
  fast: 'You’re going quite fast. Shall we try a short quiz?',
  phone: 'The phone can wait a little. Let’s finish this page together first.',
  good: 'Lovely! You’ve got this one.',
  tired: 'Take a five-minute break. This page will be right here.',
  gone: 'Take your time. I’m right here.',
  back: 'Welcome back. Let’s read on from here.',
  last: 'Last time you asked about this part. Is it clear now?',
  camera: 'Shall we turn your camera on? Then I’ll know when to stop and explain.',
  seen: 'I can see you now. Take your time.',
  open: 'Go on, I’m listening.',
  right: 'That’s right!',
  wrong: 'Not this one. Look at the right answer.',
  card: 'Say your answer, or turn the card.',
  finish: 'All done! Look at the ones you missed once more.',
  none: 'I couldn’t make good questions from this part. Try another one.',
  failed: 'That didn’t work just now. Please ask again.',
  again: 'Could you say that again?',
  forgot: 'All right, I won’t remember that.',
  screen: 'Press the frame button under the video. Then I can see it too.',
  over: 'All right, I’ll take it from here.',
  level: 'Is this topic new to you, or do you know some of it already?',
  fit: 'Got it. I’ll explain it to suit that.',
};
/** Null for a language in which they still have to be translated. */
export function written(lang: string, who: string): Record<Say, string> | null {
  if (lang === 'en') return ENGLISH;
  if (lang !== 'hi' && lang !== 'hinglish') return null;
  const man = teacher(who).man;
  return Object.fromEntries(SAY.map((k) => [k, HINDI[k].replace(/\{([^|]*)\|([^}]*)\}/g, (_, he, she) => (man ? he : she))])) as Record<Say, string>;
}
