import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../server/env.ts', async (real) => ({ ...(await real() as object), env: (n: string) => process.env[n] ?? '' }));

let file = '';
const NAMES = ['SAMJHAO_LEDGER', 'SAMJHAO_BUDGET_USD', 'SAMJHAO_DAY_USD', 'SAMJHAO_VISITOR_USD', 'RENDER'];
/** The budget as a server that has just started sees it. */
const open = async (e: Record<string, string> = {}) => { vi.resetModules(); Object.assign(process.env, { SAMJHAO_LEDGER: file, SAMJHAO_BUDGET_USD: '40', ...e }); return import('../server/budget.ts'); };
const ONLINE = { SAMJHAO_DAY_USD: '10', SAMJHAO_VISITOR_USD: '3' };
beforeEach(() => { file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'spend-')), 'spend.jsonl'); vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-12-27T06:00:00Z') }); });
afterEach(() => { vi.useRealTimers(); NAMES.forEach((n) => delete process.env[n]); });

describe('what is spent', () => {
  it('has no daily limit on this computer', async () => {
    const b = await open();
    b.payFor({ visitor: 'a', address: '1' }, () => { b.record('x', { usd: 39 }); expect(() => b.guard()).not.toThrow(); b.record('x', { usd: 1 }); expect(() => b.guard()).toThrow(/SAMJHAO_BUDGET_USD/); });
  });

  it('stops one visitor for the day and nobody else, also after a restart', async () => {
    let b = await open(ONLINE);
    b.payFor({ visitor: 'a', address: '1' }, () => { b.guard(); b.record('x', { usd: 3 }); expect(() => b.guard()).toThrow('You have used your free lessons for today'); });
    b = await open(ONLINE);
    b.payFor({ visitor: 'a', address: '2' }, () => expect(() => b.guard()).toThrow(/for today/));
    b.payFor({ visitor: 'b', address: '1' }, () => expect(() => b.guard()).not.toThrow());
    // The next day in India begins at 18:30 here.
    vi.setSystemTime(Date.parse('2026-12-27T18:31:00Z'));
    b.payFor({ visitor: 'a', address: '1' }, () => expect(() => b.guard()).not.toThrow());
  });

  it('stops someone who keeps making up new visitors from one address', async () => {
    const b = await open(ONLINE);
    for (const v of ['a', 'b', 'c', 'd']) b.payFor({ visitor: v, address: '1' }, () => b.record('x', { usd: 2.3 }));
    b.payFor({ visitor: 'new', address: '1' }, () => expect(() => b.guard()).toThrow(/for today/));
    b.payFor({ visitor: 'new', address: '2' }, () => expect(() => b.guard()).not.toThrow());
  });

  it('stops everyone when the day is used up', async () => {
    const b = await open(ONLINE);
    for (let i = 0; i < 5; i++) b.payFor({ visitor: `v${i}`, address: `${i}` }, () => b.record('x', { usd: 2 }));
    b.payFor({ visitor: 'z', address: 'z' }, () => expect(() => b.guard()).toThrow('Today’s free lessons are used up'));
  });

  it('is counted for whoever started it, also when it ends later, and never names them', async () => {
    const b = await open(ONLINE);
    await b.payFor({ visitor: 'student-one', address: '10.1.2.3' }, async () => { await new Promise((r) => setTimeout(r, 5)); b.record('x', { usd: 1 }); });
    const text = fs.readFileSync(file, 'utf8');
    expect(JSON.parse(text).who).toHaveLength(2); expect(text).not.toMatch(/student-one|10\.1\.2\.3/);
  });

  it('believes the address in the header only online', async () => {
    const { addressOf } = await import('../server/address.ts');
    const req = { headers: { 'x-forwarded-for': '9.9.9.9, 10.0.0.1' }, socket: { remoteAddress: '127.0.0.1' } } as any;
    expect(addressOf(req)).toBe('127.0.0.1');
    process.env.RENDER = 'true';
    expect(addressOf(req)).toBe('9.9.9.9');
  });
});
