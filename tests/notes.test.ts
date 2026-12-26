import { beforeEach, describe, expect, it, vi } from 'vitest';
const ai = vi.hoisted(() => ({ note: {} as object | null, seen: [] as string[], asked: 'क्या?', prism: {} as Record<string, number>, during: () => {} }));
vi.mock('../server/sarvam.ts', async (real) => ({ ...(await real() as object), prism: async (_s: string, q: object) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: ai.prism[k] ?? (k[0] === 't' ? 1 : 0) }])) }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => true, claude: async (label: string, _s: string, user: string) => { ai.seen.push(user); ai.during(); if (label === 'wonder') return JSON.stringify({ ask: ai.asked }); if (!ai.note) throw new Error('down'); return JSON.stringify(ai.note); } }));
import { DAY, Memory, MOST_NOTES, memory } from '../server/memory.ts';
import { earlier, noteLesson, recall, related } from '../server/notes.ts';
import { forFast, forLesson } from '../server/context.ts';
import { question, wonder } from '../server/student.ts';
import { forgetSessions, session } from '../server/session.ts';
import { runTool, type Hand } from '../server/tools.ts';
import { lessonOf } from './fake.ts';

let n = 0;
const who = () => `note-student-${++n}`.padEnd(20, '0'), FRICTION = { title: 'Friction', covered: 'How friction acts against sliding.', mixed: 'Thought friction pushes the way the box slides.', helped: 'An arrow drawn on the box.' };
const played = (how: 'first' | 'second' | 'missed' | 'skipped', answer = {}, id = 'here') => { const l = { ...lessonOf(2), id, title: 'Friction' }, s = session(id, who()); s.went.set(l.steps[0].id, how); s.answers.set(l.steps[0].id, { idea: l.steps[0].idea, ...answer }); s.news = true; return { l, s, notes: () => memory().notes(s.student) }; };
beforeEach(() => { ai.note = FRICTION; ai.seen = []; ai.prism = {}; ai.during = () => {}; });

describe('the note about a lesson', () => {
  it('rests on what they answered, and is written once', async () => {
    const { l, s, notes } = played('second', { quiz: 'wrong', picked: 'The same way', explained: 'it helps it slide', verdict: 'no' });
    memory().heard(s.student, 'here', 'arrow bana ke dikhao', 'x'); memory().heard(s.student, 'other', 'SOMETHING ELSE', 'x');
    await noteLesson(l, s); await noteLesson(l, s);
    expect(ai.seen).toHaveLength(1); for (const t of ['The same way', 'it helps it slide', 'arrow bana ke', 'second try']) expect(ai.seen[0]).toContain(t); expect(ai.seen[0]).not.toContain('SOMETHING ELSE');
    expect(notes()).toMatchObject([FRICTION]);
  });
  it('claims no mix-up when everything was right', async () => { const { l, s, notes } = played('first', { quiz: 'right' }); await noteLesson(l, s); expect(notes()[0]).toMatchObject({ mixed: '', helped: '' }); });
  it('writes nothing about a lesson that was only skipped through, or for someone unknown', async () => {
    const a = played('skipped'); await noteLesson(a.l, a.s); const s = session('here', 'nobody-1'); Object.assign(s, { news: true, went: a.s.went }); s.went.set(a.l.steps[0].id, 'first'); await noteLesson(a.l, s); expect(ai.seen).toEqual([]);
  });
  it('drops a line that is private or was not shown', async () => { ai.prism = { p_helped: 0.9, t_mixed: 0.1 }; const { l, s, notes } = played('missed'); await noteLesson(l, s); expect(notes()[0]).toMatchObject({ mixed: '', helped: '', covered: FRICTION.covered }); });
  it('tries again later when it could not be written', async () => { ai.note = null; const { l, s, notes } = played('missed'); await noteLesson(l, s); expect(notes()).toEqual([]); ai.note = FRICTION; await noteLesson(l, s); expect(notes()).toHaveLength(1); });
  it('stays away when everything was deleted while it was being written', async () => { const { l, s, notes } = played('missed'); ai.during = () => { memory().forgetAll(s.student); forgetSessions(s.student); }; await noteLesson(l, s); expect(notes()).toEqual([]); });
});

describe('keeping notes', () => {
  it('has one for each lesson, no more than fit, and never another learner’s', () => {
    const m = new Memory(':memory:'); for (let i = 0; i < MOST_NOTES + 5; i++) m.note('a', { ...FRICTION, lesson: `l${i}` }); m.note('a', { ...FRICTION, lesson: 'l44', helped: 'new' });
    expect(m.notes('a')).toHaveLength(MOST_NOTES); expect(m.notes('a').find((x) => x.lesson === 'l44')?.helped).toBe('new'); expect(m.notes('b')).toEqual([]); expect(m.unnote('b', 'l44')).toBe(false);
    m.move('a', 'c'); expect(m.notes('c')).toHaveLength(MOST_NOTES); expect(m.notes('a')).toEqual([]); m.forgetAll('c'); expect(m.notes('c')).toEqual([]);
  });
  it('goes when they ask for everything to be forgotten', async () => {
    const s = session('f', who()); memory().note(s.student, { ...FRICTION, lesson: 'x' }); memory().save(s.student, { type: 'life', fact: 'Has a dog.', quote: 'dog' });
    const h = { turn: 't', l: lessonOf(2), m: { step: 0, stage: 'teach', line: '', history: [] }, heard: 'sab bhool jao', s, tell: () => {}, lines: [], slides: [], after: {} } as unknown as Hand;
    ai.prism = { n0: 0.9 }; await runTool('forget', { text: 'the friction lesson' }, h); expect([memory().notes(s.student).length, memory().facts(s.student).length]).toEqual([0, 1]);
    memory().note(s.student, { ...FRICTION, lesson: 'x' }); ai.prism = { all: 1 }; await runTool('forget', { text: 'everything' }, h); expect([memory().notes(s.student), memory().facts(s.student)]).toEqual([[], []]);
  });
});

describe('the next lesson', () => {
  const m = new Memory(':memory:'); m.note('a', { ...FRICTION, lesson: 'old' });
  it('is written from where the last one on this subject ended', () => { expect(forLesson('a', 'Friction kya hai', '', m)).toContain('pushes the way the box slides'); expect(forLesson('a', 'Photosynthesis kya hai', '', m)).toBe(''); expect(related(m.notes('a'), 'kya hota hai')).toEqual([]); });
  it('lets the teacher say what they did last time', () => { expect(earlier(session('new', 'a'), 'pichli baar kya padha', m)).toContain('Friction'); const s = session('old', 'a'); s.went.set('x', 'first'); expect(earlier(s, 'friction', m)).toBe(''); });
  it('begins with one question about the mix-up, once', async () => {
    const s = session('next', who()); memory().note(s.student, { ...FRICTION, lesson: 'old' }); const l = { ...lessonOf(2), title: 'Friction on slopes' };
    expect(wonder(s, 'start', memory(), Date.now(), l.title)?.topic).toBe('last_time');
    ai.asked = 'फिसलते box पर friction किस तरफ लगता है?'; const q = await question(l, s, 'start', { step: -1, line: '', recent: [] }); expect(q?.say).toContain('friction'); expect(ai.seen.at(-1)).toContain('pushes the way the box slides');
    expect(forFast(l, { step: 0, stage: 'teach', line: '', history: [] }, 'ulti taraf', s, 'T', 'F').user).toMatch(/TO WARM UP.*\n.*say in one or two short sentences what is right/);
    expect(recall(s, l.title)).toBeNull(); expect(wonder(session('later', s.student), 'start', memory(), Date.now(), l.title)?.topic).toBe('why');
  });
  it('leaves an old one alone unless it is the same subject', () => { const now = Date.now() + 10 * DAY, s = session('z', 'a'); expect(recall(s, 'Photosynthesis', m, now)).toBeNull(); expect(recall(s, 'Friction', m, now)?.lesson).toBe('old'); expect(recall(s, 'Photosynthesis', m)?.lesson).toBe('old'); });
});
