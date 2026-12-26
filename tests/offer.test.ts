import { beforeEach, describe, expect, it, vi } from 'vitest';
const ai = vi.hoisted(() => ({ asks: [] as { ask: string; from: number }[], seen: [] as string[], down: false, during: () => {} }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => true, claude: async (_l: string, _s: string, user: string) => { ai.seen.push(user); await Promise.resolve(); ai.during(); if (ai.down) throw new Error('down'); return JSON.stringify({ asks: ai.asks }); } }));
import { Memory } from '../server/memory.ts';
import { offer, pickAsks, reasons } from '../server/offer.ts';

const A = 'learner-aaaaaaaaaaaa', GOOD = [{ ask: 'Spin ball kyun ghoomti hai?', from: 0 }, { ask: 'Ice par pair kyun phisalta hai?', from: 1 }, { ask: 'Bat ka sweet spot kya hai?', from: 0 }];
const cricket = (m: Memory) => m.save(A, { type: 'interest', fact: 'Enjoys playing cricket.', quote: 'cricket' });
const friction = (m: Memory) => m.note(A, { lesson: 'l1', title: 'Friction', covered: 'Friction acts against sliding.', mixed: 'Thought friction pushes forward.', helped: '' });
beforeEach(() => { Object.assign(ai, { asks: GOOD, seen: [], down: false, during: () => {} }); });

describe('questions for the start page', () => {
  it('asks nobody anything when nothing is known', async () => { const m = new Memory(':memory:'); expect(await offer(A, 'hinglish', m)).toEqual([]); expect(await offer('nobody-1', 'hinglish', m)).toEqual([]); expect(ai.seen).toEqual([]); });
  it('comes from interests, goals and lessons, and never from their life or how they learn', () => {
    const m = new Memory(':memory:'); cricket(m); friction(m);
    m.save(A, { type: 'life', fact: 'Lives with an uncle.', quote: 'x y' }); m.save(A, { type: 'learning', fact: 'Likes pictures more.', quote: 'x y' }); m.save(A, { type: 'goal', fact: 'Worried about a doctor visit.', quote: 'x y' }); m.save(A, { type: 'plan', fact: 'Has a physics test.', quote: 'test', days: 3 });
    m.went(A, { lesson: 'l2', step: 's', title: 'Computers', idea: 'What RAM does', outcome: 'missed' });
    const all = reasons(A, m).join('\n');
    for (const x of ['cricket', 'Thought friction pushes forward', 'physics test. (in about 3 days)', '"Computers"', 'What RAM does']) expect(all).toContain(x);
    for (const x of ['uncle', 'pictures', 'doctor']) expect(all).not.toContain(x);
  });
  it('is written once for a day, and only once when asked twice together', async () => {
    const m = new Memory(':memory:'); cricket(m); friction(m);
    const [a, b] = await Promise.all([offer(A, 'hinglish', m), offer(A, 'hinglish', m)]);
    expect(a).toEqual([GOOD[0].ask, GOOD[1].ask, GOOD[2].ask]); expect(b).toEqual(a); expect(await offer(A, 'hinglish', m)).toEqual(a); expect(ai.seen).toHaveLength(1);
    expect(await offer(A, 'en', m)).toEqual(a); expect(ai.seen).toHaveLength(2);
  });
  it('is written again when something new is known, and other ones than before', async () => {
    const m = new Memory(':memory:'); cricket(m); await offer(A, 'hinglish', m); friction(m); await offer(A, 'hinglish', m);
    expect(ai.seen).toHaveLength(2); expect(ai.seen[1]).toContain('Spin ball kyun');
  });
  it('goes away with what it was made from', async () => {
    const m = new Memory(':memory:'), id = cricket(m); friction(m); await offer(A, 'hinglish', m); m.forget(A, [id]); expect(m.offered(A, 'hinglish')).toBeNull();
    await offer(A, 'hinglish', m); m.unnote(A, 'l1'); expect(m.offered(A, 'hinglish')).toBeNull();
    cricket(m); await offer(A, 'hinglish', m); m.forgetAll(A); expect(m.offered(A, 'hinglish')).toBeNull();
  });
  it('shows nothing made from a fact that was deleted while it was being written', async () => { const m = new Memory(':memory:'), id = cricket(m); friction(m); ai.during = () => { m.forget(A, [id]); }; expect(await offer(A, 'hinglish', m)).toEqual([]); expect(m.offered(A, 'hinglish')).toBeNull(); });
  it('gives nothing, and tries again later, when it cannot be written', async () => { const m = new Memory(':memory:'); cricket(m); ai.down = true; expect(await offer(A, 'hinglish', m)).toEqual([]); ai.down = false; expect(await offer(A, 'hinglish', m)).toHaveLength(2); });
  it('keeps only short questions, in the right script, that rest on something', () => {
    const q = (ask: string, from = 0) => ({ ask, from });
    expect(pickAsks([q('Why does a ball spin?', 7), q('Balls spin.'), q('Why '.repeat(30) + '?'), q('Why does a ball swing?'), q('why does a ball swing?'), q('What is a loan?', 1), q('Why is ice slippery?', 1), q('गेंद क्यों घूमती है?', 2)], 3, 'en')).toEqual(['Why does a ball swing?', 'Why is ice slippery?']);
    expect(pickAsks([q('Why does a ball swing?'), q('गेंद क्यों घूमती है?')], 1, 'hi')).toEqual(['गेंद क्यों घूमती है?']);
    expect(pickAsks([q('गेंद क्यों घूमती है?')], 1, 'hinglish')[0]).toMatch(/^[ -~]+\?$/);
  });
});
