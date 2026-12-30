/** Another language in the middle of a lesson, because they asked for it. The models are stood in for. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const ai = vi.hoisted(() => ({ rows: [] as string[][], systems: [] as string[], sarvam: (_a: { label: string; user: string }): unknown => { throw new Error('no other writer'); }, claude: (_l: string, _s: string, _u: string): string | Promise<string> => '{}' }));
vi.mock('../server/sarvam.ts', async (real) => ({ ...(await real() as object), startSpeech: () => '', chat: async (a: { label: string; user: string }) => ai.sarvam(a),
  prism: async (_s: string, q: Record<string, any>) => Object.fromEntries(Object.keys(q).map((k) => [k, { noul: 0 }])),
  lines: async (a: { system: string }, on: (r: string) => void) => { ai.systems.push(a.system); for (const x of ai.rows.shift() ?? []) on(x); } }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => true,
  claude: async (label: string, system: string, user: string, o?: { onText?: (t: string) => void }) => { if (label === 'fast') { ai.systems.push(system); const t = (ai.rows.shift() ?? []).join('\n'); o?.onText?.(t); return t; } return ai.claude(label, system, user); } }));

import { changeTo, finish, langIn, retell, turnTo } from '../server/tongue.ts';
import { ask } from '../server/study.ts';
import { slipped } from '../server/context.ts';
import { session } from '../server/session.ts';
import { runTool, TOOLS, type Hand } from '../server/tools.ts';
import { fits, wishesOf } from '../shared/types.ts';
import { LANGUAGES, namesLanguage, type Lang } from '../shared/languages.ts';
import type { AskPart } from '../shared/study.ts';
import type { Lesson, ReplyPart } from '../shared/types.ts';
import { lessonOf, start, tick, upTo } from './fake.ts';

/** Every text comes back in Tamil letters, with its number so that it can be told where it went. */
const inTamil = (user: string) => JSON.stringify({ texts: user.split('\n').map((_, i) => `தமிழ் வரி ${'அஆஇஈஉஊஎஏஐஒ'[i % 10]}${'கசடதபற'[Math.floor(i / 10) % 6]}`) });
const TAMIL = /[\u0b80-\u0bff]/;
const lesson = (n = 3): Lesson => { const l = lessonOf(n); l.lang = 'hinglish'; l.id = `sw${Math.random()}`; l.title = 'Light'; delete l.first; l.wishes = []; l.steps.forEach((s) => { s.wished = wishesOf(l); }); return l; };
beforeEach(() => { ai.sarvam = () => { throw new Error('no other writer'); }; ai.rows = []; ai.systems = []; ai.claude = (label, _s, u) => (label === 'tongue' ? inTamil(u) : '{}'); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('what was written before', () => {
  it('no longer fits, and fits again when they go back', () => {
    const l = lesson(); expect(fits(l.steps[1], l)).toBe(true);
    expect(changeTo(l, 'ta')).toBe(true); expect(changeTo(l, 'ta')).toBe(false); expect(fits(l.steps[1], l)).toBe(false);
    changeTo(l, 'hinglish'); expect(fits(l.steps[1], l)).toBe(true); expect(l.first).toBe('hinglish');
  });
  it('is left alone in a lesson whose language never changed', () => { const l = lesson(); expect(wishesOf(l)).toBe(''); });
  it('on screen is told in the new language, and only that idea; the names of all follow', async () => {
    const l = lesson(), was = structuredClone(l.steps[1]); changeTo(l, 'ta'); expect(await retell(l, 0)).toBe(true);
    const s = l.steps[0];
    for (const t of [s.quiz.ask, s.quiz.say, ...s.quiz.options, s.quiz.right.say, s.quiz.wrong.caption, s.explain.ask.say, s.slide.title, s.slide.lines[2].say, s.again.lines[0].say, l.title, ...l.steps.map((x) => x.idea)]) expect(t).toMatch(TAMIL);
    expect(new Set(s.quiz.options).size).toBe(3); expect(s.quiz.answer).toBe(0); expect(s.told).toBe('ta'); expect(s.slide.lines[1].focus).toEqual(['2']);
    expect(l.steps[1].slide).toEqual(was.slide); expect(l.steps[1].quiz).toEqual(was.quiz);
  });
  it.each([
    ['too few texts', () => JSON.stringify({ texts: ['ஒன்று'] })],
    ['the old language', (u: string) => JSON.stringify({ texts: u.split('\n').map(() => 'यह अब भी हिंदी में है') })],
    ['two options that became the same', (u: string) => JSON.stringify({ texts: u.split('\n').map(() => 'ஒன்று') })],
    ['no answer', () => { throw new Error('down'); }],
  ])('stays as it was after %s', async (_n, says) => {
    const l = lesson(), was = structuredClone(l.steps); ai.claude = (_l, _s, u) => says(u); changeTo(l, 'ta'); expect(await retell(l, 0)).toBe(false); expect(l.steps).toEqual(was); expect(l.lang).toBe('ta');
  });
  it('drops a translation when they asked for yet another language meanwhile', async () => {
    const l = lesson(), was = structuredClone(l.steps); const held: (() => void)[] = []; ai.claude = (_l, _s, u) => new Promise((r) => { held.push(() => r(inTamil(u))); });
    changeTo(l, 'ta'); const r = retell(l, 0); await vi.waitFor(() => expect(held).toHaveLength(3)); changeTo(l, 'en'); held.forEach((f) => f()); expect(await r).toBe(false); expect(l.steps).toEqual(was);
  });
  it('never takes the quiz from the quick model, and asks Claude again for what that one left in the old language', async () => {
    const l = lesson(), seen: string[] = []; l.steps[0].slide.lines[0].say = 'yeh line purani bhasha mein hai';
    ai.sarvam = (a) => { seen.push(a.user); return { texts: a.user.split('\n').map((x) => x.replace(/^\d+\. /, '')) }; };
    changeTo(l, 'ta'); expect(await retell(l, 0)).toBe(true); expect(l.steps[0].slide.lines[0].say).toMatch(TAMIL); expect(l.steps[0].quiz.ask).toMatch(TAMIL);
    expect(seen.length).toBeGreaterThan(0); expect(seen.join()).not.toContain('i1 quiz');
  });
  it('never keeps the number that was only for counting', async () => {
    const l = lesson(); ai.claude = (_l, _s, u) => JSON.stringify({ texts: JSON.parse(inTamil(u)).texts.map((t: string, i: number) => `${i + 1}. ${t}`) });
    changeTo(l, 'ta'); expect(await retell(l, 0)).toBe(true); expect(JSON.stringify([l.title, l.steps.map((s) => s.idea), l.steps[0].slide.lines, l.steps[0].quiz])).not.toMatch(/\d\. /);
  });
  it('says what was wrong when it asks again', async () => {
    const l = lesson(), asked: string[] = []; l.steps[0].quiz.options = ['yeh sabse pehle seedha jaega', 'yeh thoda sa mud jaega', 'yeh wahin par ruk jaega'];
    ai.claude = (_l, _s, u) => { const out = inTamil(u.split('\n\nYou did')[0]); if (!u.includes('sabse pehle')) return out; asked.push(u); if (asked.length > 1) return out; const t = JSON.parse(out).texts; t[t.length - 1] = 'yeh wahin par ruk jaega'; return JSON.stringify({ texts: t }); };
    changeTo(l, 'ta'); expect(await retell(l, 0)).toBe(true); expect(asked).toHaveLength(2); expect(asked[1]).toContain('still in the old language'); expect(l.steps[0].quiz.options[2]).toMatch(TAMIL);
  });
  it('keeps the quiz when its numbers did not survive', async () => {
    const l = lesson(); l.steps[0].quiz.options = ['30 degree', '45 degree', '60 degree']; ai.claude = (_l, _s, u) => inTamil(u);
    changeTo(l, 'ta'); expect(await retell(l, 0)).toBe(false); expect(l.steps[0].quiz.options[0]).toBe('30 degree');
  });
  it('follows when it was on screen but not finished yet', async () => {
    const l = lesson(), whole = structuredClone(l.steps[0]); l.steps[0].state = 'slide'; changeTo(l, 'ta'); await retell(l, 0);
    expect(l.steps[0].quiz.ask).toBe('i1 quiz'); expect((await finish(l, whole, 'hinglish')).quiz.ask).toMatch(TAMIL);
    expect((await finish(l, structuredClone(l.steps[1]), 'hinglish')).quiz.ask).toBe('i2 quiz');
  });
  it('tells the browser at once, and again with the new words', async () => { const l = lesson(), seen: string[] = []; await turnTo(l, 0, 'ta', () => seen.push(`${l.lang} ${TAMIL.test(l.steps[0].quiz.ask)}`)); expect(seen).toEqual(['ta false', 'ta true']); });
});

describe('asking for it in a lesson', () => {
  const steer = (o: object) => JSON.stringify({ about_teaching: true, clear: true, question: '', wishes: [], lasts: true, language: 'ta', how: '', now: 'nothing', order: [], leave_out: [], replan: false, say: 'சரி, இனி தமிழில்.', ...o });
  const hand = (l: Lesson, parts: ReplyPart[], stage = 'quiz') => ({ l, m: { step: 0, stage, line: '', history: [] }, heard: 'Tamil mein samjhao', tell: (p: ReplyPart) => parts.push(structuredClone(p)), s: session(l.id, 'x'.repeat(20)), lines: [], slides: [] }) as unknown as Hand;
  it('changes the lesson for good, with the quiz on screen', async () => {
    const l = lesson(), parts: ReplyPart[] = []; ai.claude = (label, _s, u) => (label === 'steer' ? steer({}) : label === 'tongue' ? inTamil(u) : '{}');
    await TOOLS.find((t) => t.name === 'change_plan')!.run(hand(l, parts), { text: 'speak Tamil from now on' } as never);
    expect(l.lang).toBe('ta'); expect(l.steps[0].quiz.ask).toMatch(TAMIL); expect(parts.filter((p) => p.part === 'steer').at(-1)).toMatchObject({ lang: 'ta' });
  });
  it('only this once leaves the lesson in its language', async () => {
    const l = lesson(); ai.claude = (label) => (label === 'steer' ? steer({ lasts: false }) : '{}');
    await TOOLS.find((t) => t.name === 'change_plan')!.run(hand(l, []), { text: 'say this in Tamil once' } as never); expect(l.lang).toBe('hinglish'); expect(l.first).toBeUndefined();
  });
  it('is decided from their own words, not only from the note the teacher made of them', async () => {
    const l = lesson(); let asked = ''; ai.claude = (label, _s, u) => { if (label === 'steer') asked = u; return label === 'steer' ? steer({ lasts: false }) : '{}'; };
    await TOOLS.find((t) => t.name === 'change_plan')!.run({ ...hand(l, []), heard: 'just this once, say it in Tamil' } as Hand, { text: 'speak Tamil' } as never); expect(asked).toContain('just this once, say it in Tamil'); expect(asked).toContain('speak Tamil');
  });
  it('takes only our languages', () => { expect(langIn(' TA ')).toBe('ta'); expect(langIn('french')).toBeNull(); });
  it('knows the name of a language in each of ours, so an answer in it is not called a slip', () => {
    for (const x of ['Tamil mein samjhao', 'explain in English', 'हिंदी में बताओ', 'मराठीत सांग', 'বাংলায় বলো', 'தமிழ்ல சொல்லுங்க', 'తెలుగులో చెప్పండి', 'ગુજરાતીમાં સમજાવો', 'ಕನ್ನಡದಲ್ಲಿ ಹೇಳಿ', 'മലയാളത്തിൽ പറയൂ', 'ਪੰਜਾਬੀ ਵਿੱਚ ਦੱਸੋ', 'ଓଡ଼ିଆରେ କୁହ']) expect(namesLanguage(x), x).toBe(true);
    expect(namesLanguage('light kyun mudti hai')).toBe(false);
    const l = lesson(); l.lang = 'ta'; expect(slipped('यह अब हिंदी में है', l, 'இது என்ன')).toBe(true); expect(slipped('यह अब हिंदी में है', l, 'ஹிந்தியில் சொல்லுங்க')).toBe(false);
  });
});

describe('reading by oneself', () => {
  const book = () => ({ id: `b${Math.random()}`, kind: 'pdf', lang: 'hinglish', teacher: 'meera', title: 'Rubbing', steps: [], sources: [{ id: 's1', kind: 'pdf', name: 'b.pdf', moments: [], pages: [{ num: 1, label: '1', ratio: 1.4, blocks: [{ id: 's1p1b1', kind: 'text', text: 'Rubbing makes things warm.', box: [0, 0, 1, 1] }] }] }] }) as unknown as Lesson;
  const go = async (rows: string[][], heard = 'Tamil mein samjhao') => { const l = book(), parts: AskPart[] = []; ai.rows = rows; await ask(l, heard, { source: 's1', page: 1, read: [] }, [], false, (p) => parts.push(p), session(l.id, 'y'.repeat(20))); return { l, parts }; };
  it('turns to it, says so before the first word, and answers in it', async () => {
    const { l, parts } = await go([['DO: language | ta', 'SAY: ठीक है।'], ['SAY: சரி, இனி தமிழில் பேசுகிறேன்.']]);
    expect(l.lang).toBe('ta'); expect(parts.map((p) => p.part)).toEqual(['lang', 'line', 'end']); expect((parts[1] as any).line.say).toMatch(TAMIL); expect(ai.systems).toHaveLength(2); expect(ai.systems[1]).not.toBe(ai.systems[0]);
  });
  it('never goes round in circles, and ignores a language that is not ours', async () => {
    const a = await go([['DO: language | ta'], ['DO: language | en', 'SAY: சரி, தமிழில்.']]); expect(a.l.lang).toBe('ta'); expect(a.parts.filter((p) => p.part === 'lang')).toHaveLength(1);
    const b = await go([['DO: language | french', 'SAY: यह भाषा मुझे नहीं आती।']]); expect(b.l.lang).toBe('hinglish'); expect(b.parts.map((p) => p.part)).toEqual(['line', 'end']);
  });
});

describe('the screen', () => {
  it('asks the quiz in the new language, keeps the answer they gave, and takes the names', async () => {
    const l = lesson(2), told = structuredClone(l); changeTo(told, 'ta'); await retell(told, 0);
    const x = start(l, { reply: async (_i, heard, _a, each) => { each({ part: 'steer', wishes: [], steps: structuredClone(told.steps), lang: 'ta', title: told.title }); each({ part: 'end', reply: { do: 'answer', heard, lines: [], slides: [], from: 'made' } }); } });
    await upTo(() => x.voice.said.includes('i1 line 1'), 'the slide'); await x.say('ab Tamil mein samjhao please'); await tick(1500);
    expect(x.t.state.lesson).toMatchObject({ lang: 'ta', first: 'hinglish', title: told.title }); expect(x.t.state.lesson!.steps[0].idea).toMatch(TAMIL);
    await x.waits('quiz'); expect(x.voice.said).toContain(told.steps[0].quiz.say); expect(x.voice.said).not.toContain('i1 quiz');
  });
  it('says the sentence it was interrupted in again in the new language, and nothing more in the old one', async () => {
    const l = lesson(2), told = structuredClone(l), langs: string[] = []; changeTo(told, 'ta'); await retell(told, 0);
    const x = start(l, { cues: (async (_l: string, keys: string[]) => { langs.push(`${keys} ${x.t.state.lesson!.lang}`); const lang = x.t.state.lesson!.lang; return Object.fromEntries(keys.map((k) => [k, { say: `${k} ${lang}`, caption: `${k} ${lang}`, focus: [] }])); }) as never,
      reply: async (_i, heard, _a, each) => { each({ part: 'line', line: { say: 'சரி', caption: 'சரி', focus: [] } }); each({ part: 'steer', wishes: [], steps: structuredClone(told.steps), lang: 'ta', title: told.title }); each({ part: 'end', reply: { do: 'answer', heard, lines: [], slides: [], from: 'made' } }); } });
    await upTo(() => x.voice.said.includes('i1 line 1'), 'the slide'); const n = x.voice.said.length; await x.say('ab Tamil mein samjhao please'); await tick(20_000);
    const after = x.voice.said.slice(n); expect(after).toContain(told.steps[0].slide.lines[0].say); expect(after.filter((y) => /^i1 |hinglish/.test(y))).toEqual([]); expect(after).toContain('back ta');
  });
  it('has every language to turn to', () => { for (const { id } of LANGUAGES) { const l = lesson(); l.lang = id === 'en' ? 'hi' : 'en'; expect(changeTo(l, id as Lang)).toBe(true); expect(fits({ ...l.steps[1], wished: '' }, l)).toBe(false); } });
});
