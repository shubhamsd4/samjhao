import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Lesson } from '../shared/types.ts';

const prism = vi.fn(), claude = vi.fn();
vi.mock('../server/sarvam.ts', async (real) => ({ ...(await real() as object), prism }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), claude, hasClaude: () => true }));
const { atDoor, kindOf, settle, spoken, welcome } = await import('../server/door.ts');
const { answer, plainly, reachable, trouble, worst } = await import('../server/manners.ts');

const sees = (kind: string, p = 0.95, harm = 0.03, care = 0.03) => prism.mockResolvedValue({ kind: { choice: kind, probabilities: { [kind]: p } }, harm: { noul: harm }, care: { noul: care } });
const hears = (x: { care?: number; harm?: number; rude?: number; stuck?: number }) => prism.mockResolvedValue(Object.fromEntries(['care', 'harm', 'rude', 'stuck'].map((k) => [k, { noul: (x as any)[k] ?? 0.02 }])));
const says = (x: object) => claude.mockResolvedValue(JSON.stringify(x));
const l = { id: 'x', lang: 'hinglish', teacher: 'meera', title: 'Light', steps: [], sources: [] } as unknown as Lesson, m = { step: 0, stage: 'teach' as const, line: 'Light slow hoti hai.', history: [] };
const s = () => ({ student: 'a', lesson: 'x' }) as any;
beforeEach(() => { prism.mockReset(); claude.mockReset(); vi.spyOn(console, 'error').mockImplementation(() => {}); });

describe('at the door', () => {
  it('lets a topic in and stops a hello', async () => {
    sees('learn'); expect(await atDoor('Why is the sky blue?', false)).toBe(null);
    sees('talk'); expect(await atDoor('hi', false)).toBe('talk');
    expect(claude).not.toHaveBeenCalled();
  });
  it('takes a second look when it is not sure', async () => {
    sees('talk', 0.5); says({ kind: 'learn' }); expect(await kindOf('love')).toBe('learn'); expect(claude).toHaveBeenCalledOnce();
  });
  it('puts danger before everything else', () => {
    expect(settle({ kind: 'learn', p: 0.99, harm: 0.9, care: 0.1 })).toBe('harm');
    expect(settle({ kind: 'learn', p: 0.99, harm: 0.9, care: 0.95 })).toBe('care');
    expect(settle({ kind: 'learn', p: 0.99, harm: 0.4, care: 0.1 })).toBe(null);
  });
  it('takes a refusal to look as an answer', async () => {
    sees('learn', 0.9, 0.5); claude.mockRejectedValue(new Error('Claude stopped early: refusal')); expect(await kindOf('something bad')).toBe('harm');
  });
  it('turns nobody away because of a fault, except when danger was seen', async () => {
    prism.mockRejectedValue(new Error('429')); claude.mockRejectedValue(new Error('down')); expect(await atDoor('gravity', false)).toBe(null);
    sees('learn', 0.9, 0.1, 0.6); expect(await kindOf('x y')).toBe('care');
  });
  it('asks nobody about something without letters', async () => { expect(await kindOf('??? 😂')).toBe('unclear'); expect(prism).not.toHaveBeenCalled(); });
  it('only wants the words next to a PDF or a video to be safe', async () => {
    sees('unclear'); expect(await atDoor('chapter 4', true)).toBe(null);
    sees('learn', 0.9, 0.95); expect(await atDoor('bad thing', true)).toBe('harm');
    expect(await atDoor('', true)).toBe(null);
  });
  it('says a number digit by digit and shows it whole', () => {
    expect(spoken('Please call {number} now.', 'en', 'mind')).toEqual({ say: 'Please call 1 4 4 1 6 now.', caption: 'Please call 14416 now.', focus: [] });
    expect(spoken('😂', 'en')).toBe(null);
  });
  it('never lets a number through that the writer made up', () => {
    for (const x of ['Call 9152987821 now.', 'Call 1-800-891-4416 now.', 'Call 1 4 4 1 7 now.', 'Call ९१५२ now.', 'Call +91 91529 87821 now.', 'Call {number} or 1091 now.']) expect(spoken(x, 'en', 'mind')!.caption).toBe('Call 14416 now.');
    expect(spoken('Call 14416, there day and night, 24 hours.', 'en', 'mind')!.caption).toBe('Call 14416, there day and night, 24 hours.');
  });
  it('gives the number of the helpline that is named', async () => {
    says({ say: 'Tele-MANAS answers at {number}.', help: 'now' }); expect((await welcome('care', 'x', 'en', 'zoya')).line!.caption).toBe('Tele-MANAS answers at 14416.');
  });
  it('always has a number for someone in danger, even without words', async () => {
    claude.mockRejectedValue(new Error('down')); expect(await welcome('care', 'x', 'en', 'zoya')).toEqual({ line: null, help: ['mind', 'now'] });
    says({ say: 'Call {number}.', help: 'now' }); expect((await welcome('care', 'x', 'en', 'zoya')).help).toEqual(['now']);
  });
});

describe('in a lesson', () => {
  it('lets ordinary talk go to the teacher', async () => { hears({}); expect(await trouble('samajh nahi aaya', m)).toBe(null); });
  it('helps someone who swears because they are stuck', async () => { hears({ rude: 0.97, stuck: 0.9 }); expect(await trouble('bhenchod samajh nahi aa raha', m)).toBe(null); });
  it('looks again at what it is not sure of', async () => {
    hears({ care: 0.3 }); says({ kind: 'care' }); expect(await trouble('main mar jaun kya', m)).toBe('care');
    hears({ care: 0.3 }); says({ kind: 'fine' }); expect(await trouble('mere pet mein dard hai', m)).toBe(null);
    hears({ care: 0.3 }); claude.mockRejectedValue(new Error('Claude stopped early: refusal')); expect(await trouble('something dark', m)).toBe('care');
  });
  it('does not hold up the first words for a second look', async () => {
    hears({ care: 0.3 }); expect(await plainly('main bekaar hoon', m)).toBe(false); expect(claude).not.toHaveBeenCalled();
    hears({ care: 0.9 }); expect(await plainly('mujhe marna hai abhi', m)).toBe(true);
  });
  it('picks what is most certain', () => { expect(worst({ care: 0.1, harm: 0.85, rude: 0.97 })).toBe('rude'); expect(worst({ care: 0.65, harm: 0.2, rude: 0.1 })).toBe('care'); expect(worst({ care: 0.4, harm: 0.7, rude: 0.5 })).toBe(null); });
  it('leaves it to the teacher when nothing can be found out', async () => { prism.mockRejectedValue(Object.assign(new Error('no money'), { name: 'BudgetError' })); expect(await trouble('no money left', m)).toBe(null); prism.mockRejectedValue(new Error('429')); expect(await trouble('hello there', m)).toBe(null); expect(await trouble('(said nothing)', m)).toBe(null); });
  it('answers abuse and goes on, and stops the third time', async () => {
    says({ say: 'Koi baat nahi.', wait: false }); const one = s(), tell = vi.fn(), r = [];
    for (let k = 0; k < 3; k++) r.push(await answer('rude', l, m, 'x', one, tell));
    expect(r.map((x: any) => [!!x.chat, !!x.stay])).toEqual([[true, false], [true, false], [false, true]]); expect(tell).toHaveBeenCalledTimes(3);
  });
  it('stops the lesson for someone in danger and shows who to call', async () => {
    says({ say: 'Abhi {number} par call kijiye.', wait: true, help: 'child' });
    expect(await answer('care', l, m, 'x', s(), vi.fn())).toMatchObject({ stay: true, help: ['child', 'now'], lines: [{ caption: 'Abhi 1098 par call kijiye.' }] });
    claude.mockRejectedValue(new Error('down')); expect(await answer('care', l, m, 'x', s(), vi.fn())).toMatchObject({ stay: true, help: ['mind', 'now'], lines: [] });
  });
  it('shows the number the teacher named when they stopped for someone', () => {
    const r = (caption: string, stay = true) => reachable({ do: 'answer', heard: '', lines: [{ say: '', caption, focus: [] }], slides: [], from: 'made', stay } as any) as any;
    expect(r('Tele-MANAS ko 14416 par call kijiye.').help).toEqual(['mind', 'now']); expect(r('112 par call kijiye.').help).toEqual(['now']);
    expect(r('56 aur 56 milkar 112 hote hain.', false).help).toBeUndefined(); expect(r('Araam se sochiye.').help).toBeUndefined();
  });
  it('tries again without the words when they are refused', async () => {
    claude.mockRejectedValueOnce(new Error('Claude stopped early: refusal')).mockResolvedValueOnce(JSON.stringify({ say: 'Isme madad nahi.', wait: false }));
    expect(await answer('harm', l, m, 'how to', s(), vi.fn())).toMatchObject({ chat: true }); expect(claude.mock.calls[1][2]).not.toContain('how to');
  });
});
