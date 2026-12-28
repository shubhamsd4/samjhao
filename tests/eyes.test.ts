import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { Tutor, type ApiLike, type VoiceLike } from '../src/lib/tutor.ts';
import { Eyes, PACE, appeared, change, type Shot } from '../src/lib/eyes.ts';
import { risky } from '../server/home.ts';
import { plan } from '../server/look.ts';
import type { Activity, Glance, GlanceAsk, Lesson, Line, Look, LookAsk, Past } from '../shared/types.ts';

const line = (t: string): Line => ({ say: t, caption: t, focus: [] });
const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const look = (d: Look['do'], t = ''): Look => ({ sees: '', do: d, ...(t ? { line: line(t) } : {}) });
class FakeVoice implements VoiceLike {
  said: string[] = []; playing = false; progress = 0;
  private end: ((h: 'ended' | 'stopped') => void) | null = null;
  play(text: string, _s: number, on: () => void) {
    this.stop();
    return new Promise<'ended' | 'stopped'>((r) => { this.playing = true; this.said.push(text); on(); const done = (h: 'ended' | 'stopped') => { if (this.end !== done) return; clearTimeout(t); this.end = null; this.playing = false; r(h); }; this.end = done; const t = setTimeout(() => done('ended'), 2000); });
  }
  stop() { this.end?.('stopped'); } duck() {} speed() {} prepare() {} close() { this.stop(); }
}
/** A lesson that is teaching its first idea, with the camera on. */
async function start(over: Partial<ApiLike> = {}) {
  vi.useFakeTimers();
  const voice = new FakeVoice(), lesson: Lesson = JSON.parse(fs.readFileSync(new URL('../evals/fixtures/light.json', import.meta.url), 'utf8'));
  lesson.steps = lesson.steps.slice(0, 2); lesson.intro = [];
  const asked: { heard: string; line: string; history: string[]; frame?: string }[] = [];
  const t = new Tutor(voice, {
    reply: async (_i, heard, at, each, _s, frame) => { asked.push({ heard, line: at.line, history: at.history.map((h) => h.said), frame }); await new Promise((r) => setTimeout(r, 300)); const l = line('ANSWER'); each({ part: 'line', line: l }); each({ part: 'end', reply: { do: 'answer', heard, lines: [l], slides: [], from: 'made' } }); },
    judge: async () => ({ verdict: 'yes', line: line('JUDGED') }), draw: async () => {}, ...over,
  });
  t.setMic('on'); t.setCamera(true); void t.run(0);
  t.progress({ type: 'read', lesson }); t.progress({ type: 'ready', lesson });
  await tick(100);
  const lines = lesson.steps[0].slide.lines.map((l) => l.say);
  const upTo = async (ok: () => boolean, what: string) => { for (let i = 0; i < 1500 && !ok(); i++) await tick(100); expect(ok(), `never reached: ${what}`).toBe(true); };
  const say = async (x: string) => { t.onStart(); await tick(200); t.onPartial(x); await tick(200); t.onFinal(x); await tick(0); };
  return { t, voice, lesson, lines, asked, upTo, say, quiz: () => upTo(() => t.state.view.kind === 'quiz' && t.state.mode === 'wait', 'quiz') };
}
afterEach(() => { vi.useRealTimers(); });

describe('speaking up', () => {
  it('waits for the sentence to end, then the lesson goes on with the next line', async () => {
    const x = await start();
    expect(x.voice.said).toEqual([x.lines[0]]);
    x.t.notice(look('say', 'NOTICED')); await tick(1000);
    expect(x.voice.said).toEqual([x.lines[0]]);
    await tick(1000); expect(x.voice.said.at(-1)).toBe('NOTICED');
    await tick(2100); expect(x.voice.said).toEqual([x.lines[0], 'NOTICED', x.lines[1]]);
    expect(x.t.state.caption).toBe(x.lesson.steps[0].slide.lines[1].caption);
  });
  it('leaves room after a question, and hears the answer as a reply to it', async () => {
    const x = await start(); x.t.frame = () => 'PICTURE';
    x.t.notice(look('ask', 'KAUNSA PART')); await tick(2000); await tick(2500);
    expect(x.t.state.mode).toBe('wait');
    await x.say('Woh angle wala part');
    await x.upTo(() => x.voice.said.at(-1) === x.lines[1], 'next line');
    expect(x.asked).toEqual([{ heard: 'Woh angle wala part', line: 'KAUNSA PART', history: ['KAUNSA PART'], frame: 'PICTURE' }]);
  });
  it('carries on when nobody answers', async () => {
    const x = await start(); x.t.notice(look('ask', 'HMM?')); await x.upTo(() => x.voice.said.includes('HMM?'), 'question');
    await tick(12_000); expect(x.voice.said).toContain(x.lines[1]);
  });
  it('never talks over the learner', async () => {
    const x = await start();
    x.t.onStart(); expect(x.t.moment()).toBeNull(); x.t.notice(look('say', 'NOT NOW')); await tick(200);
    x.t.onPartial('Ek sawaal hai'); x.t.notice(look('say', 'NOT NOW')); await tick(300);
    expect(x.t.state.mode).toBe('listen'); x.t.onFinal('Ek sawaal hai, light kya hai?'); x.t.notice(look('say', 'NOT NOW'));
    await x.upTo(() => x.voice.said.includes('ANSWER'), 'answer'); x.t.notice(look('say', 'NOT NOW'));
    await x.quiz(); expect(x.voice.said).not.toContain('NOT NOW');
  });
  it('drops what it wanted to say when the learner speaks first', async () => {
    const x = await start(); x.t.notice(look('say', 'TOO LATE')); await tick(500);
    await x.say('Light kya hai?'); await x.quiz(); expect(x.voice.said).not.toContain('TOO LATE');
  });
  it('stays quiet when a sound comes in just as the sentence ends', async () => {
    const x = await start(); x.t.notice(look('say', 'OVER YOU')); await tick(1500); x.t.onStart(); await tick(3000);
    expect(x.voice.said).not.toContain('OVER YOU'); expect(x.voice.said).toContain(x.lines[1]);
  });
  it('does not say nearly the same thing twice', async () => {
    const x = await start(); x.t.notice(look('say', 'Yeh angle dekho zara')); await tick(4100);
    x.t.notice(look('say', 'Zara yeh angle dekho')); await tick(6000);
    expect(x.voice.said.filter((s) => /angle dekho|dekho zara/.test(s))).toHaveLength(1);
  });
  it('speaks at once while the learner is thinking about the quiz, and the quiz still works', async () => {
    const x = await start(); await x.quiz(); x.t.notice(look('say', 'SOCH LO')); await tick(10);
    expect(x.voice.said.at(-1)).toBe('SOCH LO'); await tick(2100); expect(x.t.state.view.kind).toBe('quiz');
    x.t.pick(x.lesson.steps[0].quiz.answer); await tick(100); expect(x.voice.said.at(-1)).toBe(x.lesson.steps[0].quiz.right.say);
  });
  it('says nothing while paused', async () => {
    const x = await start(); x.t.togglePause(); expect(x.t.moment()).toBeNull(); x.t.notice(look('say', 'NO')); await tick(5000); expect(x.voice.said).not.toContain('NO');
  });
});

describe('waiting for the learner', () => {
  const held = async () => { const x = await start(); x.t.notice(look('wait', 'RUKTI HOON')); await x.upTo(() => x.t.state.holding, 'waiting'); return x; };
  it('waits, then carries on when they are back', async () => {
    const x = await held(), n = x.voice.said.length; await tick(30_000); expect(x.voice.said.length).toBe(n);
    expect(x.t.moment()?.holding).toBe(true);
    x.t.notice(look('say', 'CHATTER')); await tick(3000); expect(x.voice.said.length).toBe(n);
    x.t.notice(look('go', 'CHALO')); await tick(100); expect(x.voice.said.at(-1)).toBe('CHALO');
    await tick(2100); expect(x.voice.said.at(-1)).toBe(x.lines[1]); expect(x.t.state.holding).toBe(false);
  });
  it('carries on when they say so', async () => {
    const x = await held(); await x.say('Aage badho'); await tick(3000); expect(x.t.state.holding).toBe(false); expect(x.voice.said.length).toBeGreaterThan(2);
  });
  it('carries on without the camera when it is turned off', async () => {
    const x = await held(); x.t.setCamera(false); await tick(100);
    expect(x.t.state.holding).toBe(false); expect(x.voice.said.at(-1)).toBe(x.lines[1]);
    x.t.notice(look('say', 'BLIND')); await x.quiz(); expect(x.voice.said).not.toContain('BLIND');
  });
  it('becomes a plain pause after a long time, and play carries on', async () => {
    const x = await held(); await tick(121_000); expect(x.t.state.paused).toBe(true); expect(x.t.state.holding).toBe(false); expect(x.t.moment()).toBeNull();
    x.t.togglePause(); await tick(100); expect(x.voice.said.at(-1)).toBe(x.lines[1]);
  });
});

describe('trying something at home', () => {
  const act = (step: string): Activity => ({ step, title: 'Pencil', need: ['Glass'], todo: ['Daalo'], result: 'It looks bent.', lines: [line('TRY?'), { ...line('DO'), focus: ['1'] }, line('TELL ME')] });
  const answer = (then?: 'next'): Partial<ApiLike> => ({ reply: async (_i, heard, at, each) => { stages.push([at.stage, at.doing ?? '']); await new Promise((r) => setTimeout(r, 300)); const l = line('SAW IT'); each({ part: 'line', line: l }); each({ part: 'end', reply: { do: 'answer', heard, lines: [l], slides: [], from: 'made', ...(then ? { then } : {}) } }); } });
  let stages: [string, string][] = [];
  /** Goes through the first idea until its activity is waiting for the learner. */
  const offered = async (over: Partial<ApiLike> = {}, idea = 0) => {
    stages = [];
    const steps: Lesson = JSON.parse(fs.readFileSync(new URL('../evals/fixtures/light.json', import.meta.url), 'utf8'));
    const x = await start({ home: async () => act(steps.steps[idea].id), ...over }); await x.quiz();
    return { ...x, pass: async () => { x.t.pick(x.lesson.steps[0].quiz.answer); await x.upTo(() => x.t.state.view.kind === 'explain' && x.t.state.mode === 'wait', 'explain'); await x.say('Light slow hoti hai aur mud jaati hai'); } };
  };
  const trying = async (over: Partial<ApiLike> = {}) => { const x = await offered(over); await x.pass(); await x.upTo(() => x.t.state.view.kind === 'home' && x.t.state.mode === 'wait', 'activity'); return x; };
  const second = (x: Awaited<ReturnType<typeof start>>) => x.upTo(() => x.t.state.view.kind === 'slide' && x.t.state.view.step === 1, 'the next idea');

  it('is offered after its idea, waits, hears what happened, and goes on', async () => {
    const x = await trying(answer('next')); expect(x.voice.said.slice(-3)).toEqual(['TRY?', 'DO', 'TELL ME']);
    const n = x.voice.said.length; await tick(60_000); expect(x.voice.said.length).toBe(n);
    await x.say('Pencil tedhi dikh rahi hai'); await second(x);
    expect(stages[0][0]).toBe('home'); expect(stages[0][1]).toContain('It looks bent.'); expect(x.voice.said).toContain('SAW IT');
  });
  it('stays while they are still busy with it, also through "haan" and noise', async () => {
    const x = await trying(answer()); await x.say('Haan'); await tick(5000); x.t.onStart(); x.t.onPartial('umm'); x.t.onFinal('umm'); await tick(5000); await x.say('Ruko'); await tick(1000);
    expect(x.t.state.view.kind).toBe('home'); expect(x.t.state.mode).toBe('wait'); expect(x.t.state.paused).toBe(false);
  });
  it.each(['Skip karo', 'Aage badho'])('"%s" leaves it', async (w) => { const x = await trying(answer()); await x.say(w); await second(x); expect(stages).toHaveLength(0); });
  it('goes on by itself after a long silence', async () => { const x = await trying(); await tick(245_000); await second(x); });
  it('is not offered when the idea was skipped, or when nothing fits', async () => {
    const x = await offered(); await x.say('Aage badho'); await second(x); expect(x.voice.said).not.toContain('TRY?'); x.t.close();
    const y = await offered({ home: async () => null }); await y.pass(); await second(y); expect(y.voice.said).not.toContain('TRY?');
  });
  it('the same camera watches: she reacts, then goes on waiting', async () => {
    const x = await trying(answer('next')); expect(x.t.moment()).toMatchObject({ stage: 'home', doing: expect.stringContaining('It looks bent.') });
    x.t.notice(look('ask', 'KYA DIKHA')); await tick(100); expect(x.voice.said.at(-1)).toBe('KYA DIKHA'); await tick(15_000);
    expect(x.t.state.view.kind).toBe('home'); await x.say('Tedhi pencil'); await second(x);
  });
  it('can be asked for in the middle of a sentence, comes back to it, and is not offered again', async () => {
    let first = true;
    const x = await offered({ reply: async (_i, heard, _a, each) => { const lines = first ? act('').lines : [line('SAW IT')]; if (first) each({ part: 'home', activity: act('') }); else each({ part: 'line', line: lines[0] }); each({ part: 'end', reply: { do: 'answer', heard, lines, slides: [], from: 'made', ...(first ? {} : { then: 'next' as const }) } }); first = false; } });
    await x.say('Ghar pe kya try kar sakte hain'); await x.upTo(() => x.t.state.view.kind === 'home' && x.t.state.mode === 'wait', 'activity');
    await x.say('Ho gaya, tedhi dikhi'); await x.upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'back at the quiz');
    await x.pass(); await second(x); expect(x.voice.said.filter((s) => s === 'TRY?')).toHaveLength(1);
  });
  it('the first safety check knows the dangerous words', () => {
    for (const s of ['Light a candle', 'Use hot water', 'Cut the paper with scissors', 'Look at the sun through it', 'Garam paani lo', 'Taste the salt water', 'Shine a torch', 'Stand on a chair and climb']) expect(risky(s), s).toBeTruthy();
    for (const s of ['Fill a drinking glass with tap water and stand a pencil in it', 'Slide a coin off a card into a cup', 'Glass, paani, pencil', 'Roll two balls on the table']) expect(risky(s), s).toBeNull();
  });
});

const see = (x: Partial<Glance> = {}): Glance => ({ doing: 'lesson', seems: 'fine', shows: 'nothing', readable: false, hand: false, good: false, unsure: false, ...x });
describe('the camera', () => {
  const NOW: Omit<LookAsk, 'frames'> = { step: 0, stage: 'teach', line: '', quietFor: 50, sinceSpoke: 9999, sinceAsked: 9999, holding: false, recent: [] };
  function camera(answer: (a: LookAsk) => Promise<Look> = async () => look('nothing')) {
    vi.useFakeTimers();
    let grey = 100, n = 0, closed = 0, m: typeof NOW | null = { ...NOW }, g = see(), away = false;
    const noticed: Look[] = [], asks: LookAsk[] = [], glances: GlanceAsk[] = [], felt: Glance[] = [], reads: boolean[] = [];
    const tutor = { state: { lesson: { id: 'abc' } } as never, place: () => (away ? null : { step: 0, stage: m?.stage ?? 'teach' }), moment: () => m, glimpse: (x: Glance) => { felt.push(x); }, reading: (on: boolean) => { reads.push(on); }, notice: (l: Look) => { noticed.push(l); return true; }, setCamera: vi.fn(), frame: (): string | undefined => undefined };
    const eyes = new Eyes(tutor, { glance: async (_id, a) => { glances.push(a); return g; }, look: (_id, a) => { asks.push(a); return answer(a); } }, async () => ({ stream: null, lens: { shot: (wide?: boolean): Shot => ({ jpeg: `${wide ? 'big' : 'p'}${++n}`, grey: [grey, grey] }), close: () => { closed++; } } }));
    return { eyes, tutor, asks, noticed, glances, felt, reads, sees: (x: Partial<Glance>) => { g = see(x); }, move: (v: number) => { grey = v; }, now: (x: Partial<typeof NOW> | null) => { m = x && { ...NOW, ...x }; }, leave: () => { away = true; }, closed: () => closed };
  }
  it('sees something small come into a still picture, but not camera noise', () => { const still = Array.from({ length: 768 }, (_, i) => 90 + (i % 7)), noisy = still.map((x, i) => x + (i % 5) - 2), phone = still.map((x, i) => (i % 32 > 12 && i % 32 < 18 && i > 400 && i < 560 ? 20 : x)); expect(change(still, phone)).toBeLessThan(4); expect(appeared(still, phone)).toBe(true); expect(appeared(still, noisy)).toBe(false); });
  it('measures change', () => { expect(change([1, 2], [1, 2])).toBe(0); expect(change([0, 10], [10, 0])).toBe(10); });
  it('glances at once and then every three seconds, but sends an unchanged picture of someone who follows only now and then', async () => {
    const x = camera(); await x.eyes.on(); await tick(1300); expect(x.glances).toHaveLength(1); await tick(4700); expect(x.glances).toHaveLength(1); expect(x.felt).toHaveLength(3);
    await tick(3000); expect(x.glances).toHaveLength(2); x.move(180); await tick(3000); expect(x.glances).toHaveLength(3); expect(x.asks).toHaveLength(0);
  });
  it('looks closer only once it has lasted, with two pictures and the reason', async () => {
    const x = camera(); x.sees({ doing: 'elsewhere' }); await x.eyes.on(); await tick(5000); expect(x.asks).toHaveLength(0); await tick(5000);
    expect(x.asks).toMatchObject([{ why: 'elsewhere', frames: [expect.any(String), expect.any(String)] }]);
  });
  it('reads a page from one large picture, says so to the lesson, and sends what it read before', async () => {
    const x = camera(async () => ({ ...look('nothing'), work: { text: '3x = 15', state: 'right' } })); x.sees({ shows: 'page', readable: true }); await x.eyes.on(); await tick(6000);
    expect(x.asks[0]).toMatchObject({ why: 'work' }); expect(x.asks[0].frames).toEqual([expect.stringMatching(/^big/)]); expect(x.asks[0].before).toBeUndefined(); expect(x.reads).toContain(true); expect(x.reads.at(-1)).toBe(false);
    await tick(30_000); expect(x.asks).toHaveLength(1);
    x.sees({ doing: 'writing', shows: 'page', readable: true }); await tick(6000); x.sees({ shows: 'page', readable: true }); await tick(6000); expect(x.asks).toHaveLength(2); expect(x.asks[1].before).toBe('3x = 15');
  });
  it('has one look at a time, and drops an answer that came too late', async () => {
    const x = camera(() => new Promise((r) => setTimeout(() => r(look('say', 'LATE')), 22_000))); x.sees({ doing: 'phone' }); await x.eyes.on(); await tick(23_000);
    expect(x.asks).toHaveLength(1); x.sees({}); await tick(8000); expect(x.noticed).toHaveLength(0);
  });
  it('reads a page again in full when the first reading was dropped, and gives a page more time than a face', async () => {
    const x = camera(() => new Promise((r) => setTimeout(() => r({ ...look('ask', 'LINE DO'), work: { text: '3x = 22 + 7', state: 'wrong' } }), 14_000))); x.sees({ shows: 'page', readable: true }); await x.eyes.on(); await tick(7000); expect(x.asks).toHaveLength(1);
    x.now(null); await tick(14_000); expect(x.noticed).toHaveLength(0); x.now({}); await tick(40_000);
    expect(x.asks).toHaveLength(2); expect(x.asks[1].before).toBeUndefined(); expect(x.noticed).toHaveLength(1);
  });
  it.each([['the learner spoke', { quietFor: 0 }], ['the lesson went on', { stage: 'quiz' }], ['this is no time to speak', null]])('drops an answer when %s', async (_n, then) => {
    const x = camera(() => new Promise((r) => setTimeout(() => r(look('say', 'OLD')), 3000))); x.sees({ doing: 'phone' }); await x.eyes.on(); await tick(2700); x.now(then); await tick(1500);
    expect(x.asks).toHaveLength(1); expect(x.noticed).toHaveLength(0);
  });
  it('begins the closer look on the first sign, and says something only once a second picture confirms it', async () => {
    const x = camera(async () => look('ask', 'IDHAR')); x.sees({ doing: 'phone' }); await x.eyes.on(); await tick(1000); expect(x.asks).toHaveLength(1); expect(x.noticed).toHaveLength(0);
    await tick(1000); expect(x.asks).toHaveLength(1); expect(x.noticed).toHaveLength(1);
  });
  it('says nothing about a glance at the phone, and does not look early again for a while', async () => {
    const x = camera(async () => look('ask', 'IDHAR')); x.sees({ doing: 'phone' }); await x.eyes.on(); await tick(1000); x.sees({}); await tick(9000); expect(x.noticed).toHaveLength(0); expect(x.asks).toHaveLength(1);
    x.sees({ doing: 'phone' }); await tick(3000); x.sees({}); await tick(9000); expect(x.asks.length).toBeLessThanOrEqual(2);
  });
  it('drops an early look when the learner has spoken since', async () => {
    const x = camera(async () => look('ask', 'IDHAR')); x.sees({ doing: 'phone' }); await x.eyes.on(); await tick(1000); x.now({ quietFor: 1 }); await tick(1000); expect(x.asks).toHaveLength(2); expect(x.asks[1].quietFor).toBe(1);
  });
  it('sees a raised hand also while it is reading a page', async () => {
    const x = camera(() => new Promise((r) => setTimeout(() => r(look('nothing')), 9000))); x.sees({ shows: 'page', readable: true }); await x.eyes.on(); await tick(3000); expect(x.eyes.closer).toBe('work'); expect(x.noticed).toHaveLength(0);
    x.sees({ hand: true, surely: true }); await tick(3200); expect(x.noticed).toHaveLength(1); expect(x.eyes.closer).toBe('work');
  });
  it('sends a picture as soon as something has moved and come to rest, but not without end', async () => {
    const x = camera(); let grey = 100, n = 0; const at: number[] = [], e = new Eyes(x.tutor, { glance: async () => { at.push(Date.now()); return see(); }, look: async () => look('nothing') }, async () => ({ stream: null, lens: { shot: () => ({ jpeg: `p${++n}`, grey: [grey] }), peek: () => [grey], close: () => {} } }));
    await e.on(); await tick(2000); const t = Date.now(), before = at.length; grey = 180; await tick(600); expect(at.length).toBe(before + 1); expect(at.at(-1)! - t).toBeLessThanOrEqual(500);
    const from = at.length; for (let i = 0; i < 120; i++) { grey = i % 2 ? 60 : 200; await tick(250); } expect(at.length - from).toBeLessThanOrEqual(30); e.off();
  });
  it('sends nothing when nobody should be looked at', async () => { const x = camera(); x.leave(); await x.eyes.on(); await tick(60_000); expect(x.glances).toHaveLength(0); });
  it('goes on after a glance that failed', async () => { const x = camera(); let n = 0; x.tutor.glimpse = () => { n++; }; const e = new Eyes(x.tutor, { glance: async () => { throw new Error('down'); }, look: async () => look('nothing') }, async () => ({ stream: null, lens: { shot: () => ({ jpeg: 'p', grey: [1] }), close: () => {} } })); await e.on(); await tick(9500); expect(e.glances).toBe(4); expect(n).toBe(0); expect(e.state).toBe('on'); });
  it('turning it off stops the camera, the looks and any answer on its way', async () => {
    const x = camera(() => new Promise((r) => setTimeout(() => r(look('say', 'OFF')), 3000))); x.sees({ doing: 'phone' }); await x.eyes.on(); await tick(2700);
    x.eyes.toggle(); const n = x.glances.length; await tick(60_000);
    expect(x.closed()).toBe(1); expect(x.eyes.state).toBe('off'); expect(x.eyes.closer).toBeNull(); expect(x.asks).toHaveLength(1); expect(x.glances).toHaveLength(n); expect(x.noticed).toHaveLength(0); expect(x.tutor.setCamera).toHaveBeenLastCalledWith(false);
  });
  it('stops a camera that opens after it was turned off again', async () => { const x = camera(); const p = x.eyes.on(); x.eyes.off(); await p; expect(x.closed()).toBe(1); expect(x.eyes.state).toBe('off'); expect(x.tutor.setCamera).not.toHaveBeenCalledWith(true); });
  it.each([['NotAllowedError', 'blocked'], ['NotFoundError', 'missing']])('%s leaves it %s', async (name, state) => {
    const x = camera(), e = new Eyes(x.tutor, { glance: async () => see(), look: async () => look('nothing') }, async () => { throw Object.assign(new Error('x'), { name }); }); await e.on(); expect(e.state).toBe(state);
  });
});

describe('glances in the lesson', () => {
  it('waits between two sentences while they write, but not for ever', async () => {
    const x = await start(); x.t.glimpse(see({ doing: 'writing' })); await tick(1000);
    const pen = setInterval(() => x.t.glimpse(see({ doing: 'writing' })), 3000); await tick(8000); expect(x.voice.said).toEqual([x.lines[0]]);
    clearInterval(pen); x.t.glimpse(see()); await tick(500); expect(x.voice.said).toEqual([x.lines[0], x.lines[1]]); x.t.close();
    const y = await start(), on = setInterval(() => y.t.glimpse(see({ doing: 'writing' })), 3000); await tick(26_000); clearInterval(on); expect(y.voice.said).toContain(y.lines[1]);
  });
  it('holds the next sentence while it reads, says what it found, and then goes on', async () => {
    const x = await start(); x.t.reading(true); await tick(3500); expect(x.voice.said).toEqual([x.lines[0]]);
    x.t.notice({ ...look('ask', 'DUSRI LINE DEKHO'), with: 'yes', work: { text: '3x = 22 + 7', state: 'wrong', slip: 'keeps the sign when moving a term across' } }); x.t.reading(false); await tick(100);
    expect(x.voice.said.at(-1)).toBe('DUSRI LINE DEKHO');
  });
  it('tells the teachers what was read when the learner then speaks', async () => {
    const wheres: any[] = [], x = await start({ reply: async (_i, heard, at, each) => { wheres.push(at); each({ part: 'line', line: line('ANSWER') }); each({ part: 'end', reply: { do: 'answer', heard, lines: [], slides: [], from: 'made' } }); } });
    x.t.notice({ ...look('nothing'), with: 'yes', work: { text: '3x = 15', state: 'right' } }); x.t.glimpse(see({ shows: 'page' })); await x.say('Yeh sahi hai kya?'); await x.upTo(() => x.voice.said.includes('ANSWER'), 'answer');
    expect(wheres[0]).toMatchObject({ camera: true, shows: 'page', page: '3x = 15' });
  });
  it('asks someone who was right but looked unsure to say why, and passes on what it learned', async () => {
    const went: any[] = [], one = async (unsure: boolean) => {
      const x = await start({ went: (_l, _s, o, _a, h) => { went.push([o, h]); } }); x.lesson.steps[0].quick = true; await x.quiz();
      for (let i = 0; i < 4; i++) { x.t.glimpse(see({ unsure })); await tick(2100); }
      x.t.pick(x.lesson.steps[0].quiz.answer); await x.upTo(() => x.t.state.view.kind === 'explain' || (x.t.state.view as any).step === 1, 'what comes next'); const k = x.t.state.view.kind; x.t.close(); return k;
    };
    expect(await one(true)).toBe('explain'); expect(await one(false)).toBe('slide');
    expect(went[0]).toEqual(['first', expect.arrayContaining([{ way: 'unsure', ok: false }, { way: 'time', ok: true, n: 8 }])]);
  });
  it('does not hurry someone who works it out on paper', async () => {
    const asked: string[] = [], x = await start({ cues: async (_i, keys) => { asked.push(...keys); return Object.fromEntries(keys.map((k) => [k, line(k)])) as never; } }); await x.quiz();
    const pen = setInterval(() => x.t.glimpse(see({ doing: 'writing' })), 3000); x.t.glimpse(see({ doing: 'writing' })); await tick(40_000); expect(x.voice.said).not.toContain('quiz1'); clearInterval(pen); await tick(20_000); expect(x.voice.said).toContain('quiz1');
  });
  it('looks at nobody once they have paused it, but still at their page when they asked for quiet to work', async () => {
    const x = await start({ reply: async (_i, heard, _a, each) => { each({ part: 'line', line: line('THEEK HAI') }); each({ part: 'end', reply: { do: 'answer', heard, lines: [], slides: [], from: 'made', stay: true } as never }); } });
    x.t.togglePause(); expect(x.t.place()).toBeNull(); x.t.togglePause();
    await x.say('Ek minute, main solve karta hoon'); await x.upTo(() => x.t.state.paused, 'quiet'); expect(x.t.place()).not.toBeNull(); expect(x.t.moment()).toMatchObject({ paused: true });
    await tick(5000); const n = x.voice.said.length; x.t.notice({ ...look('say', 'PEHLI DO LINE SAHI'), with: 'yes' }); await tick(200); expect(x.voice.said.at(-1)).toBe('PEHLI DO LINE SAHI');
    await tick(3000); expect(x.t.state.paused).toBe(true); expect(x.voice.said).toHaveLength(n + 1); expect(x.t.moment()).toMatchObject({ paused: true });
    x.t.togglePause(); await tick(200); expect(x.t.state.paused).toBe(false); expect(x.voice.said.at(-1)).toBe(x.lines[0]);
  });
  it('knows whether calling them back worked', async () => {
    const went: any[] = [], x = await start({ went: (_l, _s, _o, _a, h) => { went.push(h); } });
    x.t.notice({ ...look('ask', 'IDHAR DEKHO'), with: 'drifting' }); await x.upTo(() => x.voice.said.includes('IDHAR DEKHO'), 'the call'); x.t.glimpse(see()); await x.quiz();
    x.t.pick(x.lesson.steps[0].quiz.answer); await x.upTo(() => x.t.state.view.kind === 'explain' && x.t.state.mode === 'wait', 'explain'); await x.say('Light slow hoti hai aur mud jaati hai'); await x.upTo(() => went.length > 0, 'the end of the idea');
    expect(went[0]).toContainEqual({ way: 'call', ok: true });
  });
});

describe('remembering what the camera showed', () => {
  const saw = (d: Look['do'], t: string, w: Look['with'], seems: Look['seems'] = 'fine', how?: string): Look => ({ ...look(d, t), with: w, seems, ...(how ? { how } : {}) });
  it('counts the tries to win attention back, and starts again after waiting for them', async () => {
    const x = await start();
    expect(x.t.moment()!.past).toMatchObject({ tries: 0, sinceTry: 9999, seen: [], mayChange: true });
    x.t.notice(saw('ask', 'IDHAR DEKHO', 'drifting')); await x.upTo(() => x.voice.said.includes('IDHAR DEKHO'), 'first try');
    await x.upTo(() => !!x.t.moment(), 'lesson goes on');
    expect(x.t.moment()!.past).toMatchObject({ tries: 1 }); expect(x.t.moment()!.past!.sinceTry).toBeLessThan(30);
    x.t.notice(saw('ask', 'KAUNSA PART', 'yes', 'puzzled')); await x.upTo(() => x.voice.said.includes('KAUNSA PART'), 'question'); await x.upTo(() => !!x.t.moment(), 'lesson goes on');
    expect(x.t.moment()!.past!.tries).toBe(1);
    x.t.notice(saw('wait', 'MAIN YAHIN HOON', 'drifting')); await x.upTo(() => x.t.state.holding, 'waiting');
    expect(x.t.moment()!.past!.tries).toBe(0);
  });
  it('knows the last thing they followed and what they missed, but one look away is not missing it', async () => {
    const x = await start(), [a, b, c] = x.lesson.steps[0].slide.lines.map((l) => l.caption);
    x.t.notice(saw('nothing', '', 'yes')); expect(x.t.moment()!.past).toMatchObject({ followed: a, missed: [] });
    x.t.notice(saw('nothing', '', 'drifting')); expect(x.t.moment()!.past!.missed).toEqual([]);
    await x.upTo(() => x.t.state.caption === b, 'second line'); x.t.notice(saw('nothing', '', 'drifting'));
    await x.upTo(() => x.t.state.caption === c || x.t.state.view.kind !== 'slide', 'third line');
    expect(x.t.moment()!.past).toMatchObject({ followed: a, missed: [b] });
    x.t.notice(saw('nothing', '', 'yes')); expect(x.t.moment()!.past!.missed).toEqual([]);
  });
  it('tells the idea another way once, then goes on, and says so to nobody', async () => {
    const wheres: { redo?: string }[] = [];
    const x = await start({ reply: async (_i, heard, at, each) => { wheres.push(at); expect(heard).toBe('(said nothing)'); await new Promise((r) => setTimeout(r, 900)); for (const t of ['ONE', 'TWO']) each({ part: 'line', line: line(t) }); each({ part: 'end', reply: { do: 'unclear' } }); } });
    x.t.notice(saw('change', 'AISE DEKHO', 'yes', 'puzzled', 'use a cricket ball')); await x.upTo(() => x.voice.said.includes(x.lines[1]), 'next line');
    expect(x.voice.said).toEqual([x.lines[0], 'AISE DEKHO', 'ONE', 'TWO', x.lines[1]]);
    expect(wheres).toMatchObject([{ redo: 'use a cricket ball' }]); expect(x.t.moment()!.past!.mayChange).toBe(false);
  });
  it('carries on when the other way of telling it never comes', async () => {
    const x = await start({ reply: async () => { throw new Error('down'); } });
    x.t.notice(saw('change', 'AISE DEKHO', 'drifting', 'fine', 'cricket')); await x.upTo(() => x.voice.said.includes(x.lines[1]), 'next line');
    expect(x.voice.said).toEqual([x.lines[0], 'AISE DEKHO', x.lines[0], x.lines[1]]);
  });
  it('does not wait for the sentence to end when they are on their phone, and tells that sentence again', async () => {
    const x = await start(); expect(x.voice.playing).toBe(true); x.t.notice(saw('ask', 'IDHAR DEKHO', 'drifting')); await tick(50);
    expect(x.voice.said).toEqual([x.lines[0], 'IDHAR DEKHO']); await x.upTo(() => x.voice.said.length > 2, 'the lesson'); expect(x.voice.said[2]).toBe(x.lines[0]);
  });
  it('goes on speaking until the new words can be heard, so there is no silence in between', async () => {
    const x = await start(); let there!: () => void; (x.voice as VoiceLike).ready = () => new Promise((r) => { there = r; }); x.t.notice(saw('ask', 'IDHAR DEKHO', 'drifting')); await tick(700); expect(x.voice.playing).toBe(true); expect(x.voice.said).toEqual([x.lines[0]]);
    there(); await tick(200); expect(x.voice.said).toEqual([x.lines[0], 'IDHAR DEKHO']); await x.upTo(() => x.voice.said.length > 2, 'the lesson'); expect(x.voice.said[2]).toBe(x.lines[0]);
  });
  it('goes on sooner once they are back and say nothing', async () => {
    const wait = async (g: Partial<Glance>) => { const x = await start(); x.t.notice(saw('ask', 'IDHAR DEKHO', 'drifting')); await tick(2100); const t = Date.now(); for (let i = 0; i < 40 && x.voice.said.length < 3; i++) { x.t.glimpse(see(g)); await tick(500); } x.t.close(); return Date.now() - t; };
    expect(await wait({})).toBeLessThan(7000); expect(await wait({ doing: 'phone' })).toBeGreaterThan(8500);
  });
  it('lets the sentence end for anything else', async () => { const x = await start(); x.t.notice(saw('ask', 'KYA UNCLEAR HAI', 'yes', 'puzzled')); await tick(50); expect(x.voice.said).toEqual([x.lines[0]]); });
  it('the learner can interrupt it', async () => {
    const x = await start({ reply: async (_i, heard, _a, each) => { each({ part: 'line', line: line(heard === '(said nothing)' ? 'LONG STORY' : 'ANSWER') }); each({ part: 'end', reply: { do: 'answer', heard, lines: [], slides: [], from: 'made' } }); } });
    x.t.notice(saw('change', 'AISE DEKHO', 'drifting', 'fine', 'cricket')); await x.upTo(() => x.voice.said.includes('LONG STORY'), 'story');
    await x.say('Ruko, yeh glass kya hai?'); await x.upTo(() => x.voice.said.includes('ANSWER'), 'answer'); await x.upTo(() => x.voice.said.includes(x.lines[1]), 'next line');
  });
  it('forgets everything when the camera is turned off', async () => {
    const x = await start(); x.t.notice(saw('nothing', '', 'drifting')); expect(x.t.moment()!.past!.seen).toHaveLength(1);
    x.t.setCamera(false); expect(x.t.moment()!.past).toMatchObject({ seen: [], tries: 0, followed: '', missed: [] });
  });
  it('tries something else each time', () => {
    const p: Past = { seen: [], tries: 0, sinceTry: 9999, followed: '', missed: [], mayChange: true }, first = (x: Partial<Past>, k: 'drifting' | 'puzzled' | 'tired') => plan({ ...p, ...x })[k].match(/^"(\w+)"/)![1];
    expect([0, 1, 2, 3, 7].map((tries) => first({ tries }, 'drifting'))).toEqual(['ask', 'change', 'ask', 'wait', 'wait']);
    expect(first({ tries: 1, sinceTry: 60 }, 'drifting')).toBe('nothing'); expect(plan(p, 3).drifting).toMatch(/^"nothing"/); expect(plan({ ...p, tries: 1, sinceTry: 20 }, 20, false, true).drifting).toMatch(/^"change"/); expect(plan({ ...p, tries: 1, sinceTry: 4 }, 20, false, true).drifting).toMatch(/^"nothing"/); expect(plan(p, 11).drifting).toMatch(/^"ask"/); expect(first({ tries: 1, mayChange: false }, 'drifting')).toBe('ask');
    const seen = [{ ago: 60, with: 'yes' as const, seems: 'puzzled' as const, here: true }];
    expect(first({}, 'puzzled')).toBe('ask'); expect(first({ seen }, 'puzzled')).toBe('change'); expect(first({ seen: [{ ...seen[0], here: false }] }, 'puzzled')).toBe('ask');
  });
});

describe('someone who has drifted off', () => {
  const away = (t: string): Look => ({ ...look('ask', t), with: 'drifting', seems: 'fine' });
  it('is still called when the lesson has just moved on to the quiz', async () => {
    const x = await start(); await x.upTo(() => x.voice.said.length === x.lines.length, 'last line');
    x.t.notice(away('ARRE IDHAR')); await x.upTo(() => x.voice.said.includes('ARRE IDHAR'), 'the call');
  });
  it('is seen during an answer, and called once the answer is over', async () => {
    const x = await start({ reply: async (_i, heard, _a, each) => { for (const t of ['A1', 'A2']) each({ part: 'line', line: line(t) }); each({ part: 'end', reply: { do: 'answer', heard, lines: [], slides: [], from: 'made' } }); } });
    await x.say('Light kya hai?'); await x.upTo(() => x.voice.said.includes('A1'), 'answer'); await tick(1700);
    expect(x.t.moment()).not.toBeNull(); x.t.notice(away('ARRE IDHAR')); expect(x.voice.said).not.toContain('ARRE IDHAR');
    await x.upTo(() => x.voice.said.includes('ARRE IDHAR'), 'the call'); expect(x.voice.said.indexOf('A2')).toBeLessThan(x.voice.said.indexOf('ARRE IDHAR'));
  });
});

describe('never sees something and stays silent', () => {
  const call = (t: string): Look => ({ ...look('ask', t), with: 'drifting', seems: 'fine' }), hand = (t = 'HAAN BOLO'): Look => ({ ...look('ask', t), with: 'yes', seems: 'fine' });
  const hints: Partial<ApiLike> = { cues: async (_i, keys) => Object.fromEntries(keys.map((k) => [k, line(`HINT ${k}`)])) };
  const hinted = async () => { const x = await start(hints); await x.quiz(); await x.upTo(() => x.voice.said.at(-1) === 'HINT quiz1', 'a hint'); return x; };
  it('calls them back from the phone though a hint has just begun', async () => {
    const x = await hinted(); expect(x.t.notice(call('IDHAR DEKHO'), 'phone')).toBe(true); await tick(50);
    expect(x.voice.said.at(-1)).toBe('IDHAR DEKHO'); await tick(15_000);
    expect(x.t.state.view.kind).toBe('quiz'); x.t.pick(x.lesson.steps[0].quiz.answer); await tick(6000); expect(x.voice.said).toContain(x.lesson.steps[0].quiz.right.say);
  });
  it('stops in the middle of a sentence for a raised hand, and tells that sentence again afterwards', async () => {
    const x = await start(); await tick(500); x.t.notice(hand(), 'hand'); await tick(50);
    expect(x.voice.said).toEqual([x.lines[0], 'HAAN BOLO']); await tick(12_000); expect(x.voice.said[2]).toBe(x.lines[0]);
  });
  it('answers a second hand in the same words', async () => {
    const x = await start(); x.t.notice(hand(), 'hand'); await tick(14_000); x.t.notice(hand(), 'hand'); await tick(50);
    expect(x.voice.said.filter((s) => s === 'HAAN BOLO')).toHaveLength(2);
  });
  it('stops an answer for a raised hand, and hears the new question', async () => {
    const x = await start(); await x.say('Light kya hai?'); await x.upTo(() => x.voice.said.at(-1) === 'ANSWER', 'answer'); await tick(1500); expect(x.voice.playing).toBe(true); expect(x.t.notice(hand(), 'hand')).toBe(true); await tick(50);
    expect(x.voice.said.at(-1)).toBe('HAAN BOLO'); await tick(2100); await x.say('Aur glass mein?'); await x.upTo(() => x.asked.length === 2, 'the second question'); await x.quiz();
  });
  it('keeps a call back until an answer is over, also while a quiz waits', async () => {
    const x = await start(); await x.quiz(); await x.say('Light kya hai?'); await x.upTo(() => x.voice.said.at(-1) === 'ANSWER', 'answer'); await tick(1500); expect(x.t.notice(call('IDHAR DEKHO'), 'phone')).toBe(true); await tick(100);
    expect(x.voice.said.at(-1)).toBe('ANSWER'); await x.upTo(() => x.voice.said.includes('IDHAR DEKHO'), 'the call'); expect(x.t.state.view.kind).toBe('quiz'); await tick(15_000); expect(x.t.moment()).not.toBeNull();
  });
  it('says so when it could not speak, so that it is tried again', async () => { const x = await start(); x.t.onStart(); expect(x.t.notice(call('X'), 'phone')).toBe(false); });
  it('is not blocked for ever by something that was never said', async () => {
    const x = await start(); await x.say('Light kya hai?'); await x.upTo(() => x.voice.said.at(-1) === 'ANSWER', 'answer'); await tick(1500); x.t.notice(call('X'), 'phone'); expect(x.t.moment()).toBeNull(); await x.quiz(); await tick(16_000); expect(x.t.moment()).not.toBeNull();
  });
});
describe('from the picture to the words', () => {
  const run = async (g: () => Partial<Glance>, api: (a: LookAsk) => Promise<Look>, over: Partial<ApiLike> = {}) => {
    const x = await start(over); let n = 0, looks = 0;
    const eyes = new Eyes(x.t, { glance: async () => see(g()), look: async (_i, a) => { looks++; return api(a); } }, async () => ({ stream: null, lens: { shot: () => ({ jpeg: `p${++n}`, grey: [n * 20] }), close() {} } }));
    await eyes.on(); return { ...x, eyes, looks: () => looks };
  };
  const broken = async (): Promise<Look> => { throw new Error('busy'); }, count = (x: { voice: FakeVoice }, w: RegExp) => x.voice.said.filter((s) => w.test(s)).length;
  it('a plain hand is answered within two seconds, without asking the bigger model', async () => {
    let up = false; const x = await run(() => (up ? { hand: true, surely: true } : {}), broken); await tick(3000); up = true; await tick(3100); expect(count(x, /पूछना/)).toBe(1); expect(x.looks()).toBe(0); x.eyes.off(); x.t.close();
  });
  it('a hand that went up while the learner was being heard is not forgotten, but one they have spoken about is', async () => {
    let up = false; const x = await run(() => (up ? { hand: true, surely: true } : {}), broken); await tick(1500); up = true; await tick(1000); await x.say('Light kya hai?'); up = false; await x.quiz(); expect(count(x, /पूछना/)).toBeLessThanOrEqual(1); x.eyes.off(); x.t.close();
  });
  it('a phone is called out even when the bigger model fails', async () => { const x = await run(() => ({ doing: 'phone' }), broken); await tick(9000); expect(count(x, /फ़ोन/)).toBe(1); x.eyes.off(); x.t.close(); });
  it('stays quiet when a closer look finds that it was no phone', async () => { const x = await run(() => ({ doing: 'phone' }), async () => ({ ...look('nothing'), with: 'yes', seems: 'fine' })); await tick(9000); expect(count(x, /फ़ोन/)).toBe(0); x.eyes.off(); x.t.close(); });
  const words = (over: object = {}) => ({ cues: async (_i: string, keys: string[]) => Object.fromEntries(keys.map((k) => [k, line(`KEPT ${k}`)])), ...over }) as Partial<ApiLike>;
  it.each([['phone', { doing: 'phone', plain: true }, 'KEPT call'], ['empty chair', { doing: 'away', plain: true }, 'KEPT gone'], ['yawn', { seems: 'tired', plain: true }, 'KEPT sleepy'], ['thumb', { good: true, plain: true }, 'KEPT thumb']] as [string, Partial<Glance>, string][])('a plain %s gets words that were ready, without a closer look, and once', async (_n, g, say) => {
    let on = false; const x = await run(() => (on ? g : {}), broken, words()); await tick(3000); on = true; await tick(9000);
    expect(count(x, new RegExp(say))).toBe(1); expect(x.looks()).toBe(0); x.eyes.off(); x.t.close();
  });
  it('are written anew when the language changes, and the old ones are never said', async () => {
    let on = false; const asked: string[] = []; const x = await run(() => (on ? { doing: 'phone', plain: true } : {}), async () => look('ask', 'LOOKED'), words({ cues: async (_i: string, keys: string[]) => { const lang = x.t.state.lesson!.lang; asked.push(lang); return Object.fromEntries(keys.map((k) => [k, line(`KEPT ${k} ${lang}`)])); } }));
    await tick(3000); (x.t as any).set({ lesson: { ...x.t.state.lesson!, lang: 'ta' } }); on = true; await tick(9000); expect(asked).toContain('ta'); expect(count(x, /KEPT call hinglish/)).toBe(0); expect(count(x, /KEPT call ta|LOOKED/)).toBe(1); x.eyes.off(); x.t.close();
  });
  it('one picture alone is never enough for them', async () => {
    let on = false; const x = await run(() => { const g = on ? { doing: 'phone', plain: true } as const : {}; on = false; return g; }, broken, words()); await tick(3000); on = true; await tick(9000); expect(count(x, /KEPT/)).toBe(0); x.eyes.off(); x.t.close();
  });
  it('looks closer when it is not plain, when no words are ready, and when calling once has not helped', async () => {
    for (const [g, over] of [[{ doing: 'phone' }, words()], [{ doing: 'phone', plain: true }, {}]] as [Partial<Glance>, Partial<ApiLike>][]) { const x = await run(() => g, async () => look('ask', 'LOOKED'), over); await tick(9000); expect(count(x, /LOOKED/)).toBe(1); expect(count(x, /KEPT/)).toBe(0); x.eyes.off(); x.t.close(); }
    const x = await run(() => ({ doing: 'phone', plain: true }), async () => ({ ...look('ask', 'SECOND WAY'), with: 'drifting' }), words()); await tick(60_000); expect(count(x, /KEPT call/)).toBe(1); expect(count(x, /SECOND WAY/)).toBeGreaterThan(0); x.eyes.off(); x.t.close();
  });
  it('has its words in every language', async () => { const { ready } = await import('../shared/ready.ts'), { LANGUAGES } = await import('../shared/languages.ts'); for (const w of ['hand', 'phone'] as const) expect(new Set(LANGUAGES.map((l) => ready(w, l.id).caption)).size).toBe(LANGUAGES.length); });
});
it('waits, with who to call on screen, when a page says that someone is in danger', async () => {
  const x = await start(); x.t.notice({ ...look('say', 'CALL THEM'), help: ['mind', 'now'] }); expect(x.t.state.help).toEqual(['mind', 'now']);
  await x.upTo(() => x.voice.said.includes('CALL THEM') && x.t.state.paused, 'waiting'); const n = x.voice.said.length; await tick(30_000);
  expect(x.voice.said.length).toBe(n); expect(x.t.state.help).toEqual(['mind', 'now']);
  x.t.togglePause(); expect(x.t.state.help).toBe(null); await x.upTo(() => x.voice.said.length > n, 'going on');
});
