/** A lesson stays in its language, and its quiz shows the model it was taught with. */
import { expect, it } from 'vitest';
import { LANGUAGES, strayed } from '../shared/languages.ts';
import { quizModel, voiceRules } from '../server/lesson.ts';
import { slipped } from '../server/context.ts';
import { BODIES, rest } from '../shared/play/bodies.ts';

const HI = ['पृथ्वी Sun से तीसरा planet है।', 'Budh, यानी Mercury, Sooraj के सबसे पास है।', 'औसतन ज़्यादा गरम कौन?', 'सही। चलो आगे बढ़ते हैं।'];
const MR = ['आपली Prithvi rocky आहे, म्हणजे खडकाची बनलेली.', 'Mangal पण rocky. Budh आणि Shukra सुद्धा तसेच.', 'Arun आणि Varun पण giants. त्यांच्यात icy पदार्थ जास्त.', 'Plan मध्ये Sun पासूनचा सहावा ग्रह निवडलाय. मुख्य अडचण काय?'];
it('tells Marathi from Hindi', () => {
  for (const x of HI) { expect(strayed(x, 'hinglish'), x).toBe(false); expect(strayed(x, 'hi'), x).toBe(false); }
  for (const x of MR) { expect(strayed(x, 'hinglish'), x).toBe(true); expect(strayed(x, 'mr'), x).toBe(false); }
  expect(strayed(HI[0], 'mr')).toBe(true); expect(strayed('', 'hi')).toBe(false); expect(strayed('Mercury, Venus, Earth.', 'hinglish')).toBe(false);
  expect(strayed('यह एक ग्रह है।', 'ta')).toBe(true); expect(strayed('Photosynthesis.', 'ta')).toBe(false);
});
it('never offers Marathi to the writer of a Hindi lesson', () => {
  expect(voiceRules('hinglish')).toContain('never Marathi'); expect(voiceRules('mr')).toContain('never Hindi'); expect(voiceRules('hinglish')).not.toContain('or Marathi');
});
it('catches a live reply that changes the language, unless they asked for it', () => {
  const l = { lang: 'hinglish' } as any;
  expect(slipped(MR[0], l, 'phir se batao')).toBe(true); expect(slipped(MR[0], l, 'Marathi mein batao')).toBe(false); expect(slipped(HI[0], l, 'phir se batao')).toBe(false);
  for (const x of LANGUAGES.filter((x) => x.script !== 'Devanagari' && x.id !== 'en')) expect(slipped('Photosynthesis.', { lang: x.id } as any)).toBe(false);
});
it('shows the model again in the quiz, with nothing named before the answer', () => {
  for (const b of Object.values(BODIES)) {
    const p = b.parts[1].id, last = { part: p, at: rest(b) }, v = { type: 'model' as const, body: b.id, shows: [last] };
    const q = quizModel(v, [`${p}`, `${p}`]) as typeof v; expect(q.shows.length, b.id).toBe(2); expect(q.shows[0].part, b.id).toBe('');
    const bare = quizModel(v) as typeof v; expect(bare.shows[0].part).toBe(''); expect(bare.shows[1]).toEqual(last);
  }
});
