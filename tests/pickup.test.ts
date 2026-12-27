import { beforeEach, expect, it, vi } from 'vitest';
const ai = { asked: [] as { label: string; system: string; user: string }[], says: {} as Record<string, object> };
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => true, claude: async (label: string, system: string, user: string) => { ai.asked.push({ label, system, user }); return JSON.stringify(ai.says[label] ?? {}); } }));
import { around, carryOver, chose, pickup, toCome, whereFrom } from '../server/pickup.ts';
import { question } from '../server/student.ts';
import { session } from '../server/session.ts';
import type { Lesson } from '../shared/types.ts';

const film = (x: Partial<Lesson> = {}) => ({ id: 'v', title: '', kind: 'video', lang: 'hinglish', teacher: 'meera', steps: [], keyterms: [], intro: [], sources: [{ id: 's1', kind: 'video', name: 'Harness', pages: [], moments: Array.from({ length: 60 }, (_, i) => ({ id: `s1m${i}`, start: i * 10, end: i * 10 + 10, text: `Said ${i}.` })) }], ...x }) as unknown as Lesson;
const page = (s: string, n: number) => ({ num: n, label: String(n), ratio: 1.4, blocks: [{ id: `${s}p${n}b1`, kind: 'text', text: `${s} page ${n}.`, box: [0, 0, 1, 1] }] });
const books = (x: Partial<Lesson> = {}) => film({ kind: 'pdf', sources: [{ id: 's1', kind: 'pdf', name: 'a.pdf', moments: [], pages: [1, 2, 3].map((n) => page('s1', n)) }, { id: 's2', kind: 'pdf', name: 'b.pdf', moments: [], pages: [1, 2].map((n) => page('s2', n)) }] as never, ...x });
beforeEach(() => { ai.asked = []; ai.says = {}; });

it('plans a video from the sentence they stopped at', () => {
  const [s] = toCome(film({ from: 305 })); expect(s.moments[0].id).toBe('s1m30'); expect(s.moments.at(-1)!.id).toBe('s1m59');
  expect(toCome(film())[0].moments).toHaveLength(60);
});
it('counts pages on through the next file', () => {
  expect(toCome(books({ from: 3 })).map((s) => s.pages.map((p) => p.blocks[0].text))).toEqual([['s1 page 3.'], ['s2 page 1.', 's2 page 2.']]);
  expect(toCome(books({ from: 5 })).map((s) => s.name)).toEqual(['b.pdf']);
});
it('uses all of it at the very end, past the end, and for a recap', () => {
  for (const x of [film({ from: 590 }), film({ from: 9999 }), film({ from: 305, recap: true })]) expect(toCome(x)[0].moments).toHaveLength(60);
  expect(toCome(books({ from: 57 }))).toHaveLength(2);
});
it('tells the planner where to go on', () => {
  expect(pickup(film())).toBe(''); expect(pickup(film({ from: 331 }))).toMatch(/up to 5:31\. Go on from there/); expect(pickup(film({ from: 331, recap: true }))).toMatch(/FIRST idea is one short recap/); expect(pickup(books({ from: 4 }))).toContain('page 1 of b.pdf');
});
it('knows what was said last and what comes next', () => { const a = around(film({ from: 305 })); expect(a.before).toMatch(/Said 25\..*Said 30\.$/); expect(a.after).toMatch(/^Said 31\./); });
it('asks once whether to go on, and nothing about themselves', async () => {
  ai.says['where from'] = { ask: 'Model और environment तक पहुँचे थे। सीधे आगे चलें, या पहले छोटा recap?' };
  const l = film({ from: 305 }), s = session('pick', 'someone'), w = { step: -1, line: '', recent: [] };
  expect((await question(l, s, 'start', w))!.say).toContain('recap'); expect(ai.asked.map((x) => x.label)).toEqual(['where from']); expect(ai.asked[0].user).toContain('Said 30.');
  expect(await question(l, s, 'start', { ...w, heard: 'haan' })).toBeNull(); expect(ai.asked).toHaveLength(1);
  ai.says['where from'] = { ask: 'चलिए।' }; expect(await whereFrom(l)).toBeNull();
});
it('goes on in the middle, not with a new beginning', async () => {
  ai.says['carry over'] = { say: 'Model वही है, तो फ़र्क कहाँ से आता है?' };
  expect((await carryOver(film({ from: 305 })))[0].say).toContain('Model'); expect(ai.asked[0].system).toMatch(/not a new lesson/); expect(ai.asked[0].user).not.toContain('Said 2.');
  ai.says['carry over'] = { say: '' }; expect(await carryOver(film({ from: 305 }))).toEqual([]);
});
it('takes an odd answer for something else', async () => { ai.says.chose = { choice: 'recap' }; expect(await chose('?', 'recap karo')).toBe('recap'); ai.says.chose = { choice: 'banana' }; expect(await chose('?', 'x')).toBe('other'); });
