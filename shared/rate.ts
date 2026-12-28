/** How fast a line is spoken. The voice service speaks some lines at nearly half the speed of others, with the same settings. */
import { TEACHERS } from './teachers.ts';

/** About how many syllables a line has. The scripts of India share one layout, so one rule reads them all. */
export function syllables(text: string): number {
  let n = 0;
  for (const w of text.split(/\s+/)) {
    if (/\d/.test(w)) n += (w.match(/\d/g) ?? []).length * 2;
    else if (/^[^a-z]*[A-Z]{1,5}[^a-z]*$/.test(w) && !/[\u0900-\u0d7f]/.test(w)) n += (w.match(/[A-Z]/g) ?? []).length;
    else if (/[a-z]/i.test(w)) n += Math.max(1, (w.toLowerCase().replace(/e\b/, '').match(/[aeiouy]+/g) ?? []).length);
    else {
      const at = [...w].map((c) => c.charCodeAt(0)).filter((c) => c >= 0x900 && c < 0xd80).map((c) => c & 0x7f).filter((c) => c !== 0x3c);
      if (!at.length) continue;
      const beat = (c: number) => (c >= 0x15 && c <= 0x39) || (c >= 0x04 && c <= 0x14), k = at.filter((c, i) => beat(c) && at[i + 1] !== 0x4d).length;
      // In the northern languages a last bare consonant is not a beat of its own.
      n += Math.max(1, k - (at.length > 1 && at.at(-1)! >= 0x15 && at.at(-1)! <= 0x39 && w.charCodeAt(0) < 0xb80 ? 1 : 0));
    }
  }
  return n;
}

/** How long an MP3 lasts, from its first frame and its size. Null when it isn't one. */
export function lasts(head: Uint8Array, size: number): number | null {
  if (head.length < 4 || head[0] !== 0xff || (head[1] & 0xe6) !== 0xe2) return null;
  const kbps = ((head[1] & 0x18) === 0x18 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[head[2] >> 4];
  return kbps ? (size * 8) / (kbps * 1000) : null;
}

/** What a line is sped up by when the voice service dragged it. A line that is only a little slow, or has many pauses in it, is left as it is: a rushed teacher is worse than a slow one. */
export function evened(text: string, seconds: number | null, teacher: string): number {
  const n = syllables(text), usual = 4.85 * (TEACHERS.find((t) => t.id === teacher)?.pace ?? 1);
  if (!seconds || n < 5) return 1;
  // The rest after a comma or a full stop is not slow speech.
  const talk = Math.max(seconds * 0.6, seconds - 0.3 * (text.trim().match(/[,;:.!?।…](?=\s)/g)?.length ?? 0));
  return Math.min(1.15, Math.max(1, +((0.85 * usual * talk) / n).toFixed(2)));
}
