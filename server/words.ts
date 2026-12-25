import { language } from '../shared/languages.ts';
import { native, roman } from '../shared/roman.ts';

// Hindi words that a voice reads wrongly when they are written in Latin letters.
const ROMAN_HINDI = /\b(hai|hain|ka|ki|ke|ko|mein|aur|toh|kya|kyun|nahi|nahin|yeh|woh|kaise|jab|tab|jaata|jaati|jaate|hota|hoti|hote|karta|karti|karte|isliye|lekin|bhi|matlab|dekho|raha|rahi|rahe|wala|wali|iska|uska|apna|apni|bahut|zyada|thoda|phir|agar|gaya|gayi|liye|sirf|hogi|hoga|chalo|ek)\b/i;

export const needsNativeScript = (say: string, lang: string) => language(lang).script === 'Devanagari' && ROMAN_HINDI.test(say);
export const hasIndic = (s: string) => /[\u0900-\u0D7F]/.test(s);

/** Text for the screen: Latin letters for Hinglish, unchanged for every other language. */
export const forScreen = (s: string, lang: string) => (language(lang).roman ? roman(s) : s);
/** Text for the voice: Hindi words have to be in Devanagari or they are mispronounced. */
export const forVoice = (s: string, lang: string) => (language(lang).script === 'Devanagari' ? native(s) : s);

const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
/** True only when the quote's words appear in the source in the same order. */
export const isExactQuote = (quote: string, source: string) => { const q = squash(quote); return q.length >= 8 && ` ${squash(source)} `.includes(` ${q} `); };
export const numbers = (s: string) => (s.replace(/(\d),(?=\d)/g, '$1').match(/\d+(\.\d+)?/g) ?? []);
