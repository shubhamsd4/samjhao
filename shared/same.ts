const FOLD: Record<string, string> = { क: 'k', ख: 'k', ग: 'g', घ: 'g', च: 'c', छ: 'c', ज: 'j', झ: 'j', ट: 't', ठ: 't', त: 't', थ: 't', ड: 'd', ढ: 'd', द: 'd', ध: 'd', ण: 'n', न: 'n', प: 'p', फ: 'f', ब: 'b', भ: 'b', म: 'm', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 's', ष: 's', स: 's' };
/** The Indian scripts share one layout, so each can be read as Devanagari by moving it. */
const deva = (s: string) => s.replace(/[\u0980-\u0d7f]/g, (c) => String.fromCharCode(0x900 + (c.charCodeAt(0) & 0x7f)));
/** Only the consonants, written the same way for every script: "light" and "लाइट" come out alike. */
const bones = (w: string) => (/[\u0900-\u097f]/.test(w)
  ? [...w.normalize('NFD')].map((c) => FOLD[c] ?? '').join('')
  : w.replace(/tion/g, 'sn').replace(/sh/g, 's').replace(/ch/g, 'C').replace(/ph/g, 'f').replace(/gh(?=t|$)/g, '').replace(/ck/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/C/g, 'c').replace(/x/g, 'ks').replace(/w/g, 'v').replace(/z/g, 'j').replace(/[^bcdfgjklmnprstv0-9]/g, '')).replace(/(.)\1+/g, '$1');
const NOT = /^(nahi|nahin|nai|na|mat|not|no|never|dont|नहीं|नही|नहि|ना|न|मत|नॉट|नो)$/;
function gap(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
/** Whether the words heard so far and the finished transcript are the same sentence, even when they are in different scripts. When in doubt, no. */
export function sameWords(early: string, final: string): boolean {
  const cut = (s: string) => deva(s.toLowerCase().normalize('NFC')).replace(/['’]/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const a = cut(early), b = cut(final), nots = (w: string[]) => w.filter((x) => NOT.test(x)).length;
  if (!a.length || Math.abs(a.length - b.length) > (b.length > 4 ? 1 : 0) || nots(a) !== nots(b)) return false;
  const x = a.map(bones).join(''), y = b.map(bones).join('');
  if (Math.min(x.length, y.length) < 2) return a.join(' ') === b.join(' ');
  return 1 - gap(x, y) / Math.max(x.length, y.length) >= 0.72;
}
