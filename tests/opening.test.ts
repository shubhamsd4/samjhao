/** The very first question can be met with anything. The lesson still starts. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { lessonOf, line, start, tick, upTo } from './fake.ts';

beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
it('explains to someone who did not understand the first question, and then begins', async () => {
  let asked = 0; const x = start(lessonOf(2), { wonder: async () => (asked++ ? null : line('WHY THIS TOPIC')) });
  await upTo(() => x.voice.said.includes('WHY THIS TOPIC'), 'the question'); await tick(3000);
  x.t.onStart(); x.t.onPartial('Mujhe samajh nahi aaya'); x.t.onFinal('Mujhe samajh nahi aaya, ek baar phir se samjhao.');
  await upTo(() => x.voice.said.some((s) => s.startsWith('ANSWER')), 'an answer'); const from = Date.now();
  await upTo(() => x.voice.said.includes('i1 line 1'), 'the lesson'); expect(Date.now() - from).toBeLessThan(12_000); x.t.close();
});
