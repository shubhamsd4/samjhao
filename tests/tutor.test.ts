import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { pieces, Tutor, asksSomething, type ApiLike, type VoiceLike } from '../src/lib/tutor.ts';
import type { Lesson, Line, ReplyPart } from '../shared/types.ts';

const load = (n: string): Lesson => { const l = JSON.parse(fs.readFileSync(new URL(`../evals/fixtures/${n}.json`, import.meta.url), 'utf8')); l.steps = l.steps.slice(0, 2); return l; };

class FakeVoice implements VoiceLike {
  said: string[] = []; playing = false; progress = 0; ducked = false;
  private end: ((h: 'ended' | 'stopped') => void) | null = null;
  play(text: string, _s: number, on: () => void) {
    this.stop();
    return new Promise<'ended' | 'stopped'>((r) => { this.playing = true; this.said.push(text); on(); const done = (h: 'ended' | 'stopped') => { if (this.end !== done) return; clearTimeout(t); this.end = null; this.playing = false; r(h); }; this.end = done; const t = setTimeout(() => done('ended'), 2000); });
  }
  stop() { this.end?.('stopped'); } duck(on: boolean) { this.ducked = on; } speed() {} prepare() {} close() { this.stop(); }
}
const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const line = (t: string): Line => ({ say: t, caption: t, focus: [] });

function start(name = 'light', over: Partial<ApiLike> = {}) {
  vi.useFakeTimers();
  const voice = new FakeVoice(), lesson = load(name);
  const api: ApiLike = {
    cues: async (_id, keys) => Object.fromEntries(keys.map((k) => [k, line(k)])),
    reply: async (_i, heard, _a, each) => { await new Promise((r) => setTimeout(r, 400)); const l = line('ANSWER ' + heard); each({ part: 'line', line: l }); each({ part: 'end', reply: { do: 'answer', heard, lines: [l], slides: [], from: 'made' } }); },
    judge: async () => ({ verdict: 'yes', line: line('JUDGED') }), draw: async () => {}, ...over,
  };
  const t = new Tutor(voice, api);
  t.setMic('on');
  const run = t.run(0);
  return { t, voice, lesson, run, say: async (text: string) => { t.onStart(); await tick(300); t.onPartial(text); await tick(300); t.onFinal(text); await tick(0); } };
}
const ready = (x: ReturnType<typeof start>) => { x.t.progress({ type: 'read', lesson: { ...x.lesson, steps: [], intro: [] } }); x.t.progress({ type: 'intro', lines: [line('INTRO')] }); x.t.progress({ type: 'ready', lesson: { ...x.lesson, intro: [line('INTRO')] } }); };
const upTo = async (ok: () => boolean, what: string) => { for (let i = 0; i < 2000 && !ok(); i++) await tick(100); expect(ok(), `never reached: ${what}`).toBe(true); };
afterEach(() => { vi.useRealTimers(); });

describe('a whole lesson', () => {
  it('teaches, quizzes, listens to the explanation, and finishes', async () => {
    const x = start(); ready(x);
    for (let i = 0; i < 2; i++) {
      await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', `quiz ${i}`);
      await x.say(x.lesson.steps[i].quiz.options[x.lesson.steps[i].quiz.answer]);
      await upTo(() => x.t.state.view.kind === 'explain' && x.t.state.mode === 'wait', `explain ${i}`);
      await x.say('Light slow hoti hai isliye mud jaati hai normal ki taraf');
    }
    await upTo(() => x.t.state.view.kind === 'done', 'done');
    expect(x.t.state.outcomes).toEqual({ 0: 'first', 1: 'first' });
    expect(x.voice.said).toEqual(expect.arrayContaining(x.lesson.steps.flatMap((s) => s.slide.lines.map((l) => l.say))));
    x.t.close(); await tick(0); await x.run;
  });

  it('starts as soon as the first slide exists, while the rest is still being written', async () => {
    const x = start(), [a, b] = x.lesson.steps, blank = (s: typeof a) => ({ ...s, state: 'writing' as const });
    x.t.progress({ type: 'read', lesson: { ...x.lesson, steps: [], intro: [] } }); x.t.progress({ type: 'intro', lines: [line('INTRO')] });
    x.t.progress({ type: 'idea', index: 0, step: blank(a) }); x.t.progress({ type: 'idea', index: 1, step: blank(b) });
    await tick(100); expect(x.voice.said).toEqual(['INTRO']); await tick(3000); expect(x.t.state.view.kind).toBe('prep');
    x.t.progress({ type: 'step', index: 0, step: { ...a, state: 'slide' } });
    // The sentence that filled the wait is finished first.
    await tick(1100); expect(x.voice.said).toEqual(['INTRO', 'drawing', a.slide.lines[0].say]);
    await tick(a.slide.lines.length * 2000 + 4000);
    expect(x.voice.said.filter((s) => a.slide.lines.some((l) => l.say === s))).toEqual(a.slide.lines.map((l) => l.say));
    expect(x.t.state.view.kind).toBe('slide'); // the quiz isn't written yet, so it waits here
    x.t.progress({ type: 'step', index: 0, step: { ...a, state: 'full' } });
    await upTo(() => x.t.state.view.kind === 'quiz', 'quiz');
  });

  it('teaches the first sentence while the others are still being written', async () => {
    const x = start(), [a] = x.lesson.steps, some = (n: number) => ({ ...a, state: 'slide' as const, more: true, slide: { ...a.slide, lines: a.slide.lines.slice(0, n) } });
    x.t.progress({ type: 'read', lesson: { ...x.lesson, steps: [], intro: [] } }); x.t.progress({ type: 'intro', lines: [] });
    x.t.progress({ type: 'idea', index: 0, step: { ...a, state: 'writing' } }); x.t.progress({ type: 'step', index: 0, step: some(1) });
    await tick(5000); expect(x.voice.said).toEqual([a.slide.lines[0].say]);
    x.t.progress({ type: 'step', index: 0, step: { ...a, state: 'full' } }); await tick(100);
    expect(x.voice.said).toEqual(a.slide.lines.slice(0, 2).map((l) => l.say));
    await upTo(() => x.t.state.view.kind === 'quiz', 'quiz');
    expect(x.voice.said.slice(0, a.slide.lines.length)).toEqual(a.slide.lines.map((l) => l.say));
  });

  it('teaches the idea another way after a wrong answer', async () => {
    const x = start(); ready(x);
    await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz');
    x.t.pick((x.lesson.steps[0].quiz.answer + 1) % 3);
    await upTo(() => x.voice.said.includes(x.lesson.steps[0].again.lines[0].say), 'another way');
    await upTo(() => x.t.state.view.kind === 'explain' && x.t.state.mode === 'wait', 'explain');
    await x.say('Light slow hoti hai aur mud jaati hai');
    await upTo(() => !!x.t.state.outcomes[0], 'marked');
    expect(x.t.state.outcomes[0]).toBe('second');
  });

  it('gives a second look, then moves on, when the explanation is wrong', async () => {
    const x = start('light', { judge: async () => ({ verdict: 'no', line: line('FIX') }) }); ready(x);
    await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz');
    x.t.pick(x.lesson.steps[0].quiz.answer);
    for (let n = 0; n < 2; n++) { await upTo(() => x.t.state.view.kind === 'explain' && x.t.state.mode === 'wait', 'explain ' + n); await x.say('Mujhe lagta hai kuch nahi hota'); }
    await upTo(() => x.t.state.outcomes[0] === 'missed', 'missed');
    expect(x.voice.said).toContain(x.lesson.steps[0].again.lines[0].say);
  });
});

describe('interrupting', () => {
  const speaking = async () => { const x = start(); ready(x); const s = x.lesson.steps[0].slide.lines; await upTo(() => x.voice.said.at(-1) === s[1].say, 'line 2'); return { ...x, line2: s[1].say }; };

  it('goes quiet at once, answers, then says the same line again', async () => {
    const x = await speaking();
    x.t.onStart(); expect(x.voice.ducked).toBe(true);
    x.t.onPartial('Diamond mein'); await tick(0); expect(x.voice.playing).toBe(false); expect(x.t.state.mode).toBe('listen');
    expect(x.t.state.view.kind).toBe('slide');
    x.t.onFinal('Diamond mein kya hota hai?');
    await upTo(() => x.voice.said.includes('ANSWER Diamond mein kya hota hai?'), 'answer');
    await upTo(() => x.voice.said.at(-1) === x.line2, 'same line');
    expect(x.voice.said.at(-2)).toBe('back');
  });
  it('a noise only lowers the voice for a moment', async () => {
    const x = await speaking(), n = x.voice.said.length;
    x.t.onStart(); await tick(1700);
    expect(x.voice.ducked).toBe(false); expect(x.voice.said.length).toBeLessThanOrEqual(n + 1); expect(x.t.state.mode).toBe('speak');
  });
  it('ignores its own voice coming back through the microphone', async () => {
    const x = await speaking();
    x.t.onStart(); x.t.onPartial(x.lesson.steps[0].slide.lines[1].caption); await tick(0);
    expect(x.voice.playing).toBe(true); expect(x.t.state.mode).toBe('speak');
  });
  it.each(['Chalo', 'Aage badho', 'Aage chalte hain, chalo.'])('"ruko" pauses, and "%s" carries on from the same line', async (word) => {
    const x = await speaking(); await x.say('Ruko');
    expect(x.t.state.paused).toBe(true); const n = x.voice.said.length;
    await tick(20000); expect(x.voice.said.slice(n)).toEqual(['pause']); // she asks once, then leaves them in peace
    await x.say(word); await tick(100);
    expect(x.t.state.paused).toBe(false); expect(x.voice.said.at(-1)).toBe(x.line2);
  });
  it('joins a sentence that was cut in two by a pause', async () => {
    const x = await speaking(); await x.say('Mujhe yeh samajh nahi aaya ki light'); await tick(100); x.t.onPartial('paani mein'); await x.say('paani mein slow kyun hoti hai?');
    await upTo(() => x.voice.said.some((v) => v.startsWith('ANSWER')), 'one answer');
    await upTo(() => x.voice.said.at(-1) === x.line2, 'back to the line');
    expect(x.voice.said.filter((v) => v.startsWith('ANSWER'))).toEqual(['ANSWER Mujhe yeh samajh nahi aaya ki light paani mein slow kyun hoti hai?']);
  });
  it('a new question after the answer has begun stands on its own', async () => {
    const x = await speaking(); await x.say('Pehla sawaal kya hai?'); await upTo(() => x.voice.said.at(-1) === 'ANSWER Pehla sawaal kya hai?', 'first'); await tick(500);
    await x.say('Doosra sawaal kya hai?'); await upTo(() => x.voice.said.includes('ANSWER Doosra sawaal kya hai?'), 'second');
  });
  it('keeps talking through "haan" and "samajh gaya"', async () => {
    const x = await speaking(), n = x.voice.said.length;
    await x.say('Haan'); expect(x.voice.playing).toBe(true); expect(x.voice.said.length).toBe(n); expect(x.voice.ducked).toBe(false);
    await x.say('Achha samajh gaya'); expect(x.voice.playing).toBe(true); await tick(2100);
    expect(x.voice.said.filter((v) => v === x.line2).length).toBe(1);
  });
  it('waits for the rest of an unfinished sentence, even after a long pause', async () => {
    const x = await speaking(); await x.say('Mujhe yeh samajh nahi aaya ki'); await tick(1300); await x.say('book ruki kyun rehti hai');
    await upTo(() => x.voice.said.includes('back'), 'done'); expect(x.voice.said.filter((v) => v.startsWith('ANSWER'))).toEqual(['ANSWER Mujhe yeh samajh nahi aaya ki book ruki kyun rehti hai']);
  });
  it('a single word is answered, but only once it is complete', async () => {
    const x = await speaking(); x.t.onStart(); x.t.onPartial('Kyun'); await tick(0); expect(x.voice.playing).toBe(true); expect(x.voice.ducked).toBe(true);
    x.t.onFinal('Kyun?'); await upTo(() => x.voice.said.includes('ANSWER Kyun?'), 'answer');
  });
  it('"haan lekin..." still interrupts', async () => {
    const x = await speaking(); x.t.onStart(); x.t.onPartial('Haan'); await tick(0); expect(x.voice.playing).toBe(true);
    x.t.onPartial('Haan lekin diamond mein'); await tick(0); expect(x.voice.playing).toBe(false); x.t.onFinal('Haan lekin diamond mein kya hoga?');
    await upTo(() => x.voice.said.includes('ANSWER Haan lekin diamond mein kya hoga?'), 'answer');
  });
  it('answers someone who uses the words of the line themselves', async () => {
    const x = await speaking(), w = x.lesson.steps[0].slide.lines[1].caption.split(' '), own = `Matlab ${w.slice(-3).reverse().join(' ')} aur ${w[0]} hai`;
    await x.say(own); await upTo(() => x.voice.said.includes(`ANSWER ${own}`), 'answer');
  });
  it('uses the words it heard when the final text is empty', async () => {
    const x = await speaking(); x.t.onStart(); x.t.onPartial('Diamond kya hai'); await tick(300); x.t.onFinal('');
    await upTo(() => x.voice.said.includes('ANSWER Diamond kya hai'), 'answer');
  });
  it('does not answer twice when the final text comes late', async () => {
    const x = await speaking(); x.t.onStart(); x.t.onPartial('Diamond kya hai'); await tick(5100); x.t.onFinal('Diamond kya hai?');
    await upTo(() => x.voice.said.includes('back') && x.voice.said.at(-1) === x.line2, 'back to the line'); expect(x.voice.said.filter((v) => v.startsWith('ANSWER')).length).toBe(1);
  });
  it('says that it heard something while the lesson is still being made', async () => {
    const x = start(); await tick(100); x.t.progress({ type: 'read', lesson: { ...x.lesson, steps: [], intro: [] } }); await tick(100);
    await x.say('Mujhe yeh cricket ke example se samjhao'); await upTo(() => x.voice.said.includes('noted'), 'noted');
  });
  it('asks for more when an explanation is only "haan"', async () => {
    const x = start(); ready(x); await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz'); x.t.pick(x.lesson.steps[0].quiz.answer);
    await upTo(() => x.t.state.view.kind === 'explain' && x.t.state.mode === 'wait', 'explain'); await x.say('Haan'); await upTo(() => x.voice.said.at(-1) === 'more', 'asks for more');
  });
  it('marks the whole explanation when the learner pauses in the middle', async () => {
    const heard: string[] = [], x = start('light', { judge: async (_i, _s, h) => { heard.push(h); await new Promise((r) => setTimeout(r, 800)); return { verdict: /mudti/.test(h) ? 'yes' : 'no', line: line('JUDGED') }; } });
    ready(x); await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz'); x.t.pick(x.lesson.steps[0].quiz.answer);
    await upTo(() => x.t.state.view.kind === 'explain' && x.t.state.mode === 'wait', 'explain');
    await x.say('Light glass mein slow hoti hai'); await tick(200); await x.say('isliye woh mudti hai');
    await upTo(() => x.t.state.outcomes[0] !== undefined, 'marked');
    expect(heard.at(-1)).toBe('Light glass mein slow hoti hai isliye woh mudti hai'); expect(x.t.state.outcomes[0]).toBe('first');
  });
  it('a question right after an answer is answered too, and "haan" returns at once', async () => {
    const x = await speaking(); await x.say('Diamond mein kya hota hai?');
    await upTo(() => x.t.state.mode === 'wait', 'room to talk'); await x.say('Aur paani mein kya hota hai?');
    await upTo(() => x.voice.said.includes('ANSWER Aur paani mein kya hota hai?') && x.t.state.mode === 'wait', 'second answer');
    await x.say('Haan samajh gaya'); await tick(100); expect(x.voice.said.at(-1)).toBe(x.line2);
  });
  it.each(['Theek hai Ma\u2019am, aage badhiye.', 'Aage badhaye', 'आगे बढ़िए', 'Chalo aage chalte hain'])('"%s" after an answer goes back to the same line, not on to the quiz', async (word) => {
    const x = await speaking(); await x.say('Ismein kya kya hai?'); await upTo(() => x.voice.said.some((v) => v.startsWith('ANSWER')), 'the answer');
    await x.say(word); await tick(100); expect(x.t.state.view.kind).toBe('slide'); expect(x.voice.said.at(-1)).toBe(x.line2); expect(x.voice.said.filter((v) => v.startsWith('ANSWER'))).toHaveLength(1);
  });
  it('the same words a moment after the lesson went on still mean that, and said again they move on', async () => {
    const x = await speaking(); await x.say('Ismein kya kya hai?'); await upTo(() => x.voice.said.at(-1) === x.line2, 'back on the slide');
    await x.say('Aage badhiye'); await tick(100); expect([x.t.state.view.kind, x.voice.said.at(-1)]).toEqual(['slide', x.line2]);
    await x.say('Aage badhiye'); await tick(100); expect(x.t.state.view.kind).toBe('quiz');
  });
  it('it also drops a question whose answer has only just begun', async () => { const x = await speaking(); await x.say('Ismein kya kya hai?'); await x.say('Aage badho'); await tick(100); expect([x.t.state.view.kind, x.voice.said.at(-1)]).toEqual(['slide', x.line2]); });
  it.each(['Next', 'Agla wala', 'Skip karo', 'Next slide pe aage badho'])('"%s" after an answer still moves on', async (word) => {
    const x = await speaking(); await x.say('Ismein kya kya hai?'); await upTo(() => x.voice.said.some((v) => v.startsWith('ANSWER')), 'the answer'); await x.say(word); await tick(100); expect(x.t.state.view.kind).toBe('quiz');
  });
  it('without a question before it, "aage badhiye" moves on as always', async () => { const x = await speaking(); await x.say('Aage badhiye'); await tick(100); expect(x.t.state.view.kind).toBe('quiz'); });
  it('skips ahead, and shows the real page', async () => {
    const x = await speaking(); await x.say('Asli page dikhao'); expect(x.t.state.view.kind).toBe('page');
    await x.say('Wapas chalo'); await tick(2100); expect(x.t.state.view.kind).toBe('slide');
    await x.say('Aage badho'); await tick(100); expect(x.t.state.view.kind).toBe('quiz');
  });
  it('recovers when the final words never arrive', async () => {
    const x = await speaking(); x.t.onStart(); x.t.onPartial('Diamond kya hai'); await tick(5100);
    await upTo(() => x.voice.said.includes('ANSWER Diamond kya hai'), 'answer from the partial');
  });
  it('says so when the server fails, then carries on', async () => {
    const x = start('light', { reply: async () => { throw new Error('down'); } }); ready(x); await tick(3000);
    await x.say('Diamond kya hai?'); await upTo(() => !!x.t.state.notice, 'a message on the screen');
    await upTo(() => x.t.state.view.kind === 'quiz', 'carries on');
  });
  it('waits for the drawing it was asked for before explaining it, but not for ever', async () => {
    const base = load('light').steps[0].again, made = { ...base, id: 'x2', visual: { type: 'diagram', brief: 'b', labels: ['a'] } } as any;
    for (const comes of [true, false]) {
      const x = start('light', { draw: async (_l: string, id: string, each: (svg: string | null) => void) => { if (id !== 'x2') return; await new Promise((r) => setTimeout(r, comes ? 7000 : 60_000)); each('<svg/>'); },
        reply: async (_i, _h, _a, each: (p: ReplyPart) => void) => { each({ part: 'making' }); each({ part: 'slide', slide: made }); each({ part: 'end', reply: { do: 'answer', heard: '', lines: [], slides: [made], from: 'made' } }); } });
      ready(x); await tick(3000); await x.say('Iska diagram banao na');
      await upTo(() => x.voice.said.includes('drawing'), 'asks them to wait'); await tick(1500); expect(x.voice.said).not.toContain(made.lines[0].say);
      await upTo(() => x.voice.said.includes(made.lines[1].say), 'explains'); expect(x.t.state.pictures.x2).toBe(comes ? '<svg/>' : undefined);
    }
  });
  it('plays slides made on request one by one, then returns', async () => {
    const made = load('light').steps[0].again;
    const x = start('light', { reply: async (_i, _h, _a, each: (p: ReplyPart) => void) => { each({ part: 'making' }); await new Promise((r) => setTimeout(r, 3000)); each({ part: 'slide', slide: { ...made, id: 'x1' } }); each({ part: 'end', reply: { do: 'answer', heard: '', lines: [], slides: [made], from: 'made' } }); } });
    ready(x); await tick(3000); await x.say('Iska diagram banao na');
    await upTo(() => x.t.state.own && x.t.state.view.kind === 'slide', 'extra slide'); await upTo(() => x.voice.said.includes(made.lines.at(-1)!.say), 'all its lines');
    await upTo(() => !x.t.state.own && x.t.state.view.kind === 'slide', 'back');
  });
});

describe('quiz', () => {
  it('accepts an answer spoken or tapped while the question is still being read', async () => {
    for (const how of ['say', 'tap']) {
      const x = start(); ready(x); await upTo(() => x.t.state.view.kind === 'quiz', 'quiz'); expect(x.voice.playing).toBe(true);
      const right = x.lesson.steps[0].quiz.answer;
      if (how === 'say') await x.say('Option ' + 'ABC'[right]); else x.t.pick(right);
      await tick(100); expect(x.t.state.view).toMatchObject({ kind: 'quiz', pick: right }); await upTo(() => x.voice.said.at(-1) === `opt${right}`, 'a reaction to that option'); x.t.close();
    }
  });
  it('answers a question during the quiz without ending it', async () => {
    const x = start(); ready(x); await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz');
    await x.say('Ek hint do na please'); await upTo(() => x.voice.said.at(-1)!.startsWith('ANSWER'), 'hint'); await tick(8000);
    expect(x.t.state.view).toEqual({ kind: 'quiz', step: 0 }); expect(x.t.state.mode).toBe('wait');
    await x.say('B'); await tick(100); expect(x.t.state.view).toMatchObject({ pick: 1 });
  });
  it('takes a quiz choice the server had to work out', async () => {
    const x = start('light', { reply: async (_i, _h, _a, each) => { each({ part: 'end', reply: { do: 'pick', option: 2 } }); } }); ready(x);
    await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz'); await x.say('woh jo aakhri mein likha tha'); await tick(100);
    expect(x.t.state.view).toMatchObject({ kind: 'quiz', pick: 2 });
  });
  it('starts with the lesson itself, not with how to stop the teacher', async () => {
    const x = start('light'); await tick(500); expect(x.voice.said).toEqual([]);
    ready(x); await tick(100); expect(x.voice.said).toEqual(['INTRO']);
  });
  it('says nothing while the clip plays, and speaks again only once it is paused or over', async () => {
    const x = start('video'); let on = true; ready(x);
    await upTo(() => x.t.state.view.kind === 'clip', 'clip'); x.t.attachClip((p) => { on = !p; });
    const n = x.voice.said.length; await tick(20_000); expect(x.voice.said.length).toBe(n); expect(x.voice.playing).toBe(false); expect(x.t.state.caption).toBe('');
    x.t.onStart(); await tick(300); x.t.onPartial('Yeh kya hai bataiye'); await tick(300); x.t.onFinal('Yeh kya hai bataiye');
    for (let i = 0; i < 200; i++) { await tick(100); expect(on && x.voice.playing).toBe(false); }
    expect(on).toBe(true); x.t.togglePause(); await tick(1200); expect(x.voice.playing).toBe(true); expect(on).toBe(false); x.t.togglePause(); await tick(50); expect(x.voice.playing).toBe(false); expect(on).toBe(true);
  });
  it('plays the clip first in a video lesson, and pauses it when interrupted', async () => {
    const x = start('video'), calls: boolean[] = []; ready(x);
    await upTo(() => x.t.state.view.kind === 'clip', 'clip'); x.t.attachClip((p) => calls.push(p));
    await x.say('Yeh graph kaisa hai bataiye?'); expect(calls[0]).toBe(true); await upTo(() => calls.at(-1) === false, 'clip goes on');
    expect(x.t.state.view.kind).toBe('clip'); x.t.clipEnded(); await tick(100); expect(x.voice.said.at(-1)).toBe(x.lesson.steps[0].slide.lines[0].say);
  });
  it('tells questions from explanations', () => { expect(asksSomething('Iska matlab kya hai?')).toBe(true); expect(asksSomething('Light slow hoti hai isliye mudti hai')).toBe(false); });
});

describe('asking to be taught another way', () => {
  const steering = (then?: 'next', wishes = ['Explain through music.'], shuffle = false) => {
    const asked: number[] = [];
    const x = start('light', {
      reply: async (_i, heard, _a, each) => {
        await new Promise((r) => setTimeout(r, 300));
        const steps = structuredClone(x.t.state.lesson!.steps), l = line('SURE');
        if (shuffle) steps.splice(1, 1, { ...steps[1], id: 'other', idea: 'Other', state: 'planned' }, steps[1]);
        each({ part: 'steer', wishes, steps, lang: 'hinglish' }); each({ part: 'line', line: l });
        each({ part: 'end', reply: { do: 'answer', heard, lines: [l], slides: [], from: 'made', ...(then ? { then } : {}) } });
      },
      next: async (_i, after, _w, each) => { asked.push(after); await new Promise((r) => setTimeout(r, 500)); const s = x.t.state.lesson!.steps[after + 1]; each({ type: 'step', index: after + 1, step: { ...s, state: 'full', wished: wishes.join('\n'), slide: { ...s.slide, id: 'new', lines: [line('NEW')] } as typeof s.slide } }); },
    });
    return { x, asked };
  };
  it('writes the next idea again for the new wish, and never teaches the old version', async () => {
    const { x, asked } = steering(); ready(x);
    const old = x.lesson.steps[1].slide.lines[0].say;
    await upTo(() => x.voice.said.at(-1) === x.lesson.steps[0].slide.lines[1].say, 'line 2');
    await x.say('Gaane se samjhate raho mujhe'); await upTo(() => x.voice.said.includes('SURE'), 'sure');
    expect(asked).toEqual([]); expect(x.t.state.lesson!.wishes).toEqual(['Explain through music.']);
    await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz'); x.t.pick(x.lesson.steps[0].quiz.answer);
    await upTo(() => x.t.state.view.kind === 'explain' && x.t.state.mode === 'wait', 'explain'); await x.say('Light slow hoti hai isliye mud jaati hai');
    await upTo(() => x.voice.said.includes('NEW'), 'the new version'); expect(x.voice.said).not.toContain(old); expect(asked).toEqual([0]);
  });
  it('moves on to the idea they asked for', async () => {
    const { x, asked } = steering('next', [], true); ready(x);
    await upTo(() => x.voice.said.at(-1) === x.lesson.steps[0].slide.lines[1].say, 'line 2');
    await x.say('Yeh rehne do woh doosra wala padhao'); await upTo(() => x.t.state.view.kind === 'quiz', 'quiz');
    await x.say('Aage badho'); await upTo(() => x.voice.said.includes('NEW'), 'the other idea'); expect(asked).toEqual([0]);
  });
});

it('does not get stuck when the answer arrives while it is still saying "one second"', async () => {
  const x = start('light', { reply: async (_i, heard, _a, each) => { await new Promise((r) => setTimeout(r, 2200)); const l = line('LATE ANSWER'); each({ part: 'line', line: l }); each({ part: 'end', reply: { do: 'answer', heard, lines: [l], slides: [], from: 'made' } }); } });
  ready(x); await upTo(() => x.voice.said.at(-1) === x.lesson.steps[0].slide.lines[1].say, 'line 2');
  let plays = 0; const play = x.voice.play.bind(x.voice);
  x.voice.play = (...a) => { if (++plays > 200) throw new Error('two lines keep cutting each other off'); return play(...a); };
  await x.say('Diamond mein kya hota hai?'); await tick(8000);
  expect(plays).toBeLessThan(10); expect(x.voice.said.filter((v) => v === 'moment').length).toBe(1); expect(x.voice.said.filter((v) => v === 'LATE ANSWER').length).toBe(1);
});

describe('an idea with nothing to work out', () => {
  it('is told without a question, and the next one is asked for meanwhile', async () => {
    const asked: number[] = [], x = start('light', { next: async (_i, after) => { asked.push(after); } });
    const none = { ask: '', say: '', options: [], answer: 0, right: x.lesson.steps[0].quiz.right, wrong: x.lesson.steps[0].quiz.wrong };
    const l = { ...x.lesson, intro: [], steps: [{ ...x.lesson.steps[0], check: false, quiz: none }, x.lesson.steps[1], { ...x.lesson.steps[2], state: 'planned' as const }] };
    const seen: string[] = []; x.t.subscribe(() => { const v = x.t.state.view; if ('step' in v) seen.push(`${v.kind} ${v.step}`); });
    x.t.progress({ type: 'read', lesson: { ...l, steps: [] } }); x.t.progress({ type: 'ready', lesson: l });
    await upTo(() => x.t.state.view.kind === 'quiz', 'the quiz of the second idea');
    expect(seen).not.toContain('quiz 0'); expect(seen).not.toContain('explain 0'); expect(x.t.state.outcomes).toEqual({ 0: 'first' }); expect(asked).not.toContain(1);
  });
});

describe('choosing an idea from the side bar', () => {
  const first = (x: ReturnType<typeof start>, i: number) => x.lesson.steps[i].slide.lines[0].say;
  it('goes there at once, even while speaking', async () => {
    const x = start(); ready(x); await upTo(() => x.voice.said.at(-1) === first(x, 0), 'idea 1');
    x.t.goTo(1); await tick(50); expect(x.voice.said.at(-1)).toBe(first(x, 1)); expect(x.voice.said.filter((v) => v === 'sure').length).toBe(0);
    expect(x.t.state.outcomes).toEqual({});
  });
  it('drops an answer that was on its way', async () => {
    const x = start(); ready(x); await upTo(() => x.voice.said.at(-1) === first(x, 0), 'idea 1');
    await x.say('Glass mein kya hota hai?'); await tick(100); x.t.goTo(1); await tick(3000);
    expect(x.voice.said.some((v) => v.startsWith('ANSWER'))).toBe(false); expect(x.t.state.view).toMatchObject({ kind: 'slide', step: 1 });
  });
  it('works while it waits for a quiz answer, while paused, and from the end', async () => {
    const x = start(); ready(x); await upTo(() => x.t.state.view.kind === 'quiz' && x.t.state.mode === 'wait', 'quiz');
    x.t.goTo(1); await tick(50); expect(x.voice.said.at(-1)).toBe(first(x, 1));
    x.t.togglePause(); await tick(2000); x.t.goTo(0); await tick(50); expect(x.t.state.paused).toBe(false); expect(x.voice.said.at(-1)).toBe(first(x, 0));
    x.t.close(); await x.run;
    const y = start(); ready(y);
    for (let i = 0; i < 2; i++) { await upTo(() => y.t.state.view.kind === 'quiz' && y.t.state.mode === 'wait' && (y.t.state.view as { step: number }).step === i, `quiz ${i}`); await y.say(y.lesson.steps[i].quiz.options[y.lesson.steps[i].quiz.answer]); await upTo(() => y.t.state.view.kind === 'explain' && y.t.state.mode === 'wait', 'explain'); await y.say('Light slow hoti hai isliye mudti hai'); }
    await upTo(() => y.t.state.view.kind === 'done', 'done'); await tick(5000);
    y.t.goTo(0); await tick(50); expect(y.voice.said.at(-1)).toBe(first(y, 0));
    // Idea 2 is already behind the learner, so the lesson ends after idea 1.
    await upTo(() => y.t.state.view.kind === 'quiz' && y.t.state.mode === 'wait', 'quiz again'); await y.say(y.lesson.steps[0].quiz.options[y.lesson.steps[0].quiz.answer]); await upTo(() => y.t.state.view.kind === 'explain' && y.t.state.mode === 'wait', 'explain again'); const n = y.voice.said.length; await y.say('Light slow hoti hai isliye mudti hai');
    await upTo(() => y.t.state.view.kind === 'done', 'done again'); expect(y.voice.said.slice(n)).not.toContain(first(y, 1));
  });
  it('writes exactly the idea that was chosen, shows that it is coming, and keeps marks with their ideas when one is added', async () => {
    const asked: unknown[] = [];
    const x = start('light', { next: async (_i, after, _l, each, chosen) => { asked.push([after, chosen]); await new Promise((r) => setTimeout(r, 4000)); const b = x.lesson.steps[1]; if (asked.length === 1) { each({ type: 'plan', steps: [{ ...x.lesson.steps[0] }, { ...b, id: 'new', state: 'planned' }, { ...b, state: 'planned' }] }); each({ type: 'step', index: 1, step: { ...b, id: 'new', state: 'full' } }); } else each({ type: 'step', index: 2, step: { ...b, state: 'full' } }); } });
    const l = { ...x.lesson, steps: [x.lesson.steps[0], { ...x.lesson.steps[1], state: 'planned' as const }], intro: [] };
    x.t.progress({ type: 'read', lesson: { ...l, steps: [] } }); x.t.progress({ type: 'ready', lesson: l }); x.t.remember({ [l.steps[1].id]: 'missed' });
    await tick(500); x.t.goTo(1); await tick(50); expect(x.t.state.view).toMatchObject({ kind: 'soon', step: 1 }); expect(x.voice.said.at(-1)).toBe('soon'); await tick(3000); expect(x.t.state.mode).toBe('think'); await tick(6000);
    // The first write put another idea in front, so the chosen one is asked for again.
    expect(asked).toEqual([[0, true], [1, true]]); expect(x.t.state.view).toMatchObject({ kind: 'slide', step: 2 }); expect(x.t.state.outcomes).toEqual({ 2: 'missed' });
  });
  it('opens the side bar when asked, and waits', async () => {
    const x = start(); let opened = 0; x.t.onMenu = () => { opened++; x.t.togglePause(true); };
    ready(x); await upTo(() => x.voice.said.at(-1) === first(x, 0), 'idea 1');
    await x.say('Side bar kholo'); await tick(100); const n = x.voice.said.length; await tick(5000);
    expect(opened).toBe(1); expect(x.voice.said.length).toBe(n);
    x.t.togglePause(); await tick(50); expect(x.voice.said.at(-1)).toBe(first(x, 0));
  });
});

describe('a long line', () => {
  const long = 'Tumne sahi bataya ki product manager kya aur kyun banata hai. Kyun? Kyunki bina kaaran ke kaam adhoora rehta hai. Tumne user value, company goals aur tech feasibility ka balance bhi bataya. Kyun? Kyunki sirf ek pahlu se poora projekt nahi chalta. Ab aur dhyan do.';
  it('is said in parts that fit the screen, with nothing lost', () => {
    const all = pieces({ say: long, caption: long, focus: ['1'] });
    expect(all.length).toBeGreaterThan(2); expect(all.every((x) => x.caption.length <= 110)).toBe(true);
    expect(all.map((x) => x.caption).join(' ')).toBe(long); expect(all.every((x) => x.focus[0] === '1')).toBe(true);
  });
  it('stays whole when it is short, or when the two scripts split differently', () => {
    expect(pieces({ say: 'a. b.', caption: 'a. b.', focus: [] })).toHaveLength(1);
    expect(pieces({ say: 'Ek hi vaakya', caption: long, focus: [] })).toHaveLength(1);
    const n = `The value is 1.5 here and it stays there for a long while. ${'Then it goes on and on. '.repeat(4)}`.trim();
    expect(pieces({ say: n, caption: n, focus: [] }).map((x) => x.caption).join(' ')).toBe(n);
  });
});
