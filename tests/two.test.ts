import { unfit } from '../server/cues.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** What the models would say. Each test sets its own. */
const ai = vi.hoisted(() => ({
  fast: [] as string[][], asked: [] as { system: string; user: string }[], prism: (_s: string, q: Record<string, any>) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: 0 }])) as Record<string, any>,
  claude: (_label: string, _system: string, _user: string): string => '{}', loops: [] as { label: string; user: string; tools: string[] }[], loop: [] as { name: string; input: unknown }[][], results: [] as { ok: boolean; text: string }[],
}));
vi.mock('../server/sarvam.ts', async (real) => ({ ...(await real() as object),
  lines: async (a: { system: string; user: string }, on: (r: string) => void) => { ai.asked.push(a); const r = ai.fast.shift(); if (!r) throw new Error('no reply set'); for (const x of r) { await Promise.resolve(); on(x); } },
  chat: async () => { throw new Error('no other writer'); }, prism: async (s: string, q: Record<string, any>) => ai.prism(s, q), startSpeech: () => '' }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => true,
  claude: async (label: string, system: string, user: string, o?: { onText?: (t: string) => void }) => { if (label === 'fast') { ai.asked.push({ system, user }); const t = (ai.fast.shift() ?? []).join('\n'); o?.onText?.(t); return t; } return ai.claude(label, system, user); },
  loop: async (label: string, _s: string, user: string, tools: { name: string }[], run: (t: any) => Promise<{ ok: boolean; text: string; stop?: boolean }>) => {
    ai.loops.push({ label, user, tools: tools.map((t) => t.name) }); const used: string[] = [];
    for (const round of ai.loop) for (const t of round) { used.push(t.name); const r = await run({ id: 'x', ...t }); ai.results.push(r); if (r.stop) return { rounds: 1, tools: used, text: '', ended: 'stopped' }; }
    return { rounds: ai.loop.length + 1, tools: used, text: '', ended: 'done' };
  } }));

import { Memory, DAY, memory, sameFact } from '../server/memory.ts';
import { pickFacts, forFast, forLesson, factText } from '../server/context.ts';
import { keepFacts, lookBack, question, wonder } from '../server/student.ts';
import { readRow, teach, whoAnswers } from '../server/fast.ts';
import { possible, runTool, TOOLS, type Hand } from '../server/tools.ts';
import { decide } from '../server/deep.ts';
import { readSkill, skills, skillsFor } from '../server/skills.ts';
import { session, seen } from '../server/session.ts';
import { lessonOf, start, tick, upTo, line } from './fake.ts';
import { needsTime } from '../src/lib/tutor.ts';
import type { ReplyPart } from '../shared/types.ts';
import { rearrange, type Moment } from '../server/tutor.ts';

let who = 0;
const student = () => `student-number-${++who}`.padEnd(20, '0');
const moment = (m: Partial<Moment> = {}): Moment => ({ step: 0, stage: 'teach', line: 'i1 line 1', history: [], ...m });
const talk = async (rows: string[][], m: Partial<Moment> = {}, heard = 'yeh kya hota hai batao', s = session('l', student()), l = lessonOf(4)) => { ai.fast = rows; const parts: ReplyPart[] = []; const r = await teach(l, moment(m), heard, (p) => parts.push(p), s); return { r, parts, s, l }; };
beforeEach(() => { ai.fast = []; ai.asked = []; ai.loops = []; ai.loop = []; ai.results = []; ai.prism = (_s, q) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: 0 }])); ai.claude = () => '{"facts":[]}'; });
afterEach(() => { vi.useRealTimers(); });

describe('memory', () => {
  it('keeps one row for the same fact, and one learner never sees another', () => {
    const m = new Memory(':memory:');
    const a = m.save('a', { type: 'interest', fact: 'Enjoys playing cricket with friends.', quote: 'cricket' });
    expect(m.save('a', { type: 'interest', fact: 'Enjoys playing cricket with friends', quote: 'cricket' })).toBe(a);
    m.save('a', { type: 'interest', fact: 'Enjoys cooking.', quote: 'khana banana' });
    expect(m.facts('a')).toHaveLength(2); expect(m.facts('b')).toHaveLength(0);
    expect(m.forget('b', [a])).toBe(0); expect(m.facts('a')).toHaveLength(2);
  });
  it('replaces an old fact and drops the summary made from it', () => {
    const m = new Memory(':memory:'), id = m.save('a', { type: 'goal', fact: 'Is preparing for the board exam.', quote: 'board' });
    m.setProfile('a', 'Studies for boards.');
    m.save('a', { type: 'goal', fact: 'Wants to become a pilot.', quote: 'pilot', replaces: id });
    expect(m.facts('a').map((f) => f.fact)).toEqual(['Wants to become a pilot.']); expect(m.profile('a')).toBe('');
  });
  it('forgets for good: the summary and anything still unread go with it', () => {
    const m = new Memory(':memory:'), id = m.save('a', { type: 'life', fact: 'Has a dog.', quote: 'dog' });
    m.setProfile('a', 'Has a dog.'); m.heard('a', 'l', 'mere paas dog hai', '');
    m.forget('a', [id]);
    expect([m.facts('a'), m.profile('a'), m.unread('a')]).toEqual([[], '', []]);
    m.save('a', { type: 'life', fact: 'Has a cat.', quote: 'cat' }); m.went('a', { lesson: 'l', step: 's', title: 't', idea: 'i', outcome: 'missed' }); m.forgetAll('a');
    expect([m.facts('a'), m.record('a')]).toEqual([[], []]);
  });
  it('takes the learner’s own correction, and keeps nothing of the old one', () => {
    const m = new Memory(':memory:'), id = m.save('a', { type: 'plan', fact: 'Has a maths test.', quote: 'maths test hai', days: 3 }), about = m.facts('a')[0].about;
    m.setProfile('a', 'Has a maths test.'); m.heard('a', 'l', 'maths test hai', '');
    expect(m.edit('b', id, 'Not theirs.')).toBe(false); expect(m.facts('a')[0].fact).toBe('Has a maths test.');
    expect(m.edit('a', id, 'Has a physics test.')).toBe(true);
    expect(m.facts('a')).toMatchObject([{ id, type: 'plan', fact: 'Has a physics test.', about }]); expect(JSON.stringify([m.facts('a'), m.profile('a'), m.unread('a')])).not.toContain('maths');
  });
  it('lets a plan go two weeks after its day', () => {
    const m = new Memory(':memory:');
    m.save('a', { type: 'plan', fact: 'Has a maths exam.', quote: 'exam', days: 3 }); m.save('a', { type: 'plan', fact: 'Had a match.', quote: 'match', days: -20 });
    expect(m.facts('a').map((f) => f.fact)).toEqual(['Has a maths exam.']); expect(factText(m.facts('a')[0])).toBe('Has a maths exam. (in about 3 days)');
  });
  it('knows when two facts are the same', () => { expect(sameFact('Likes music.', 'Enjoys music')).toBe(true); expect(sameFact('Enjoys cricket.', 'Enjoys cooking.')).toBe(false); });
});

describe('what is kept', () => {
  const f = (fact: string, quote: string) => ({ type: 'interest' as const, fact, quote });
  it('needs words that were really said', async () => {
    const m = new Memory(':memory:'); ai.prism = (_s, q) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: /^t\d/.test(k) ? 1 : 0 }]));
    const r = await keepFacts('a', [f('Enjoys cricket.', 'mujhe cricket pasand hai'), f('Enjoys chess.', 'chess is great')], m, ['Haan, mujhe cricket pasand hai yaar']);
    expect(m.facts('a').map((x) => x.fact)).toEqual(['Enjoys cricket.']); expect(r.left).toHaveLength(1);
  });
  it('never keeps what is private, by the words or by the meaning', async () => {
    const m = new Memory(':memory:'); ai.prism = (_s, q) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: 1 }]));
    await keepFacts('a', [f('Has diabetes.', 'mujhe diabetes hai'), f('Parents fight a lot.', 'mummy papa ladte hain')], m, ['mujhe diabetes hai', 'mummy papa ladte hain']);
    expect(m.facts('a')).toEqual([]);
  });
});

describe('what the teacher sees', () => {
  it('gets at most five facts, how they learn first', () => {
    const m = new Memory(':memory:');
    ['chess', 'music', 'cricket', 'films', 'drawing', 'dance'].forEach((x) => m.save('a', { type: 'interest', fact: `Enjoys ${x}.`, quote: x }));
    m.save('a', { type: 'learning', fact: 'Understands pictures best.', quote: 'picture' });
    const got = pickFacts(m.facts('a'), 'cricket ball');
    expect(got).toHaveLength(5); expect(got.map((f) => f.fact).slice(0, 2).sort()).toEqual(['Enjoys cricket.', 'Understands pictures best.']);
  });
  it('writes nothing about their life or plans into a lesson', () => {
    const m = new Memory(':memory:');
    m.save('a', { type: 'life', fact: 'Is called Riya.', quote: 'Riya' }); m.save('a', { type: 'plan', fact: 'Has an exam.', quote: 'exam', days: 2 }); m.save('a', { type: 'learning', fact: 'Likes short answers.', quote: 'short' });
    const t = forLesson('a', 'Light', '', m); expect(t).toContain('short answers'); expect(t).not.toMatch(/Riya|exam\b/);
  });
  it('begins the same way every time, so that part can be kept', () => {
    const l = lessonOf(3), s = session('l', student()), a = forFast(l, moment(), 'one', s, 'T', 'F'), b = forFast(l, moment({ history: [{ heard: 'x', said: 'y' }] }), 'two', s, 'T', 'F');
    expect(a.system).toBe(b.system); expect(a.user).not.toBe(b.user);
  });
  it('picks skills by the moment', () => {
    expect(skillsFor(['quiz']).map((s) => s.name)).toEqual(['deciding', 'quiz', 'student']); expect(skillsFor(['teach', 'paused']).map((s) => s.name)).toContain('pause');
    expect(skills().length).toBe(9); expect(() => readSkill('no header')).toThrow();
  });
});

describe('questions about the learner', () => {
  it('asks what is not known, at most twice, and not again after silence', () => {
    const m = new Memory(':memory:'), s = session('q1', student());
    expect(wonder(s, 'start', m)?.topic).toBe('why');
    m.save(s.student, { type: 'goal', fact: 'Wants to be a pilot.', quote: 'pilot' }); expect(wonder(s, 'start', m)?.topic).toBe('enjoys');
    s.asked.push({ topic: 'enjoys', text: '?', at: 'start', open: true }); expect(wonder(s, 'end', m)).toBeNull();
    s.asked[0].open = false; expect(wonder(s, 'end', m)?.topic).toBe('coming');
    s.asked.push({ topic: 'coming', text: '?', at: 'end', open: false }); expect(wonder(s, 'right', m)).toBeNull();
  });
  it('comes back to something they had coming up, once', () => {
    const m = new Memory(':memory:'), s = session('q2', student()), id = m.save(s.student, { type: 'plan', fact: 'Has a cricket final.', quote: 'final', days: -2 });
    expect(wonder(s, 'start', m)).toMatchObject({ topic: 'how_it_went', find: expect.stringContaining('cricket final') });
    m.used([id]); expect(wonder(s, 'start', m)?.topic).not.toBe('how_it_went');
  });
  it('leaves out a question that is too private or no question', async () => {
    const l = lessonOf(2), s = session('q3', student());
    ai.claude = () => '{"ask":"क्या आप बीमार थे?"}'; expect(await question(l, s, 'start', { step: -1, line: '', recent: [] })).toBeNull();
    ai.claude = () => '{"ask":"आप यह क्यों सीखना चाहते हो?"}'; expect((await question(l, s, 'start', { step: -1, line: '', recent: [] }))?.say).toContain('क्यों'); expect(s.asked).toHaveLength(1);
  });
});

describe('the fast teacher', () => {
  it('reads its rows', () => {
    expect(readRow('DO: go_to | 3')).toEqual({ tag: 'DO', wish: { name: 'go_to', input: '3' } }); expect(readRow('DO: none')).toBeNull(); expect(readRow('**SAY:** "Hi"')).toEqual({ tag: 'SAY', value: 'Hi' }); expect(readRow('hello')).toBeNull();
    // A colon in the middle of a Hindi sentence is part of it.
    expect(readRow('SAY: मुझे यह याद है: कल exam है।')).toEqual({ tag: 'SAY', value: 'मुझे यह याद है: कल exam है।' });
  });
  it('answers in one call', async () => {
    const { r, parts } = await talk([['SOURCE: none', 'QUOTE: none', 'SAY: Light मुड़ती है।', 'SAY: दूसरी बात।']]);
    expect(ai.asked).toHaveLength(1); expect(parts.filter((p) => p.part === 'line')).toHaveLength(2); expect(r).toMatchObject({ do: 'answer' });
  });
  it.each([['next', { do: 'command', command: 'next' }], ['repeat', { do: 'command', command: 'repeat' }], ['carry_on', { do: 'command', command: 'go' }], ['slower', { do: 'command', command: 'slower' }]])('%s alone needs no words', async (t, want) => { expect((await talk([[`DO: ${t}`]])).r).toEqual(want); });
  it('looks twice before it meets a question with silence', async () => {
    expect((await talk([['DO: ignore'], ['DO: ignore']])).r).toEqual({ do: 'aside' }); expect(ai.asked).toHaveLength(2);
    expect((await talk([['DO: ignore'], ['SAY: यह ज़हर साँस रोक देता है।']])).r).toMatchObject({ do: 'answer' });
  });
  it('does several things, and the move comes last', async () => {
    const { r, parts } = await talk([['DO: next', 'DO: slower', 'SAY: ठीक है, धीरे।']]);
    expect(parts.map((p) => p.part)).toEqual(['line', 'do']); expect(r).toMatchObject({ do: 'answer', then: 'next' });
  });
  it('goes to an idea by its number, and not to one that is not there', async () => {
    expect((await talk([['DO: go_to | 2', 'SAY: चलो।']])).r).toMatchObject({ then: 'goto', to: 'i3' });
    expect((await talk([['DO: go_to | 9', 'SAY: चलो।']])).r).not.toHaveProperty('then');
  });
  it('goes to the idea they meant, also when the plan changes first', async () => {
    const plan = TOOLS.find((t) => t.name === 'change_plan')!, run = plan.run;
    plan.run = (h) => { rearrange(h.l.steps, 0, [2], [1]); return { ok: true, text: '' }; };
    try { expect((await talk([['DO: change_plan | leave out the second', 'DO: go_to | 2', 'SAY: चलो।']])).r).toMatchObject({ then: 'goto', to: 'i3' }); } finally { plan.run = run; }
  });
  it('takes an answer to the quiz, and says nothing with it', async () => { expect((await talk([['DO: pick | B', 'SAY: शाबाश!']], { stage: 'quiz' })).r).toEqual({ do: 'pick', option: 1 }); });
  it('does not say a line that gives the quiz away', async () => {
    let n = 0; ai.claude = (label) => (label === 'gives' ? JSON.stringify({ situation: 'x', gives: n++ < 2 }) : '{}');
    const { parts, r } = await talk([['SAY: यह बाहर मुड़ेगी क्योंकि तेज़ है।'], ['SAY: सोचो, गाड़ी रेत में कैसे मुड़ती है?']], { stage: 'quiz' });
    expect(parts.filter((p) => p.part === 'line').map((p: any) => p.line.caption).join()).not.toContain('बाहर'); expect((r as any).lines).toHaveLength(1);
  });
  it('tries again with another model when nothing usable came', async () => { const { r } = await talk([['bla bla'], ['SAY: अब सही जवाब।']]); expect(ai.asked).toHaveLength(2); expect(r).toMatchObject({ do: 'answer' }); });
  it('looks into its memory before it speaks', async () => {
    const s = session('l', student()); memory().save(s.student, { type: 'interest', fact: 'Enjoys kabaddi.', quote: 'kabaddi' });
    const { parts } = await talk([['DO: read_memory', 'SAY: मुझे कुछ नहीं पता।'], ['SAY: तुम्हें kabaddi पसंद है।']], {}, 'tum mere baare mein kya jaante ho', s);
    expect(ai.asked[1].user).toContain('Enjoys kabaddi'); expect(parts.filter((p) => p.part === 'line')).toHaveLength(1);
  });
  it('forgets only what they mean, and what they said is not read again', async () => {
    const s = session('l', student()), keep = memory().save(s.student, { type: 'interest', fact: 'Enjoys chess.', quote: 'chess' }), id = memory().save(s.student, { type: 'interest', fact: 'Enjoys kabaddi.', quote: 'kabaddi' });
    ai.prism = (_s, q) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: k === `f${id}` ? 0.9 : 0.1 }]));
    await talk([['DO: forget | that they like kabaddi'], ['SAY: ठीक है, भूल गई।']], {}, 'kabaddi wali baat bhool jao', s);
    expect(memory().facts(s.student).map((f) => f.id)).toEqual([keep]); expect(memory().unread(s.student)).toEqual([]);
  });
  it('answers what they say about themselves, and the question is closed', async () => {
    const s = session('l', student()); s.asked.push({ topic: 'enjoys', text: 'क्या पसंद है?', at: 'start', open: true });
    ai.prism = (_s, q) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: /^t\d/.test(k) ? 1 : 0 }]));
    ai.claude = (label) => (label === 'remember' ? JSON.stringify({ facts: [{ type: 'interest', fact: 'Enjoys football.', quote: 'football', days: 0, replaces: 0 }] }) : '{}');
    const { r } = await talk([['DO: just_talk', 'SAY: अरे वाह, football!']], { step: 0 }, 'mujhe football pasand hai', s, { ...lessonOf(1), steps: [] });
    expect(ai.asked[0].user).toContain('ASKED THEM ABOUT THEMSELVES'); expect(r).toMatchObject({ chat: true }); expect(s.asked[0].open).toBe(false);
    await new Promise((x) => setTimeout(x, 5)); expect(memory().facts(s.student).map((f) => f.fact)).toEqual(['Enjoys football.']);
  });
});

describe('tools and the deep teacher', () => {
  const hand = (m: Partial<Moment> = {}, tell: (p: ReplyPart) => void = () => {}): Hand => ({ turn: 't', l: lessonOf(3), m: moment(m), heard: 'x', s: session('t', student()), tell, lines: [], slides: [], after: {} });
  it('refuses what is unknown, not possible now, or wrongly filled in', async () => {
    expect((await runTool('fly', {}, hand())).text).toContain('no tool'); expect((await runTool('pick', { option: 'A' }, hand())).ok).toBe(false); expect((await runTool('draw', { text: '' }, hand())).text).toContain('not right');
  });
  it('writes down each tool with its turn, without what is remembered', async () => {
    ai.prism = (_s, q) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: /^t\d/.test(k) ? 1 : 0 }]));
    const h = hand(); memory().heard(h.s.student, 't', 'I like secretsport', ''); await runTool('save_memory', { facts: [{ type: 'interest', fact: 'Enjoys secretsport.', quote: 'I like secretsport' }] }, h);
    expect(seen.at(-1)).toMatchObject({ turn: 't', what: 'save_memory', ok: true }); expect(JSON.stringify(seen)).not.toContain('secretsport');
  });
  it('gives up after its time, and what comes later is not shown', async () => {
    vi.useFakeTimers(); const parts: ReplyPart[] = [], t = TOOLS.find((x) => x.name === 'web_search')!, run = t.run;
    t.run = async (h) => { await new Promise((r) => setTimeout(r, 60_000)); h.tell({ part: 'making' }); return { ok: true, text: '' }; };
    try { const p = runTool('web_search', { text: 'q' }, hand({}, (x) => parts.push(x))); await vi.advanceTimersByTimeAsync(26_000); expect((await p).text).toContain('too long'); await vi.advanceTimersByTimeAsync(60_000); expect(parts).toEqual([]); } finally { t.run = run; }
  });
  it('has only the tools of the moment', () => { const q = possible({ l: lessonOf(2), m: moment({ stage: 'quiz' }) }).map((t) => t.name); expect(q).toContain('pick'); expect(q).not.toContain('web_search'); expect(q).not.toContain('teach_again'); });
  it('goes to the deep teacher for more than one job', async () => {
    ai.loop = [[{ name: 'say', input: { text: 'यह रहा।' } }]];
    const { r } = await talk([['DO: draw | a lens', 'DO: try_at_home | lens', 'SAY: देखो।']]);
    expect(ai.loops[0].label).toBe('deep'); expect(ai.loops[0].tools).not.toContain('save_memory'); expect(r).toMatchObject({ agent: true }); expect((r as any).lines).toHaveLength(2);
  });
  it('says so when nothing worked', async () => { ai.claude = (l) => (l === 'cues' ? '{"failed":"यह नहीं बन पाया।"}' : '{}'); const { r } = await talk([['DO: deep | something hard', 'SAY: देखते हैं।']]); expect((r as any).lines.at(-1).caption).toMatch(/ban paaya/); });
  it('decides the next idea after a quiz, and falls back when it cannot', async () => {
    const l = lessonOf(3, (_s, i) => (i ? { state: 'planned' } : {})), w = { answers: [{ idea: 'i1', quiz: 'wrong' as const }], said: [] }, s = session('t', student());
    ai.loop = [[{ name: 'plan_next', input: { known: [], needs_basic: false, basic_title: '', basic_about: '', pace: 'slow', note: 'Use a car.' } }]];
    expect(await decide(l, 0, w, s)).toMatchObject({ pace: 'slow', note: 'Use a car.' });
    ai.loop = []; ai.claude = () => JSON.stringify({ known: [], needs_basic: false, basic_title: '', basic_about: '', pace: 'normal', note: 'quick' }); expect((await decide(l, 0, w, s)).note).toBe('quick');
  });
  it('looks back once, keeps what helps, and throws the words away', async () => {
    const s = session('t', student()); await lookBack(lessonOf(1), s); expect(ai.loops).toEqual([]);
    ai.prism = (_s, q) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: /^t\d/.test(k) ? 1 : 0 }]));
    memory().heard(s.student, 't', 'kal mera maths ka exam hai', ''); ai.loop = [[{ name: 'save_memory', input: { facts: [{ type: 'plan', fact: 'Has a maths exam.', quote: 'kal mera maths ka exam hai', days: 1 }] } }], [{ name: 'write_profile', input: { text: 'Has a maths exam soon.' } }]];
    await lookBack(lessonOf(1), s); expect(memory().facts(s.student)).toHaveLength(1); expect(memory().profile(s.student)).toContain('maths'); expect(memory().unread(s.student)).toEqual([]);
  });
});

describe('in the lesson', () => {
  it('asks before the opening, waits, and goes on by itself when nobody answers', async () => {
    const l = { ...lessonOf(2), intro: [line('INTRO')] }, { voice } = start(l, { wonder: async (_i, at) => (at === 'start' ? line('WHY?') : null) });
    await upTo(() => voice.said.includes('i1 line 1'), 'first line'); expect(voice.said.slice(0, 3)).toEqual(['WHY?', 'INTRO', 'i1 line 1']);
    const [a, b] = voice.times; expect(b.from - a.to).toBeGreaterThan(5000); expect(b.from - a.to).toBeLessThan(7500); expect(voice.clashes).toBe(0);
  });
  it('treats "haan" as an answer to it, and then carries on', async () => {
    const heard: string[] = [], { voice, say } = start({ ...lessonOf(2), intro: [line('INTRO')] }, { wonder: async (_i, at) => (at === 'start' ? line('WHY?') : null), reply: async (_i, h, a, each) => { heard.push(`${h}|${a.history.at(-1)?.said}`); each({ part: 'line', line: line('NICE') }); each({ part: 'end', reply: { do: 'answer', heard: h, lines: [line('NICE')], slides: [], from: 'made', chat: true } }); } });
    await upTo(() => voice.said.includes('WHY?') && !voice.playing, 'question'); await say('haan'); await upTo(() => voice.said.includes('INTRO'), 'opening');
    expect(heard).toEqual(['haan|WHY?']); expect(voice.said.indexOf('NICE')).toBeLessThan(voice.said.indexOf('INTRO')); expect(voice.said).not.toContain('back');
  });
  it('"aage badhiye" in a longer sentence after an answer goes back too, whatever the teacher makes of it', async () => {
    const { t, voice, say } = start(lessonOf(2), { reply: async (_i, h, _a, each) => { const on = /badhiye/.test(h), l = line(on ? 'OK' : 'ANSWER'); each({ part: 'line', line: l }); each({ part: 'end', reply: { do: 'answer', heard: h, lines: [l], slides: [], from: 'made', ...(on ? { then: 'next' as const } : {}) } }); } });
    await upTo(() => voice.said.includes('i1 line 2'), 'the second line'); await say('ismein kya kya hai'); await upTo(() => voice.said.includes('ANSWER'), 'the answer');
    await say('achha theek hai ab mujhe samajh aa gaya ma’am toh ab aap aage badhiye'); await upTo(() => voice.said.includes('OK') && voice.said.at(-1) === 'i1 line 2', 'back on the slide'); expect(t.state.view.kind).toBe('slide');
  });
  it('after an answer during a quiz it asks the quiz again, and does not skip it', async () => {
    const { t, voice, say, waits } = start(lessonOf(2)); await waits('quiz'); await say('refractive index kya hota hai'); await upTo(() => voice.said.some((x) => x.startsWith('ANSWER')), 'the answer');
    await say('aage badhiye'); await tick(100); expect(t.state.view.kind).toBe('quiz'); expect(voice.said.at(-1)).toBe('i1 quiz');
  });
  it('goes on when the question never comes', async () => { const { voice } = start(lessonOf(2), { wonder: () => new Promise(() => {}) }); await upTo(() => voice.said.includes('i1 line 1'), 'first line'); });
  it('"aage badho" to the question starts the lesson', async () => { const { voice, say } = start({ ...lessonOf(2), intro: [line('INTRO')] }, { wonder: async (_i, at) => (at === 'start' ? line('WHY?') : null) }); await upTo(() => voice.said.includes('WHY?'), 'question'); await say('aage badho'); await upTo(() => voice.said.includes('i1 line 1'), 'first line'); await tick(100); expect(voice.said).not.toContain('INTRO'); });
  it('tells how each idea went, and when the lesson is over', async () => {
    const went: string[] = [], over: string[] = [], at: string[] = [], { t, voice, say, waits } = start(lessonOf(2), { went: (_l, s, o) => went.push(`${s} ${o}`), over: (id) => over.push(id), wonder: async (_i, a) => { at.push(a); return null; } });
    for (const i of ['i1', 'i2']) { await upTo(() => t.state.view.kind === 'quiz' && (t.state.view as any).step === +i[1] - 1 && t.state.mode === 'wait', `${i} quiz`); t.pick(0); await waits('explain'); await say('because light slows down in glass'); }
    await waits('done'); await tick(5000); expect(went).toEqual(['i1 first', 'i2 first']); expect(over).toHaveLength(1); expect(voice.clashes).toBe(0); expect(at).toEqual(['start', 'right', 'end']);
  });
});

describe('who answers', () => {
  it.each([['Light glass mein slow kyun hoti hai', 'haiku'], ['Thoda dheere bolo aur yeh cheez cricket ke example se samjhao', 'sonnet'], ['थोड़ा धीरे बोलो और यह चीज़ एक बार फिर समझाओ', 'sonnet'], ['aur batao', 'haiku'], ['Haan mummy aa raha hoon do minute. Toh light slow kyun hoti hai?', 'sonnet']])('%s: %s', (heard, who) => expect(whoAnswers(heard)).toBe(who));
});

describe('time to think', () => {
  it.each([['Kyunki ek minute ruko, batata hoon.', true], ['एक मिनट, सोचने दो', true], ['wait', true], ['Light glass mein ek minute mein bahut door jaati hai kyunki speed badalti hai', false], ['Kyunki light slow hoti hai', false], ['Ball ruk jaati hai', false]])('%s', (s, yes) => expect(needsTime(s)).toBe(yes));
});

describe('first words while the answer is made', () => {
  it.each([['Joke sunane ka wakt abhi nahi hai.', true], ['Gandhi Ji ka janm kahan hua tha, woh', true], ['Illustration ke baare mein poochha hai,', true], ['Pool wale part, quiz aur behen dono ke liye...', true], ['जोक अभी नहीं।', true], ['Diamond ki chamak.', false], ['हीरे की चमक।', false]])('%s left out: %s', (t, yes) => expect(unfit(t)).toBe(yes));
});

it('a long wish for a drawing is not refused', () => { const draw = TOOLS.find((t) => t.name === 'draw')!; expect(draw.input.safeParse({ text: 'a'.repeat(900) }).success).toBe(true); });
