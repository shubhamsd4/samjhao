/** What one teacher hears, another may bring up: once, and saying who told them. */
import { expect, it, vi } from 'vitest';
const asked = vi.hoisted(() => [] as string[]);
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => true, claude: async (_l: string, system: string) => { asked.push(system); return JSON.stringify({ begin: 'Dadi ne bataya aapko cricket pasand hai.', hook: 'Six kab lagta hai?', promise: 'Aap bata paenge.' }); } }));
import { Memory } from '../server/memory.ts';
import { cues } from '../server/cues.ts';
import { opening, newLesson } from '../server/lesson.ts';

const cricket = { type: 'interest' as const, fact: 'Likes cricket.', quote: 'cricket pasand hai' };
it('passes an interest to every other teacher, once each', () => {
  const m = new Memory(':memory:'), id = m.save('a', { ...cricket, teacher: 'dadi' });
  expect(m.handed('a', 'dadi')).toBeNull(); expect(m.handed('b', 'kabir')).toBeNull();
  expect(m.handed('a', 'kabir')).toEqual({ id, fact: 'Likes cricket.', from: 'dadi' });
  m.told('a', id, 'kabir'); expect(m.handed('a', 'kabir')).toBeNull(); expect(m.handed('a', 'rao')?.from).toBe('dadi');
});
it('never claims that a teacher heard what the learner wrote down', () => {
  const m = new Memory(':memory:'), id = m.save('a', cricket); expect(m.handed('a', 'kabir')).toBeNull();
  const by = m.save('a', { ...cricket, fact: 'Likes chess.', teacher: 'dadi' }); m.edit('a', by, 'Likes carrom.'); expect(m.handed('a', 'kabir')).toBeNull(); expect(id).not.toBe(by);
});
it('passes on only what they enjoy, and nothing that was deleted', () => {
  const m = new Memory(':memory:'); m.save('a', { type: 'life', fact: 'Has a dog.', quote: 'dog', teacher: 'dadi' }); expect(m.handed('a', 'kabir')).toBeNull();
  const id = m.save('a', { ...cricket, teacher: 'dadi' }); m.forget('a', [id]); expect(m.handed('a', 'kabir')).toBeNull();
});
it('comes along when they log in', () => {
  const m = new Memory(':memory:'), id = m.save('a', { ...cricket, teacher: 'dadi' }); m.told('a', id, 'rao'); m.move('a', 'b');
  expect(m.handed('b', 'kabir')?.from).toBe('dadi'); expect(m.handed('b', 'rao')).toBeNull();
});
it('names who told them in the first words, and opens the lesson with it', async () => {
  await cues(null, ['begin'], { step: -1, told: { from: 'Dadi', fact: 'Likes cricket.' } }, { lang: 'hinglish', teacher: 'kabir' }); expect(asked.at(-1)).toContain('Dadi told you this about them: "Likes cricket."');
  await cues(null, ['begin'], { step: -1 }, { lang: 'hinglish', teacher: 'kabir' }); expect(asked.at(-1)).not.toContain('told you this');
  await opening(newLesson([], 'hinglish', 'kabir'), 'Projectile motion', false, 'Likes cricket.'); expect(asked.at(-1)).toContain('Likes cricket.');
});
