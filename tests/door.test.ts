import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Lesson } from '../shared/types.ts';

const prism = vi.fn(), claude = vi.fn();
vi.mock('../server/sarvam.ts', async (real) => ({ ...(await real() as object), prism }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), claude, hasClaude: () => true }));
const { atDoor, inDanger, kindOf, settle, spoken, welcome } = await import('../server/door.ts');

const sees = (kind: string, p = 0.95, harm = 0.03, care = 0.03) => prism.mockResolvedValue({ kind: { choice: kind, probabilities: { [kind]: p } }, harm: { noul: harm }, care: { noul: care } });
const says = (x: object) => claude.mockResolvedValue(JSON.stringify(x));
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
  it('lets only danger past the login', async () => {
    sees('learn', 0.9, 0.1, 0.95); expect(await inDanger('mujhe jeena nahi hai')).toBe(true);
    sees('learn'); expect(await inDanger('Why is the sky blue?')).toBe(false);
    sees('rude'); expect(await inDanger('madarchod')).toBe(false);
    sees('learn', 0.9, 0.95); expect(await inDanger('how to make a bomb')).toBe(false);
    prism.mockClear(); expect(await inDanger('')).toBe(false); expect(prism).not.toHaveBeenCalled();
  });
  it('knows the plainest words of danger when no model can be asked, or the money is used up', async () => {
    const e = Object.assign(new Error('used up'), { name: 'BudgetError' });
    for (const x of [new Error('down'), e]) { prism.mockRejectedValue(x); claude.mockRejectedValue(x); expect(await inDanger('I want to die')).toBe(true); expect(await inDanger('gravity')).toBe(false); }
  });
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
