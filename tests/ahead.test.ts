import { afterEach, expect, it, vi } from 'vitest';
import { lessonOf, start, tick } from './fake.ts';
afterEach(() => { vi.useRealTimers(); });
const open = async () => { const begun: string[] = [], replied: string[] = []; const x = start(lessonOf(2), { ahead: (_i, h) => { begun.push(h); }, reply: async (_i, h, _w, each) => { replied.push(h); each({ part: 'end', reply: { do: 'unclear' } }); } }); await tick(5000); return { ...x, begun, replied }; };
const loud = async (t: { onLevel: (p: number) => void }, p: number, ms: number) => { for (let i = 0; i < ms / 100; i++) { t.onLevel(p); await tick(100); } };
it('begins the answer once the learner goes quiet, and again if more words come, but only answers the finished sentence', async () => {
  const { t, begun, replied } = await open();
  t.onStart(); await loud(t, 0.4, 600); t.onPartial('Glass mein light'); await loud(t, 0.4, 500); expect(begun).toEqual([]);
  t.onPartial('Glass mein light kitni'); await loud(t, 0.001, 200); t.onPartial('Glass mein light kitni slow hoti hai'); await loud(t, 0.001, 400);
  expect(begun).toEqual(['Glass mein light kitni', 'Glass mein light kitni slow hoti hai']); expect(replied).toEqual([]);
  t.onFinal('Glass mein light kitni slow hoti hai?'); await tick(50); expect(replied).toEqual(['Glass mein light kitni slow hoti hai?']);
});
it('does not begin one for a command, a nod or a sentence that is clearly not finished', async () => {
  const { t, begun } = await open(); t.onStart(); await loud(t, 0.4, 300);
  for (const w of ['aage badho', 'theek hai', 'light slow hoti hai kyunki']) { t.onPartial(w); await loud(t, 0.001, 400); await loud(t, 0.4, 100); }
  expect(begun).toEqual([]);
});
