import { roman } from '../../shared/roman.ts';
import type { Act, Scope } from '../../shared/study.ts';

const norm = (s: string) => ` ${roman(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;
export interface Simple { act: Act; n?: number; scope?: Scope }
const PAGE = '(page|pej|panna|panne|पेज|पन्ना)', PLEASE = '( (please|karo|kar do|par chalo|pe chalo|par jao|pe jao|dikhao|kholo|chalo|na|zara))*';
const NEXT = new RegExp(`^ ((go to |chalo )?(the )?(next|agla|agle|agli) ${PAGE}${PLEASE}|${PAGE} (palto|palat do|aage badhao)|next) $`), BACK = new RegExp(`^ ((go to |chalo )?(the )?(previous|last|pichla|pichhla|pichle|pichhle|peeche ka|piche ka) ${PAGE}${PLEASE}|(go )?back) $`), AT = new RegExp(`^ (go to |open |chalo )?${PAGE} (number |no |nambar )?(\\d{1,4})${PLEASE} $`);
const scope = (s: string): Scope | undefined => (/ (is|this|ye|yeh) (wali )?(line|lain) /.test(s) ? 'line' : new RegExp(` (is|this|ye|yeh) ${PAGE} `).test(s) ? 'page' : / (poori|poora|poore|pura|pure|puri|whole|entire|full|saara|sara|sab) /.test(s) ? 'all' : / (ab tak|abhi tak|so far) /.test(s) ? 'read' : undefined);
/** Short commands that need nobody to think about them, so they happen at once. Everything else goes to the teacher. */
export function simple(heard: string, video: boolean): Simple | null {
  const s = norm(heard), n = s.trim().split(' ').length;
  if (!video) {
    if (NEXT.test(s)) return { act: 'next' };
    if (BACK.test(s)) return { act: 'back' };
    const p = s.match(AT); if (p) return { act: 'page', n: Number(p[4]) };
  } else {
    if (/^ (play|resume|continue|chalao|chala do|chalu karo|video (chalao|chala do|chalu karo|play karo)|play (the |karo )?(video )?|aage (chalo|chalao)) $/.test(s)) return { act: 'play' };
    if (/^ (pause|stop|ruko|roko|rok do|video (roko|rok do|band karo)|pause (karo|the video|it)) $/.test(s)) return { act: 'pause' };
    const r = s.match(/^ (?:go )?(?:back )?(\d{1,3}) (?:second|seconds|sec|sekand)(?: (?:peeche|piche|back|pehle|jao|chalo|karo|se))* $/); if (r && / (peeche|piche|back|pehle) /.test(s)) return { act: 'rewind', n: Number(r[1]) };
  }
  if (n <= 7 && !/ (kya hai|kya hota|what is|kyun|why|kaise|how) /.test(s)) {
    const where = scope(s);
    if (/ (quiz|kwiz|kvij|kviz|quizz) /.test(s) || / (test me|mera test lo|sawal pucho|sawal poocho) /.test(s)) return { act: 'quiz', ...(where ? { scope: where } : {}) };
    if (/ (flash ?cards?|flaish ?kards?|flash ?kards?) /.test(s)) return { act: 'cards', ...(where ? { scope: where } : {}) };
  }
  if (/^ (close|band karo|band kar do|hatao|hata do|close it|page par wapas|wapas (page|video) par( chalo)?|back to (the )?(page|video)) $/.test(s)) return { act: 'clear' };
  if (/^ ((end|close|finish|stop)( the| this)? (session|lesson|class)|(session|class|lesson) (khatam|khatm|band|end|close)( karo| kar do| karte hain)?|bye( bye)?( meera)?|bas aaj ke liye itna( hi)?|aaj ke liye (bas|itna hi)) $/.test(s)) return { act: 'end' };
  return null;
}
export const isNo = (heard: string) => /^ (nahi|nahin|na|no|nope|abhi nahi|not now|rehne do|baad mein|later|mat karo|zaroorat nahi)( (nahi|nahin|abhi|yaar|thanks|thank you|rehne do|baad mein))* $/.test(norm(heard));
export const isKnown = (heard: string) => /^ (pata nahi|pata nahin|nahi pata|don t know|dont know|i don t know|no idea|palto|palat do|dikhao|jawab dikhao|show (me|it|the answer)|flip( it)?|turn( it)?) $/.test(norm(heard));
export const isOn = (heard: string) => /^ (next|agla|agli|agla wala|aage|aage badho|aage chalo|haan|haan next|ok|okay|ok next|continue|chalo)( (chalo|sawal|question|card|please))* $/.test(norm(heard));
/** What is left of a word when it is written the way it sounds. The speech service writes an English video in Hindi letters: "reasonable" comes back as "reeznebal". */
const sound = (w: string) => w.replace(/gh/g, '').replace(/ph/g, 'f').replace(/g(?=[eiy])/g, 's').replace(/c(?=[eiy])/g, 's').replace(/ch|sh|th/g, (x) => (x === 'th' ? 'd' : 's')).replace(/[ckq]+/g, 'k').replace(/[zjx]/g, 's').replace(/t/g, 'd').replace(/w/g, 'v').replace(/[aeiouhy]/g, '').replace(/(.)\1+/g, '$1');
const sounds = (s: string) => norm(s).trim().split(' ').map(sound).filter((w) => w.length > 1);
/** Alike but for one sound, which only a longer word can afford. */
function near(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
}
/** How many of the words are, and how many are not, in what the video says there. */
function shared(heard: string, saying: string) { const b = [...new Set(sounds(saying))], all = sounds(heard), of = all.filter((w) => b.some((v) => near(w, v))).length; return { of, not: all.length - of }; }
/** The same as an echo, for a video, whose words are never written just as they were said. */
export const soundsLike = (heard: string, saying: string) => { const { of, not } = shared(heard, saying); return of > 0 && of >= (of + not) * 0.65; };
/** While it is still being heard, the last word is only half there, and one or two words prove nothing. */
export const surelyNot = (partial: string, saying: string) => shared(partial.trim().split(/\s+/).slice(0, -1).join(' '), saying).not >= 2;
const plain = (s: string) => norm(s).trim().split(' ').filter((w) => w.length > 1);
/** The microphone sometimes hears the teacher. Those words are nearly all in the line that is being said. */
export const isEcho = (heard: string, saying: string) => { const a = plain(heard), b = new Set(plain(saying)); return a.length > 0 && a.filter((w) => b.has(w)).length >= a.length * 0.8; };
