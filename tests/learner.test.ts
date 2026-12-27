import { describe, expect, it } from 'vitest';
import { answered, forQuestions, setLevel, upToDate } from '../server/learner.ts';
import { Memory } from '../server/memory.ts';
import type { Lesson } from '../shared/types.ts';

let n = 0;
const lesson = (level = 'new') => ({ id: `L${++n}`, title: 'T', sources: [], steps: [], pitch: { subject: 'Physics', level, age: 'adult', aim: '', sure: false } }) as unknown as Lesson;
describe('who reads by themselves', () => {
  it('keeps what they said, for the next PDF on the same subject', () => { const m = new Memory(':memory:'), a = lesson(), b = lesson(); setLevel(a, 'u', 'strong', true, m); expect(a.pitch).toMatchObject({ level: 'strong', sure: true }); expect(upToDate(b, 'u', m)).toMatchObject({ level: 'strong', sure: true }); });
  it('what they said counts for more than how they ask', () => { const m = new Memory(':memory:'), l = lesson(); setLevel(l, 'u', 'some', true, m); setLevel(l, 'u', 'new', false, m); expect(l.pitch!.level).toBe('some'); });
  it('fits a visitor without an account too, and keeps nothing of it', () => { const m = new Memory(':memory:'), l = lesson(); setLevel(l, 'nobody-1', 'strong', true, m); expect(l.pitch!.level).toBe('strong'); expect(m.skills('nobody-1')).toEqual([]); });
  it('makes questions harder after right answers and easier after wrong ones', () => {
    const m = new Memory(':memory:'), l = lesson(), k = lesson(); for (let i = 0; i < 3; i++) { answered(l, 'u', '', true, m); answered(k, 'u', '', false, m); }
    expect(forQuestions(l, 'u', m)).toContain('clearly harder'); expect(forQuestions(k, 'u', m)).toContain('easier'); expect(forQuestions(lesson(), 'u', m)).not.toMatch(/harder|easier/);
  });
  it('learns from right and wrong answers, and moves them up when enough is clear', () => {
    const m = new Memory(':memory:'), l = lesson(); answered(l, 'u', 'static friction', false, m); expect(forQuestions(l, 'u', m)).toContain('Not clear yet: static friction');
    for (const x of ['normal force', 'rolling wheels', 'surface area', 'air drag', 'brake heat', 'banked curves']) answered(l, 'u', x, true, m);
    expect(l.pitch!.level).toBe('some'); expect(forQuestions(l, 'u', m)).toContain('They know the basics');
  });
  it('keeps nothing private', () => { const m = new Memory(':memory:'), l = lesson(); answered(l, 'u', 'my password', false, m); expect(m.skills('u')).toEqual([]); });
});
