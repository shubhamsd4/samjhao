/** A lesson starts with a voice, also when everything takes long. */
import { afterEach, expect, it, vi } from 'vitest';
import { FakeVoice, line, lessonOf, tick } from './fake.ts';
import { Tutor } from '../src/lib/tutor.ts';

afterEach(() => { vi.useRealTimers(); });
const late = <T>(ms: number, x: T) => new Promise<T>((r) => { setTimeout(() => r(x), ms); });
it('says the words that were written while they typed, even when they come late', async () => {
  vi.useFakeTimers(); const voice = new FakeVoice();
  const t = new Tutor(voice, { cues: (_i: string, k: string[]) => late(6000, Object.fromEntries(k.map((x) => [x, line(x)]))), reply: async () => {}, judge: async () => ({ verdict: 'yes', line: line('J') }), draw: async () => {} } as never);
  void t.run(0, () => {}, true, late(5000, line('BEGIN'))); t.progress({ type: 'read', lesson: { ...lessonOf(2), steps: [], intro: [] } });
  await tick(5100); expect(voice.said).toEqual(['BEGIN']); t.progress({ type: 'intro', lines: [line('INTRO')] });
  await tick(3000); expect(voice.said).toEqual(['BEGIN', 'INTRO']); await tick(1500); expect(voice.said).toEqual(['BEGIN', 'INTRO', 'drawing']); t.close();
});
