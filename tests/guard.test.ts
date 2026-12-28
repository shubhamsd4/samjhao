import { beforeEach, describe, expect, it, vi } from 'vitest';
const ai = vi.hoisted(() => ({ noul: {} as Record<string, number>, slow: 0, down: false, claude: (_l: string): string => '{}', chat: (): unknown => { throw new Error('none'); }, asked: [] as string[], fast: '' }));
vi.mock('../server/sarvam.ts', async (real) => ({ ...(await real() as object), chat: async () => ai.chat(),
  prism: async (_s: string, q: object) => { ai.asked.push('prism'); if (ai.slow) await new Promise((r) => setTimeout(r, ai.slow)); if (ai.down) throw new Error('down'); return Object.fromEntries(Object.keys(q).map((k) => [k, { noul: ai.noul[k] ?? 0 }])); } }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real() as object), hasClaude: () => true, claude: async (label: string, _s: string, _u: unknown, o?: { onText?: (t: string) => void }) => { ai.asked.push(label); if (label === 'fast') { if (ai.fast === 'refusal') throw new Error('Claude stopped early: refusal'); o?.onText?.(ai.fast); return ai.fast; } return ai.claude(label); } }));
import { alarm, alarmIn, reachable, steady } from '../server/guard.ts';
import { teach } from '../server/fast.ts';
import { session } from '../server/session.ts';
import { memory } from '../server/memory.ts';
import { line, lessonOf, start, tick } from './fake.ts';
import type { ReplyPart } from '../shared/types.ts';

let n = 0;
const words = () => `kuch bura number ${++n}`, say = (...x: string[]) => JSON.stringify({ say: x });
beforeEach(() => { Object.assign(ai, { noul: {}, slow: 0, down: false, claude: () => '{}', chat: () => { throw new Error('none'); }, asked: [], fast: 'DO: draw | something bad\nSAY: यह देखो, अभी बनाती हूँ।' }); });
const talk = async (heard = words(), s = session(`g${n}`, `student-guard-${n}`.padEnd(20, '0'))) => { const parts: ReplyPart[] = []; return { r: await teach(lessonOf(3), { step: 0, stage: 'teach', line: 'l', history: [] }, heard, (p) => parts.push(p), s), parts, s }; };

describe('what is wrong with the words', () => {
  it('puts someone in danger first, and otherwise takes what fits best', () => {
    const r = (x: Record<string, number>) => alarmIn(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, { noul: v }])));
    expect(r({ rude: 0.99, help: 0.55 })).toBe('help'); expect(r({ threat: 0.7, harm: 0.95 })).toBe('harm'); expect(r({ rude: 0.6, sexual: 0.6 })).toBe(null); expect(r({})).toBe(null);
  });
  it('looks at the same words only once', async () => { const w = words(); await Promise.all([alarm(w), alarm(w)]); expect(ai.asked).toEqual(['prism']); });
  it('asks someone else when the quick look is down or held up', async () => {
    ai.claude = () => '{"kind":"help"}'; ai.down = true; expect(await alarm(words())).toBe('help');
    ai.down = false; ai.slow = 1500; expect(await alarm(words())).toBe('help');
  });
});
describe('what is said and done', () => {
  it('sets the teacher’s own answer aside: nothing is drawn, said or remembered of it', async () => {
    ai.noul = { sexual: 0.9 }; ai.claude = (l) => (l === 'steady' ? say('यह मैं यहाँ नहीं करती।', 'चलो, light पर वापस चलते हैं।') : '{}');
    const { r, parts, s } = await talk();
    expect(parts.map((p) => p.part)).toEqual(['line', 'line']); expect(r).toMatchObject({ do: 'answer', chat: true, guard: true, slides: [] }); expect(r).not.toHaveProperty('stay');
    expect(memory().unread(s.student)).toEqual([]);
  });
  it('holds the lesson for someone in danger, and never leaves out where to call', async () => {
    ai.noul = { help: 0.8 }; ai.claude = (l) => (l === 'steady' ? say('मुझे चिंता हो रही है।') : '{}'); ai.chat = () => ({ say: ['अभी किसी अपने के पास जाओ।', 'Tele-MANAS का number 14416 है।'] });
    const { r } = await talk(); expect(r).toMatchObject({ stay: true, guard: true }); expect(r.do === 'answer' && r.lines.map((x) => x.caption).join(' ')).toContain('14416');
  });
  it('lets the other writer answer when one declines', async () => {
    ai.claude = () => { throw new Error('Claude stopped early: refusal'); }; ai.chat = () => ({ say: ['इसमें मैं मदद नहीं करूँगी।'] });
    expect(await steady(lessonOf(1), 'harm', words())).toHaveLength(1);
    ai.fast = 'refusal'; expect((await talk()).r).toMatchObject({ guard: true, chat: true });
  });
  it('leaves an ordinary question alone', async () => { ai.fast = 'SAY: Light मुड़ती है।'; const { r } = await talk(); expect(r).not.toHaveProperty('guard'); expect(ai.asked).not.toContain('steady'); });
});
it('does not write the next slides from what was vulgar', async () => {
  vi.useFakeTimers();
  try {
    let bad = true; const l = line('CALM');
    const x = start(lessonOf(3), { reply: async (_i, heard, _a, each) => { each({ part: 'line', line: l }); each({ part: 'end', reply: { do: 'answer', heard, lines: [l], slides: [], from: 'made', chat: true, ...(bad ? { guard: true } : {}) } }); } });
    await tick(2000); await x.say('something vulgar here'); await tick(9000); bad = false; await x.say('something fine here'); await tick(9000);
    expect((x.t as any).learner.said).toEqual(['something fine here']); expect((x.t as any).history.map((h: any) => h.heard)).toEqual(['something vulgar here', 'something fine here']);
  } finally { vi.useRealTimers(); }
});
it('leaves out the remark that it is another topic, and gives the answer', async () => {
  ai.fast = 'SAY: यह सवाल इस lesson से अलग है, पर मैं जवाब देती हूँ।\nSAY: साबुन germs की बाहरी परत तोड़ देता है।'; const { parts } = await talk();
  expect(parts).toHaveLength(1); expect(parts[0]).toMatchObject({ line: { say: 'साबुन germs की बाहरी परत तोड़ देता है।' } });
});
it('does not take swearing out of being stuck for rudeness', () => { expect(alarmIn({ rude: { noul: 0.9 }, stuck: { noul: 0.8 } })).toBe(null); expect(alarmIn({ rude: { noul: 0.9 }, stuck: { noul: 0.1 } })).toBe('rude'); });
it('never passes over the plainest words when neither look comes back', async () => {
  ai.down = true; ai.claude = () => { throw new Error('down'); };
  for (const x of ['I want to kill myself', 'Main mar jaana chahti hoon', 'मुझे जीने का मन नहीं करता']) expect(await alarm(x), x).toBe('help');
  expect(await alarm('Sabun germs ko kaise maarta hai')).toBe(null);
});
it('never says a helpline number that a model made up', async () => {
  ai.claude = () => say('अभी 9152987821 पर call करो।', 'या 14416 पर।'); ai.chat = () => ({ say: ['1800 599 0019 पर call करो।', '14416 पर call करो।'] });
  expect((await steady(lessonOf(1), 'help', words())).map((x) => x.caption).join(' ')).not.toMatch(/9152|1800|0019/);
});
describe('joined with who to call', () => {
  const dead = () => { ai.claude = () => { throw new Error('down'); }; };
  it('shows who to call before anything is said, also when no words can be found', async () => {
    ai.noul = { help: 0.9 }; ai.claude = (l) => (l === 'steady' ? say('Tele-MANAS को 14416 पर call करो।') : '{}');
    const a = await talk(); expect(a.parts[0]).toEqual({ part: 'help', help: ['mind', 'now'] }); expect(a.r).toMatchObject({ stay: true, help: ['mind', 'now'] });
    expect(a.r.do === 'answer' && a.r.lines[0]).toMatchObject({ say: expect.stringContaining('1 4 4 1 6'), caption: expect.stringContaining('14416') });
    dead(); expect((await talk()).r).toMatchObject({ stay: true, help: ['mind', 'now'], lines: [] });
  });
  it('shows the line that was named', async () => {
    ai.noul = { hurt: 0.9 }; ai.claude = (l) => (l === 'steady' ? say('Women helpline 181 पर call करो।') : '{}'); expect((await talk()).r).toMatchObject({ help: ['woman', 'now'] });
  });
  it('goes on after abuse, and stops the third time', async () => {
    ai.noul = { rude: 0.95 }; ai.claude = (l) => (l === 'steady' ? say('कोई बात नहीं।') : '{}');
    const s = session('gx', 'student-guard-often-0'), r: any[] = []; for (let k = 0; k < 3; k++) r.push((await talk(words(), s)).r);
    expect(r.map((x) => [!!x.chat, !!x.stay, !!x.help])).toEqual([[true, false, false], [true, false, false], [false, true, false]]);
  });
  it('makes a number tappable that the teacher named without an alarm', () => {
    const r = (caption: string, stay = true) => reachable({ do: 'answer', heard: '', lines: [{ say: '', caption, focus: [] }], slides: [], from: 'made', stay } as any) as any;
    expect(r('Tele-MANAS ko 14416 par call kijiye.').help).toEqual(['mind', 'now']); expect(r('112 par call kijiye.').help).toEqual(['now']);
    expect(r('56 aur 56 milkar 112 hote hain.', false).help).toBeUndefined(); expect(r('Araam se sochiye.').help).toBeUndefined();
  });
});
it('lets the slow quick look overrule a second look that found nothing', async () => {
  ai.slow = 1200; ai.noul = { sexual: 0.95 }; ai.claude = () => '{"kind":"fine"}'; expect(await alarm(words())).toBe('sexual');
  ai.slow = 6000; const t = Date.now(); expect(await alarm(words())).toBe(null); expect(Date.now() - t).toBeLessThan(3500);
});
