/** Lessons at each person's own level: what is kept about what they know, what is asked, and how a lesson is made anew. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { masked } from '../server/smith.ts';
import { line, lessonOf, start, tick, upTo } from './fake.ts';
import { Memory } from '../server/memory.ts';
import { ACCOUNT, Accounts, accounts } from '../server/accounts.ts';
import { aboutThem, forPitch } from '../server/context.ts';
import { pitchRules, readPitch, skillsLine, skillsOn } from '../server/pitch.ts';
import { session } from '../server/session.ts';
import { wonder } from '../server/student.ts';
import { checked } from '../server/lesson.ts';
import type { Pitch } from '../shared/level.ts';
import type { Progress } from '../shared/types.ts';

const pitch = (p: Partial<Pitch> = {}): Pitch => ({ subject: 'Investing', level: 'new', age: 'adult', aim: 'Decide whether to buy shares.', sure: false, ...p });
const who = () => `guest-${randomUUID()}`;
afterEach(() => { vi.useRealTimers(); });

describe('what they know', () => {
  it('keeps one entry for a subject, and something is either clear or not', () => {
    const m = new Memory(':memory:'); m.practised('a', 'Investing', 'What a share is', 'first', 'new'); m.practised('a', 'investing', 'Dividends', 'missed', 'new');
    expect(m.skills('a')).toMatchObject([{ subject: 'Investing', level: '', said: false, knows: ['What a share is'], gaps: ['Dividends'] }]);
    m.practised('a', 'Investing', 'Dividends', 'second', 'new'); m.practised('a', 'Investing', 'Skipped one', 'skipped', 'new'); expect(m.skills('a')[0]).toMatchObject({ knows: ['Dividends', 'What a share is'], gaps: [] });
  });
  it('trusts their own word more than what lessons showed, until they have clearly grown', () => {
    const m = new Memory(':memory:'); m.learn('a', 'Investing', { level: 'new', said: true }); m.learn('a', 'Investing', { level: 'strong' }); expect(m.skills('a')[0].level).toBe('new');
    for (const i of ['one', 'two', 'three', 'four', 'five']) m.practised('a', 'Investing', `Idea ${i}`, 'first', 'new'); expect(m.skills('a')[0]).toMatchObject({ level: 'some', said: false });
    m.setLevel('a', m.skills('a')[0].id, 'strong'); m.practised('a', 'Investing', 'Idea six', 'first', 'new'); expect(m.skills('a')[0]).toMatchObject({ level: 'strong', said: true });
  });
  it('comes along when they log in, and is deleted with everything else', () => {
    const m = new Memory(':memory:'); m.learn('g', 'Optics', { level: 'some', said: true, knows: ['Reflection'] }); m.learn('u', 'optics', { gaps: ['Reflection', 'Lenses'] }); m.move('g', 'u');
    expect(m.skills('g')).toEqual([]); expect(m.skills('u')).toMatchObject([{ level: 'some', said: true, knows: ['Reflection'], gaps: ['Lenses'] }]);
    expect(m.setLevel('x', m.skills('u')[0].id, 'new')).toBe(false); expect(m.unlearn('x', m.skills('u')[0].id)).toBe(false); m.forgetAll('u'); expect(m.skills('u')).toEqual([]);
  });
  it('is given for this subject, on one line that can be taken out of the traces', () => {
    const m = new Memory(':memory:'); m.learn('a', 'Investing', { level: 'some', said: true, knows: ['SIPs'], gaps: ['Taxes'] }); m.learn('a', 'Cooking', { level: 'strong' });
    const t = skillsLine(skillsOn('a', 'investing', '', m)); expect(t).toBe('THEIR SKILLS: Investing: knows the basics (they said so). Understands: SIPs. Not clear yet: Taxes.\n'); expect(skillsOn('a', 'Botany', 'leaves', m)).toEqual([]);
    expect(aboutThem(session('l', 'a'), 'x', m, 'Investing')).toContain('Not clear yet: Taxes');
  });
});

describe('who a lesson is for', () => {
  it('takes an unknown learner for a capable adult', () => { expect(pitchRules()).toContain('An adult.'); expect(pitchRules()).not.toContain('A child:'); expect(pitchRules(pitch({ age: 'child' }))).toContain('A child:'); });
  it('reads only what is whole', () => { expect(readPitch(pitch())).toEqual(pitch()); expect(readPitch({ ...pitch(), level: 'expert' })).toBeUndefined(); expect(readPitch(undefined)).toBeUndefined(); });
  it('uses their life only to tell their age, and says so', () => { const m = new Memory(':memory:'); m.save('a', { type: 'life', fact: 'Is in class 10.', quote: 'class 10' }); expect(forPitch('a', m)).toMatch(/ONLY FOR FILLING IN "learner": Is in class 10\.\nNever write/); expect(forPitch('b', m)).toBe(''); });
  it('changes the level only for what they said', async () => {
    const l = { ...lessonOf(3), pitch: pitch() }, r = { known: [], needs_basic: false, basic_title: '', basic_about: '', pace: 'normal' as const, note: '', level: 'strong' };
    expect((await checked(l, 0, { answers: [], said: ['I trade options for a living'] }, r)).level).toBe('strong'); expect((await checked(l, 0, { answers: [], said: [] }, r)).level).toBeUndefined(); expect((await checked(l, 0, { answers: [], said: ['x'] }, { ...r, level: 'same' })).level).toBeUndefined();
  });
});

describe('questions at the start', () => {
  it('asks how much they know, then what it is for, and no more', () => {
    const m = new Memory(':memory:'), s = session('q', who()); expect(wonder(s, 'start', m, Date.now(), 'Shares', pitch())?.topic).toBe('level');
    s.asked.push({ topic: 'level', text: '?', at: 'start', open: true }); expect(wonder(s, 'start', m, Date.now(), 'Shares', pitch())).toBeNull(); expect(wonder(s, 'start', m, Date.now(), 'Shares', pitch(), true)?.topic).toBe('aim');
    s.asked.push({ topic: 'aim', text: '?', at: 'start', open: true }); expect(wonder(s, 'start', m, Date.now(), 'Shares', pitch(), true)).toBeNull();
  });
  it('never asks what the picked way of learning has told already', () => {
    for (const mode of ['fast', 'exam'] as const) {
      const m = new Memory(':memory:'), s = session(`qm-${mode}`, who()), ask = (at: 'start' | 'end', p?: ReturnType<typeof pitch>, second = false) => wonder(s, at, m, Date.now(), 'Shares', p, second, mode)?.topic;
      expect(ask('start', pitch())).toBe('level'); expect(ask('start', pitch({ sure: true }))).toBeUndefined(); expect(ask('start')).toBeUndefined(); expect(ask('end')).not.toBe('coming');
      s.asked.push({ topic: 'level', text: '?', at: 'start', open: true }); expect(ask('start', pitch(), true)).toBeUndefined();
    }
  });
  it('does not ask what the question or an earlier lesson already told', () => {
    const m = new Memory(':memory:'), s = session('q2', who()); expect(wonder(s, 'start', m, Date.now(), 'Shares', pitch({ sure: true }))?.topic).toBe('why');
    m.learn(s.student, 'Investing', { level: 'some' }); expect(wonder(s, 'start', m, Date.now(), 'Shares', pitch())?.topic).not.toBe('level');
  });
  it('asks once in the lesson whether the depth is right, when that is still open', () => {
    const m = new Memory(':memory:'), s = session('q3', who()); s.went.set('i1', 'first'); expect(wonder(s, 'right', m, Date.now(), '', pitch())?.topic).not.toBe('depth'); s.went.set('i2', 'first'); expect(wonder(s, 'right', m, Date.now(), '', pitch())?.topic).toBe('depth');
    expect(wonder(s, 'right', m, Date.now(), '', pitch({ sure: true }))?.topic).not.toBe('depth');
  });
});

describe('the name from their account', () => {
  it('is the first name, and nothing for guests or odd names', () => {
    const a = new Accounts(':memory:'), n = (name: string) => a.callName(a.enter(randomUUID(), name, 'x@y.z').student);
    expect(n('Asha Rao')).toBe('Asha'); expect(n('S. Meena')).toBe('Meena'); expect(n('Dr Ravi K')).toBe('Ravi'); expect(n('ಸುಮಾ ರಾವ್')).toBe('ಸುಮಾ'); expect(n('user123')).toBe(''); expect(n('You')).toBe(''); expect(a.callName(who())).toBe('');
  });
  it('is hidden in the traces, and so is what they know', () => { const u = accounts().enter(randomUUID(), 'Asha Rao', 'x@y.z'), t = JSON.stringify(masked({ x: 'THEIR NAME: Asha. Say it.\nTHEIR SKILLS: Investing: new.\nWell done, Asha! Ashadh is a month.', y: ['Hi asha'] }, u.student)); expect(t).not.toMatch(/Asha\b|asha\b|Investing/); expect(t).toContain('Ashadh'); });
  it('reaches the teacher', () => { const u = accounts().enter(randomUUID(), 'Asha Rao', 'x@y.z'); expect(u.student.startsWith(ACCOUNT)).toBe(true); const t = aboutThem(session('n', u.student), 'x', new Memory(':memory:')); expect(t).toMatch(/^THEIR NAME: Asha\./); expect(t).not.toMatch(/Rao|x@y/); });
});

describe('a lesson made anew for what they said', () => {
  const late = <T>(ms: number, x: T) => new Promise<T>((r) => { setTimeout(() => r(x), ms); });
  const old = () => ({ ...lessonOf(2), intro: [line('OLD INTRO')] });
  const anew = () => { const l = lessonOf(2, (s) => ({ slide: { ...s.slide, id: `${s.slide.id}-1`, lines: [line(`NEW ${s.id}`), line(`NEW ${s.id} two`)] } as never })); return { ...l, intro: [line('NEW INTRO')] }; };
  const asks = (first: string | null, second: string | null) => vi.fn(async (_i: string, at: string, w: { heard?: string }) => (at !== 'start' ? null : w.heard ? (second && line(second)) : first && line(first)));
  it('asks both, then teaches the new one and never the old one', async () => {
    const wonderer = asks('KNOW?', 'WHY?'), fit = vi.fn(async (_i: string, _s: unknown, each: (p: Progress) => void) => { await late(1500, 0); each({ type: 'refit' }); await late(2500, 0); const l = anew(); each({ type: 'intro', lines: l.intro }); each({ type: 'ready', lesson: l }); });
    const { t, voice, say } = start(old(), { wonder: wonderer as never, fit });
    await upTo(() => voice.said.includes('KNOW?'), 'first question'); await tick(2500); await say('I have done it for years');
    await upTo(() => voice.said.includes('WHY?'), 'second question'); await tick(2500); await say('to plan my retirement');
    await upTo(() => voice.said.includes('NEW i1'), 'new lesson'); expect(voice.said).toContain('NEW INTRO'); expect(voice.said.join()).not.toMatch(/OLD INTRO|i1 line/);
    expect(fit).toHaveBeenCalledTimes(1); expect(fit.mock.calls[0][1]).toEqual([{ asked: 'KNOW?', heard: 'I have done it for years' }, { asked: 'WHY?', heard: 'to plan my retirement' }]); expect(voice.clashes).toBe(0); t.close();
  });
  it('keeps the lesson when the answer fits it, and does not wait long', async () => {
    const { t, voice, say } = start(old(), { wonder: asks('KNOW?', null) as never, fit: async () => { await late(1000, 0); } });
    await upTo(() => voice.said.includes('KNOW?'), 'question'); await tick(2500); await say('nothing at all'); const at = Date.now();
    await upTo(() => voice.said.includes('OLD INTRO'), 'intro'); expect(Date.now() - at).toBeLessThan(8000); await upTo(() => voice.said.includes('i1 line 1'), 'lesson'); t.close();
  });
  it('does not skip the opening because the teacher says "let us begin"', async () => {
    const fit = async (_i: string, _s: unknown, each: (p: Progress) => void) => { await late(300, 0); each({ type: 'refit' }); await late(500, 0); const l = anew(); each({ type: 'intro', lines: l.intro }); each({ type: 'ready', lesson: l }); };
    const { t, voice, say } = start(old(), { wonder: asks('KNOW?', null) as never, fit, reply: async (_l: string, heard: string, _a: unknown, each: (p: never) => void) => { const lines = [line('LET US BEGIN')]; each({ part: 'line', line: lines[0] } as never); each({ part: 'end', reply: { do: 'answer', heard, lines, slides: [], from: 'made', then: 'next' } } as never); } } as never);
    await upTo(() => voice.said.includes('KNOW?'), 'question'); await tick(2500); await say('a bit'); await upTo(() => voice.said.includes('NEW i1'), 'lesson'); expect(voice.said).toContain('LET US BEGIN'); expect(voice.said).toContain('NEW INTRO'); t.close();
  });
  it('starts the right lesson when they are in a hurry', async () => {
    const fit = async (_i: string, _s: unknown, each: (p: Progress) => void) => { await late(3000, 0); each({ type: 'refit' }); await late(500, 0); each({ type: 'ready', lesson: anew() }); };
    const { t, voice, say } = start(old(), { wonder: asks('KNOW?', null) as never, fit }); await upTo(() => voice.said.includes('KNOW?'), 'question'); await tick(2500); await say('ten years'); await tick(200); await say('aage badho');
    await upTo(() => voice.said.includes('NEW i1'), 'new lesson'); expect(voice.said.join()).not.toMatch(/i1 line/); t.close();
  });
  it('goes on by itself when they say nothing, or when it fails', async () => {
    const fit = vi.fn(async () => { throw new Error('no'); }), a = start(old(), { wonder: asks('KNOW?', 'WHY?') as never, fit });
    await upTo(() => a.voice.said.includes('i1 line 1'), 'silence'); expect(fit).not.toHaveBeenCalled(); expect(a.voice.said).not.toContain('WHY?'); a.t.close(); vi.useRealTimers();
    const b = start(old(), { wonder: asks('KNOW?', null) as never, fit }); await upTo(() => b.voice.said.includes('KNOW?'), 'question'); await tick(2500); await b.say('a bit'); await upTo(() => b.voice.said.includes('i1 line 1'), 'after a failure'); b.t.close();
  });
});
