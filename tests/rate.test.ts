/** Lines the voice service speaks too slowly are evened out. */
import { expect, it } from 'vitest';
import { evened, lasts, syllables } from '../shared/rate.ts';

it('counts beats in any of the scripts', () => {
  expect(syllables('नमस्ते')).toBe(3); expect(syllables('राम')).toBe(1); expect(syllables('வணக்கம்')).toBe(3); expect(syllables('GPU')).toBe(3); expect(syllables('train')).toBe(1); expect(syllables('')).toBe(0);
});
it('reads the length of an MP3 from its first bytes', () => {
  expect(lasts(new Uint8Array([0xff, 0xf3, 0x84, 0xc4]), 40_000)).toBe(5); expect(lasts(new Uint8Array([0xff, 0xf3, 0xc4, 0xc4]), 80_000)).toBe(5); expect(lasts(new Uint8Array([0x52, 0x49, 0x46, 0x46]), 9000)).toBeNull();
});
it('speeds up a slow line, a little, and leaves the others alone', () => {
  const t = 'तेरे laptop में CPU है: थोड़े से cores, पर हर एक fast और flexible।', n = syllables(t);
  expect(evened(t, n / 5.5, 'kabir')).toBe(1); expect(evened(t, n / 4.2, 'kabir')).toBe(1); expect(evened(t, n / 2, 'kabir')).toBe(1.15); expect(evened(t, null, 'kabir')).toBe(1); expect(evened('हाँ', 3, 'kabir')).toBe(1);
});
it('does not rush a list because of its pauses', () => {
  // As the voice service really spoke them, in a lesson that felt much too fast.
  expect(evened('फिर अगले चार: बृहस्पति Jupiter, शनि Saturn, अरुण Uranus, वरुण Neptune।', 6.8, 'zoya')).toBeLessThanOrEqual(1.05);
  expect(evened('पृथ्वी Sun से तीसरा planet है। Planet, यानी ग्रह, Sun का चक्कर लगाता है।', 5.76, 'zoya')).toBe(1);
});
