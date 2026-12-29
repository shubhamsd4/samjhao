import { describe, expect, it } from 'vitest';
import { formula, words } from '../shared/play/expr.ts';
import { Model, problems, readRow, type Row } from '../shared/play/scene.ts';
import { BALL, BOAT, CROP, MONEY, RAIN } from '../shared/play/examples.ts';

const run = (s: string, v: Record<string, number> = {}) => formula(s).run((id) => v[id] ?? 0);
const rows = (x: unknown[]) => x.map((r) => readRow(JSON.stringify(r))).filter(Boolean) as Row[];
const model = (x: unknown[]) => { const m = new Model(); rows(x).forEach((r) => m.add(r)); return m; };
const wait = (m: Model, s: number) => { const said: string[] = []; for (let i = 0; i < s * 60; i++) said.push(...m.step(1 / 60)); return said; };

describe('formulas', () => {
  it.each([['1 + 2 * 3', 7], ['-2 ^ 2', -4], ['2 ^ 3 ^ 2', 512], ['(1 + 2) * 3', 9], ['10 - 3 - 2', 5], ['sin(90)', 1], ['x > 2 ? 5 : 6', 5], ['x > 2 && x < 3', 0], ['clamp(x, 0, 2)', 2], ['7 % 4', 3], ['1 / 0', 0], ['!x', 0]])('%s', (s, n) => expect(run(s, { x: 3 })).toBeCloseTo(n));
  it.each(['constructor()', 'a.b', 'x[0]', 'alert(1); 2', '__proto__(1)', '1 +', 'toString()', '"a"', 'x = 2'])('refuses %s', (s) => expect(() => formula(s)).toThrow());
  it('writes numbers into text', () => expect(words('{x} of {x * 100000} km').run(() => 1.25)).toBe('1.3 of 1,25,000 km'));
});
describe('scenes', () => {
  it.each([['ball', BALL], ['rain', RAIN], ['money', MONEY], ['boat', BOAT], ['crop', CROP]] as const)('%s is complete and has nothing wrong', (_n, s) => { expect(rows(s as any)).toHaveLength(s.length); expect(problems(rows(s as any).filter((r) => r.k !== 'pic'))).toEqual([]); });
  it('drops a ball as long as nature does, and stops', () => {
    const m = model(BALL); wait(m, 1); expect(m.get('fall')).toBe(0);
    m.go({}); let t = 0; while (!m.get('ground') && t < 5) { m.step(1 / 60); t += 1 / 60; }
    expect(t).toBeCloseTo(Math.sqrt((2 * 8) / 9.8), 1); expect(wait(m, 2)).toEqual([]); expect(m.running).toBe(false); expect(m.get('fall')).toBe(8);
  });
  it('says something once, when the learner has made it true', () => { const m = model(BALL); m.step(0.01); m.set('g', 1.6); m.go(); expect(wait(m, 6)).toHaveLength(1); });
  it('stops what friction stops, without shaking', () => {
    const m = model([{ k: 'scene', title: 'x', mode: 'go' }, { k: 'state', id: 'v', start: 5, rate: '-3 * sign(v)' }, { k: 'state', id: 'x', start: 0, rate: 'v' }, { k: 'thing', id: 'a', kind: 'disc', x: '10 + x' }]);
    m.go(); wait(m, 4); expect(m.get('v')).toBe(0); expect(m.get('x')).toBeCloseTo(25 / 6, 1);
  });
  it('keeps a slider inside its ends', () => { const m = model(MONEY); m.set('yr', 99); expect(m.get('yr')).toBe(20); });
  it('survives a formula that needs itself', () => { const m = model([{ k: 'calc', id: 'a', be: 'b + 1' }, { k: 'calc', id: 'b', be: 'a + 1' }]); expect(Number.isFinite(m.get('a'))).toBe(true); });
  it('finds what is wrong', () => {
    const bad = (extra: unknown[], drop = '') => problems(rows([...MONEY.filter((r: any) => r.k !== drop), ...extra])).join(' ');
    expect(bad([{ k: 'thing', id: 'z', kind: 'disc', x: 'nope' }])).toContain('"nope"');
    expect(bad([{ k: 'var', id: 'idle', label: 'x', min: 0, max: 1, value: 0 }])).toContain('"idle" changes no thing');
    expect(bad([{ k: 'thing', id: 'z', kind: 'disc', x: 150 }])).toContain('outside');
    expect(bad([], 'try')).toContain('no try');
    expect(problems(rows(BALL.map((r: any) => (r.id === 'v' ? { ...r, rate: 0 } : r)))).join(' ')).toContain('Nothing moves');
    expect(bad([{ k: 'tell', if: 'day > 1', say: 'दस' }])).toContain('already true');
    expect(problems(rows([...MONEY, { k: 'tell', if: 'day > 190', say: 'Bahut paisa' }]), 'hi').join(' ')).toContain('Devanagari');
  });
  it('drops rows that are not rows', () => { for (const x of ['', 'hello', '{"k":"thing"}', '{"k":"thing","id":"a","kind":"script"}', '{"k":"var","id":"a b","min":0,"max":1,"value":0}', '{"k":"calc","id":"a","be":"fetch(1)"}']) expect(readRow(x)).toBeNull(); });
});
