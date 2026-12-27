/** What they ask of the lesson before it has begun: it is read with what they say about themselves. The model is faked. */
import { expect, it, vi } from 'vitest';
const ai = vi.hoisted(() => ({ says: {} as Record<string, unknown>, asked: '' }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => true, claude: async (_: string, _s: string, words: string) => { ai.asked = words; return JSON.stringify(ai.says); } }));
import { refit } from '../server/pitch.ts';
import type { Pitch } from '../shared/level.ts';
const p: Pitch = { subject: 'History', level: 'some', age: 'teen', aim: 'Explain it.', sure: false };
const says = { told: false, said_level: false, level: 'some', age: 'teen', aim: '', knows: [], gaps: [], other_plan: false, rest: '' };
const read = (more: object) => { ai.says = { ...says, ...more }; return refit('French Revolution', ['a', 'b'], p, [{ asked: '', heard: 'sirf do main baatein' }]); };

it('keeps a wish even when it says nothing about them, and leaves who the lesson is for alone', async () => {
  expect(await read({ rest: 'Only two main points.' })).toEqual({ pitch: p, knows: [], gaps: [], said: false, changed: false, rest: 'Only two main points.' });
  expect(ai.asked).toContain('sirf do main baatein');
});
it('keeps it next to what they told', async () => {
  expect(await read({ told: true, level: 'new', said_level: true, rest: ' In detail. ' })).toMatchObject({ changed: true, rest: 'In detail.', pitch: { level: 'new' } });
});
it('is nothing when they said nothing useful', async () => { expect(await read({})).toBeNull(); });
