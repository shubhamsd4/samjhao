import { afterEach, describe, expect, it, vi } from 'vitest';
import { FakeVoice, line, tick } from './fake.ts';
import { PATIENCE, Study, type Kept, type StudyApi } from '../src/lib/study.ts';
import { isEcho, isNo, simple, soundsLike } from '../src/lib/simple.ts';
import { SAY, written, type AskPart, type Item, type Say } from '../shared/study.ts';
import type { Cite, Lesson, Line } from '../shared/types.ts';

const cite: Cite = { sourceId: 's1', name: 'a.pdf', page: 2, blocks: ['s1p2b1'], quote: 'Friction stops the box' };
const item = (n: number, quiz = true): Item => ({ id: `i${n}`, ask: line(`question ${n}`), options: quiz ? ['one', 'two', 'three'] : [], answer: 1, back: line(`because ${n}`), cite });
const lesson = (kind: 'pdf' | 'video' = 'pdf'): Lesson => ({ id: 'L', title: 'T', lang: 'hinglish', teacher: 'meera', kind, self: true, steps: [], keyterms: [], intro: [], sources: [{ id: 's1', kind, name: 'a', pages: [], moments: kind === 'video' ? [{ id: 's1m1', start: 0, end: 30, text: 'a derivative measures how fast something changes' }] : [] }] }) as unknown as Lesson;
const said = Object.fromEntries(SAY.map((k) => [k, line(`<${k}>`)])) as Record<Say, Line>;
interface Over extends Partial<StudyApi> { text?: boolean; video?: boolean; kept?: Kept; pages?: number; camera?: boolean; hold?: boolean }
function make(over: Over = {}) {
  vi.useFakeTimers();
  const voice = new FakeVoice(), asked: { heard: string; spot: any; typed: boolean }[] = [], went: [string, boolean][] = [], did: string[] = [], had: string[][] = [], mem = { it: over.kept ?? null as Kept | null };
  const api: StudyApi = {
    sayings: async () => said, practised: (_i, x, r) => { went.push([x.id, r]); }, did: (_i, x) => { did.push(x); }, draw: async (_i, _s, each) => { each('<svg/>'); }, translate: async (_i, l) => line(`T:${l}`), asksLevel: async () => false, saysLevel: async () => true, frame: async () => 'Three cards: Prompt, Context, Harness.',
    ask: async (_i, heard, spot, _h, typed, each) => { asked.push({ heard, spot, typed }); await new Promise((r) => setTimeout(r, 300)); each({ part: 'cite', cite }); each({ part: 'line', line: line(`ANSWER ${heard}`) }); each({ part: 'line', line: line('second') }); each({ part: 'end' }); },
    practice: async (_i, a) => { had.push(a.had); await new Promise((r) => setTimeout(r, 500)); return Array.from({ length: a.n }, (_, i) => item(i, a.kind === 'quiz')); }, mark: async (_i, _x, h) => { await new Promise((r) => setTimeout(r, 200)); return { right: h === 'good', line: line(h === 'good' ? '<right>' : '<wrong>') }; }, ...over,
  };
  const player = { play: vi.fn(() => { playing = true; }), pause: vi.fn(() => { playing = false; }), seek: vi.fn(), time: () => 0 }; let playing = false;
  const s = new Study(voice, api, !!over.video, over.text, { get: () => mem.it, set: (_i, k) => { mem.it = k; } }, () => Date.now() / 1000, () => !!over.camera);
  s.player = player; s.setMic('on');
  if (!over.video) s.setPages(Array.from({ length: over.pages ?? 5 }, (_, i) => ({ source: 's1', page: i + 1 })));
  if (!over.hold) s.open(lesson(over.video ? 'video' : 'pdf'));
  const say = async (t: string) => { s.onStart(); s.onPartial(t); await tick(100); s.onFinal(t); await tick(0); };
  const watch = async (sec: number, on = true) => { s.watches(sec, 600, on); playing = on; await tick(0); };
  return { s, voice, asked, went, did, had, player, say, watch, mem, isPlaying: () => playing };
}
const pick = (n = 1) => ({ page: 2, text: `line ${n}`, from: n, to: n, boxes: [] });
afterEach(() => { vi.useRealTimers(); });

describe('reading by oneself', () => {
  it('greets once, and then stays quiet', async () => { const { s, voice } = make(); await tick(5000); expect(voice.said).toEqual(['<read>']); expect(s.state.mode).toBe('quiet'); });
  it('answers a question, and one asked over it stops the first', async () => {
    const { s, voice, say, asked } = make(); await tick(3000);
    await say('what is friction'); await tick(500); expect(s.state.answer?.cite).toEqual(cite); expect(voice.said.at(-1)).toBe('ANSWER what is friction');
    await say('no wait, what is force'); expect(voice.playing).toBe(false); await tick(6000);
    expect(asked.map((a) => a.heard)).toEqual(['what is friction', 'no wait, what is force']); expect(voice.said.slice(-2)).toEqual(['ANSWER no wait, what is force', 'second']); expect(voice.clashes).toBe(0); expect(s.state.answer?.over).toBe(true);
  });
  it('keeps a question asked before the PDF was read, and answers it then', async () => {
    const { s, say, asked } = make({ hold: true }); await say('what is this'); await tick(3000); expect(asked).toHaveLength(0); expect(s.state.mode).toBe('think');
    s.open(lesson()); await tick(1000); expect(asked).toHaveLength(1); expect(s.state.answer?.lines[0].caption).toBe('ANSWER what is this');
  });
  it('asks about a line that was chosen before the PDF was read', async () => { const { s, voice, say, asked } = make({ hold: true }); s.choose(pick()); s.open(lesson()); await tick(3000); expect(voice.said).toEqual(['<line>']); await say('haan'); await tick(500); expect(asked[0].spot.line).toBe('line 1'); });
  it('doesn’t offer the camera to somebody who just turned it off', async () => { const { s, voice } = make({ camera: true }); await tick(3000); s.setCamera(true); await tick(3000); s.setCamera(false); await tick(90_000); expect(voice.said).not.toContain('<camera>'); });
  it('offers to explain the chosen line, and yes does it', async () => {
    const { s, voice, say, asked } = make(); await tick(3000); s.choose(pick()); await tick(2500); expect(voice.said.at(-1)).toBe('<line>');
    await say('haan'); await tick(500); expect(asked[0].spot).toMatchObject({ page: 2, line: 'line 1' }); expect(s.state.line).not.toBeNull(); expect(s.state.heard).toBe('haan');
  });
  it('a no leaves the line and says nothing', async () => { const { s, say, asked } = make(); await tick(3000); s.choose(pick()); await tick(2500); await say('nahi'); await tick(1000); expect(asked).toHaveLength(0); expect(s.state.offer).toBeNull(); expect(s.state.mode).toBe('quiet'); });
  it('another question while a line is chosen is about that line', async () => { const { s, say, asked } = make(); await tick(3000); s.choose(pick()); await say('iska matlab kya hai'); await tick(500); expect(asked[0].spot.line).toBe('line 1'); });
  it('choosing many lines quickly speaks only for the last one', async () => { const { s, voice } = make(); await tick(3000); const n = voice.said.length; for (let i = 0; i < 8; i++) { s.choose(pick(i)); await tick(50); } await tick(5000); expect(voice.clashes).toBe(0); expect(voice.said.length - n).toBeLessThanOrEqual(8); expect(s.state.line?.from).toBe(7); expect(voice.playing).toBe(false); });
  it('doesn’t take its own voice for the learner', async () => { const { s, say, asked, voice } = make(); await tick(3000); await say('explain friction'); await tick(500); s.onStart(); s.onPartial('answer explain friction'); s.onFinal('answer explain friction'); await tick(100); expect(voice.playing).toBe(true); expect(asked).toHaveLength(1); });
  it('uses what was heard when the end never comes', async () => { const { s, asked } = make(); await tick(3000); s.onStart(); s.onPartial('what is mass'); await tick(PATIENCE.final * 1000 + 400); expect(asked[0].heard).toBe('what is mass'); s.onFinal('what is mass'); await tick(500); expect(asked).toHaveLength(1); });
  it('hears nothing when muted or in writing', async () => { const { s, say, asked } = make(); await tick(3000); s.setMuted(true); await say('what is mass'); s.setMuted(false); s.setText(true); await say('what is force'); await tick(500); expect(asked).toHaveLength(0); expect(s.state.mode).toBe('quiet'); });
  it('mute in the middle of a sentence still asks it', async () => { const { s, asked } = make(); await tick(3000); s.onStart(); s.onPartial('what is mass'); s.setMuted(true); await tick(500); expect(asked).toHaveLength(1); });
  it('writes without a sound in text mode, all of it', async () => { const { s, voice, asked } = make({ text: true }); await tick(500); s.type('what is mass'); await tick(1000); expect(voice.said).toEqual([]); expect(asked[0].typed).toBe(true); expect(s.state.answer).toMatchObject({ now: 1, over: true }); });
  it('changing to text while speaking stops the voice and keeps the answer', async () => { const { s, voice, say } = make(); await tick(3000); await say('what is mass'); await tick(500); s.setText(true); expect(voice.playing).toBe(false); await tick(3000); expect(s.state.answer?.lines).toHaveLength(2); expect(s.state.mode).toBe('quiet'); });
  it('says so when there is no answer, and can be asked again', async () => { let n = 0; const { s, voice, say } = make({ ask: async () => { if (!n++) throw new Error('No'); } }); await tick(3000); await say('what is mass'); await tick(2500); expect(voice.said.at(-1)).toBe('<failed>'); expect(s.state.mode).toBe('quiet'); await say('what is mass now'); await tick(500); expect(s.state.mode).toBe('quiet'); });
  it('nothing is said after leaving', async () => { const { s, voice, say } = make(); await tick(3000); await say('what is mass'); s.close(); const n = voice.said.length; await tick(5000); expect(voice.said).toHaveLength(n); });
  it('moves through the pages by voice, and never off the end', async () => {
    const { s, say } = make(); await tick(3000);
    await say('agla page'); expect(s.state.page).toBe(2); await say('page 5'); expect(s.state.page).toBe(5); await say('next page'); expect(s.state.page).toBe(5); await say('page 99'); expect(s.state.page).toBe(5); await say('pichla page'); expect(s.state.page).toBe(4); await say('page 0'); expect(s.state.page).toBe(4);
  });
  it('does what the answer says to do', async () => { const teach = vi.fn(), { s, say } = make({ ask: async (_i, h, _s, _h, _t, each) => { each({ part: 'do', act: h === 'you explain all of it' ? 'teach' : 'quiz', scope: 'page' } as AskPart); each({ part: 'end' }); } }); s.onTeach = teach; await tick(3000); await say('you explain all of it'); await tick(500); expect(teach).toHaveBeenCalledOnce(); await say('test my brain on this'); await tick(1000); expect(s.state.practice).toMatchObject({ kind: 'quiz', scope: 'page', at: 'ask' }); });
  it('turns to another language, and what it says by itself follows', async () => {
    let n = 0; const { s } = make({ text: true, sayings: async () => (n++ ? { ...said, wrong: line('<தவறு>') } : said), ask: async (_i, _h, _s, _k, _t, each) => { each({ part: 'lang', lang: 'ta' }); each({ part: 'line', line: line('சரி') }); each({ part: 'end' }); } });
    await tick(500); s.type('Tamil mein samjhao'); await tick(1000); expect(s.state.lesson?.lang).toBe('ta'); expect(s.sayOf('wrong')?.say).toBe('<தவறு>'); expect(n).toBe(2);
  });
  it('shows what was saved', async () => { const { s } = make({ text: true, ask: async (_i, _h, _s, _k, _t, each) => { each({ part: 'saved', id: 1, fact: 'Exam on Friday' }); each({ part: 'line', line: line('ok') }); each({ part: 'end' }); } }); await tick(500); s.type('yaad rakhna'); await tick(100); expect(s.state.saved).toBe('Exam on Friday'); s.type('thanks a lot for that'); expect(s.state.saved).toBe(''); });
});

describe('what is kept for the owner', () => {
  it('keeps the teacher’s own offers and a yes to one, but not a yes to something else', async () => {
    const { s, say, did } = make(); await tick(3000); s.choose(pick()); await tick(2500); await say('haan'); await tick(3000); expect(did).toEqual([]);
    s.clear(); await tick(PATIENCE.stuck * 1000 + 3000); expect(did).toEqual(['stuck']); await say('haan'); await tick(500); expect(did).toEqual(['stuck', 'yes']);
  });
  it('keeps no yes when the offer is not taken', async () => { const { s, say, did } = make(); await tick(3000 + PATIENCE.stuck * 1000 + 2000); expect(did).toEqual(['stuck']); await say('nahi'); await tick(500); s.sees(2); expect(did).toEqual(['stuck']); });
  it('keeps a quiz, cards and a translation once they are there', async () => {
    const { s, did } = make({ text: true }); await tick(500); s.start('quiz'); expect(did).toEqual([]); await tick(1000); s.start('cards'); await tick(1000); s.clear(); s.choose(pick()); s.suggest('translate', 'Translate'); await tick(500);
    expect(did).toEqual(['quiz', 'cards', 'translate']);
  });
  it('keeps no quiz that could not be made', async () => { const { s, did } = make({ text: true, practice: async () => [] }); await tick(500); s.start('quiz'); await tick(1000); expect(did).toEqual([]); });
});

describe('the quiz and the cards', () => {
  it('asks, takes a letter, says why, and ends with the ones to look at again', async () => {
    const { s, voice, say, went } = make(); await tick(3000); s.choose(pick()); s.start('quiz'); await tick(600);
    expect(s.state.practice).toMatchObject({ scope: 'line', at: 'ask' }); expect(s.state.practice!.items).toHaveLength(2); expect(voice.said.at(-1)).toBe('question 0');
    await say('B'); await tick(5000); expect(s.state.practice!.right).toEqual([true, undefined]); expect(voice.said.slice(-2)).toEqual(['<right>', 'because 0']);
    await say('next'); await say('option A'); await tick(5000); expect(voice.said.slice(-2)).toEqual(['<wrong>', 'because 1']); await say('agla'); await tick(3000);
    expect(s.state.practice!.at).toBe('done'); expect(went).toEqual([['i0', true], ['i1', false]]); expect(voice.said.at(-1)).toBe('<finish>'); expect(voice.clashes).toBe(0);
  });
  it('a double tap counts once', async () => { const { s, went } = make({ text: true }); await tick(100); s.start('quiz'); await tick(600); s.pick(1); s.pick(0); expect(went).toHaveLength(1); s.next(); s.next(); expect(s.state.practice!.i).toBe(1); });
  it('marks a spoken card answer, and a turned card is marked by the learner', async () => {
    const { s, say, went } = make(); await tick(3000); s.start('cards'); await tick(600); await say('good'); await tick(300); expect(s.state.practice).toMatchObject({ at: 'shown', right: [true, undefined, undefined, undefined, undefined] }); await say('aage'); await say('bad'); await tick(300); expect(s.state.practice!.right[1]).toBe(false); s.next(); s.flip(); expect(s.state.practice).toMatchObject({ at: 'shown', self: true }); s.knew(false); expect(s.state.practice!.i).toBe(3); expect(went.map((x) => x[1])).toEqual([true, false, false]);
  });
  it('“pata nahi” turns the card', async () => { const { s, say } = make(); await tick(3000); s.start('cards'); await tick(600); await say('pata nahi'); expect(s.state.practice).toMatchObject({ at: 'shown', self: true }); });
  it('closing while the questions are written brings nothing back', async () => { const { s } = make(); await tick(3000); s.start('quiz'); await tick(100); s.clear(); await tick(2000); expect(s.state.practice).toBeNull(); expect(s.state.mode).toBe('quiet'); });
  it('a cough while the questions are written doesn’t lose them', async () => { const { s, say } = make(); await tick(3000); s.start('quiz'); await tick(100); await say('hello'); await tick(2000); expect(s.state.practice?.at).toBe('ask'); });
  it('changing the part starts again, and only the last one counts', async () => { const { s } = make({ text: true }); await tick(100); s.start('quiz', 'page'); s.start('quiz', 'all'); s.start('cards', 'all'); await tick(1000); expect(s.state.practice).toMatchObject({ kind: 'cards', scope: 'all', at: 'ask' }); });
  it('no questions, or no internet, is said', async () => { const a = make({ practice: async () => [] }); await tick(3000); a.s.start('quiz'); await tick(100); expect(a.s.state.practice?.at).toBe('empty'); expect(a.voice.said.at(-1)).toBe('<none>'); const b = make({ practice: async () => { throw new Error('x'); } }); await tick(3000); b.s.start('quiz'); await tick(100); expect(b.s.state.practice?.at).toBe('empty'); });
  it('missed cards come first the next time', async () => { const { s, mem } = make({ text: true }); await tick(100); s.start('cards'); await tick(600); s.flip(); s.knew(false); expect(mem.it!.missed.map((x) => x.id)).toEqual(['i0']); s.clear(); s.start('cards'); await tick(600); expect(s.state.practice!.items[0].id).toBe('i0'); expect(s.state.practice!.items).toHaveLength(5); });
  it('a question about the answer is answered over the quiz', async () => { const { s, say, asked } = make(); await tick(3000); s.start('quiz'); await tick(600); s.pick(0); await say('ye galat kyun hai'); await tick(500); expect(asked[0].spot.line).toBe(cite.quote); expect(s.state.practice?.at).toBe('shown'); });
  it('a card that can’t be marked is turned instead', async () => { const { s, say } = make({ mark: async () => { throw new Error('x'); } }); await tick(3000); s.start('cards'); await tick(600); await say('something'); await tick(100); expect(s.state.practice).toMatchObject({ at: 'shown', self: true }); expect(s.state.mode).toBe('quiet'); });
});

describe('watching by oneself', () => {
  it('stops when they speak, and goes on after the answer', async () => { const { player, say, watch, isPlaying } = make({ video: true }); await tick(3000); await watch(10); await say('what is a limit'); expect(player.pause).toHaveBeenCalled(); await watch(10, false); await tick(8000); expect(isPlaying()).toBe(true); });
  it('stays stopped when she asked something back, until they say yes', async () => { const { s, say, watch, isPlaying } = make({ video: true, ask: async (_i, _h, _s, _k, _t, each) => { each({ part: 'line', line: line('clear?') }); each({ part: 'end', asks: true }); } }); await tick(3000); await watch(10); await say('what is a limit'); await watch(10, false); await tick(8000); expect(isPlaying()).toBe(false); expect(s.state.offer).toBe('clear'); await say('haan samajh aa gaya'); await tick(4500); expect(isPlaying()).toBe(true); });
  it('isn’t stopped by its own sound', async () => { const { player, watch, s, asked } = make({ video: true }); await tick(3000); await watch(10); s.onStart(); s.onPartial('how fast something'); s.onFinal('how fast something changes'); await tick(500); expect(player.pause).not.toHaveBeenCalled(); expect(asked).toHaveLength(0); });
  it('stays stopped if they stopped it before asking', async () => { const { say, watch, isPlaying, s } = make({ video: true }); await tick(3000); await watch(10); s.act({ act: 'pause' }); await watch(10, false); await say('what is a limit'); await tick(8000); expect(isPlaying()).toBe(false); });
  it('goes back ten seconds when asked, never before the start', async () => { const { say, watch, player } = make({ video: true }); await tick(3000); await watch(25); await say('10 second peeche'); expect(player.seek).toHaveBeenLastCalledWith(15); await say('60 second peeche jao'); expect(player.seek).toHaveBeenLastCalledWith(0); });
  it('knows the video’s own words when the speech service writes them in Hindi letters', () => {
    const said = 'Feel reasonable that you could have stumbled across these truths yourself in this initial video I want to show you how the area of a circle';
    for (const h of ['फील रीज़नेबल दैट यू कुड हैव स्टम्बल्ड अक्रॉस दीज़ ट्रूथ्स योर सेल्फ इन दिस इनिशियल वीडियो आई वांट टू शो', 'Feel reeznebal dait yu kud haiv stambald akros deej trooths yor self in dis inishiyal weediyo']) expect(soundsLike(h, said)).toBe(true);
    for (const h of ['यह area वाला idea समझाओ', 'ruko ek minute', 'iska matlab kya hai', 'quiz lo', 'circle ka area pi r square kyun hota hai', 'mujhe samajh nahi aaya, phir se batao', 'what is a derivative']) expect(soundsLike(h, said), h).toBe(false);
  });
  it('goes on through scraps of its own sound, and stops for a command or a real question', async () => { const { player, watch, s } = make({ video: true }); await tick(3000); await watch(10); s.onStart(); s.onPartial('मे बी'); s.onPartial('मे बी यह'); await tick(300); expect(player.pause).not.toHaveBeenCalled(); s.onPartial('मुझे samajh नहीं आया'); expect(player.pause).toHaveBeenCalledTimes(1); await watch(11); s.onPartial('ruko'); expect(player.pause).toHaveBeenCalledTimes(2); });
  it('goes on while the microphone hears the video, word by half word, as it was recorded', async () => {
    const { s, player, watch } = make({ video: true }), all = 'मे बी यू स्टार्ट बाय इमेजिनिंग स्ट्रेटनिंग आउट दिस रिंग एंड यू कुड ट्राई थिंकिंग थ्रू एग्जैक्टली व्हाट दिस न्यू शेप इज एंड व्हाट इट्स एरिया शुड बी बट फॉर सिंप्लिसिटी लेट्स जस्ट अप्रॉक्सिमेट इट', saying = "Maybe you start by imagining straightening out this ring. And you could try thinking through exactly what this new shape is and what its area should be, but for simplicity, let's just approximate it as a rectangle.";
    await tick(3000); s.state.lesson!.sources[0].moments = [{ id: 'm1', start: 0, end: 30, text: saying }]; await watch(5);
    for (let i = 2; i <= all.length; i++) { s.onPartial(all.slice(0, i)); expect(player.pause, all.slice(0, i)).not.toHaveBeenCalled(); }
    s.onFinal(all); await tick(500); expect(player.pause).not.toHaveBeenCalled();
    s.onPartial('मुझे samajh'); expect(player.pause).not.toHaveBeenCalled(); s.onPartial('मुझे samajh नहीं आया'); expect(player.pause).toHaveBeenCalledTimes(1);
  });
  it('stops at once for a command', async () => { const { s, player, watch } = make({ video: true }); await tick(3000); await watch(10); s.onPartial('ruko'); expect(player.pause).toHaveBeenCalled(); });
  it('stops for the quiz even when it had only just begun', async () => { const { s, watch, player } = make({ video: true, text: true }); await tick(100); await watch(10, false); s.start('quiz'); await watch(10.3); expect(player.pause).toHaveBeenCalled(); expect(s.state.playing).toBe(false); expect(s.state.practice).toBeTruthy(); });
  it('stops for the quiz and goes on when it is closed', async () => { const { s, watch, isPlaying } = make({ video: true, text: true }); await tick(100); await watch(10); s.start('quiz'); expect(isPlaying()).toBe(false); await watch(10, false); await tick(600); expect(s.state.practice?.scope).toBe('read'); s.clear(); await tick(1500); expect(isPlaying()).toBe(true); });
});

describe('speaking up by herself', () => {
  it('asks once on a page they are stuck on, and explains it after a yes', async () => { const { s, voice, say, asked } = make(); await tick(3000); await tick(PATIENCE.stuck * 1000 + 2000); expect(voice.said.at(-1)).toBe('<stuck>'); await say('haan'); await tick(500); expect(asked[0].heard).toMatch(/hardest idea/); expect(s.state.heard).toBe('haan'); await tick(PATIENCE.stuck * 3000); expect(voice.said.filter((x) => x === '<stuck>')).toHaveLength(1); });
  it('mentions going too fast, once', async () => { const { s, voice } = make({ pages: 20 }); await tick(4000); for (let p = 2; p < 5; p++) { s.sees(p); await tick(4000); } await tick(1000); expect(voice.said.filter((x) => x === '<fast>')).toHaveLength(1); for (let p = 6; p < 9; p++) { s.sees(p); await tick(4000); } expect(voice.said.filter((x) => x === '<fast>')).toHaveLength(1); });
  it('an offer ends when they turn the page, or after a while', async () => { const { s, say, asked } = make(); await tick(3000 + PATIENCE.stuck * 1000 + 2000); expect(s.state.offer).toBe('stuck'); s.sees(2); expect(s.state.offer).toBeNull(); expect(s.state.caption).toBe(''); await tick((PATIENCE.gap + 5) * 1000); expect(s.state.offer).toBe('stuck'); await tick(45_000); expect(s.state.offer).toBeNull(); await say('haan'); await tick(500); expect(asked).toHaveLength(0); });
  it('says nothing of the kind during a quiz or with a line chosen', async () => { const { s, voice } = make(); await tick(3000); s.choose(pick()); await tick(3000); await tick(PATIENCE.stuck * 2000); expect(voice.said).not.toContain('<stuck>'); s.start('quiz'); await tick(PATIENCE.stuck * 2000); expect(voice.said).not.toContain('<stuck>'); });
  it('offers the camera, and yes turns it on', async () => { const on = vi.fn(), { s, voice, say } = make({ camera: true }); s.onCamera = on; await tick((PATIENCE.camera + 3) * 1000); expect(voice.said).toContain('<camera>'); await tick(2000); await say('haan'); expect(on).toHaveBeenCalledOnce(); });
  it('reacts to what the camera shows, at the right moments only', async () => {
    const { s, voice, say } = make(); await tick(3000); s.setCamera(true); await tick(3000); expect(voice.said.at(-1)).toBe('<seen>');
    expect(s.noticed('phone')).toBe(true); await tick(2500); expect(voice.said.at(-1)).toBe('<phone>'); s.noticed('hand'); await tick(2500); expect(voice.said.at(-1)).toBe('<open>'); s.noticed('gone'); expect(s.away).toBe(true); s.noticed('back'); await tick(2500); expect(voice.said.at(-1)).toBe('<back>'); s.noticed('tired'); await tick(2500); expect(voice.said.at(-1)).toBe('<tired>');
    s.noticed('work', { sees: '', do: 'say', line: line('nice work') }); await tick(2500); expect(voice.said.at(-1)).toBe('nice work'); await say('what is mass'); expect(s.noticed('phone')).toBe(false); await tick(6000); s.noticed('thumb'); await tick(2500); expect(voice.said.at(-1)).toBe('<good>'); s.start('quiz'); await tick(600); expect(s.noticed('phone')).toBe(false);
  });
  it('comes back to the line they last asked about', async () => { const kept: Kept = { page: 3, time: 0, read: [1, 2, 3], missed: [], had: [], last: { ...pick(), page: 2 } }, { s, voice, say, asked } = make({ kept }); await tick(3000); expect(voice.said).toEqual(['<last>']); expect(s.state).toMatchObject({ page: 2, offer: 'last' }); await say('nahi'); await tick(500); expect(asked[0]).toMatchObject({ heard: expect.stringMatching(/another way/), spot: { line: 'line 1' } }); });
  describe('the words and the picture', () => {
    const slide = { id: 'p1', kind: 'made', title: 't', visual: { type: 'diagram', brief: 'b', labels: [] }, lines: [] } as never;
    const drawn = (ms: number, ok = true, over: Over = {}) => make({ ask: async (_i, _h, _s, _t, _y, each) => { each({ part: 'line', line: line('one') }); each({ part: 'line', line: line('two') }); each({ part: 'line', line: line('LOOK'), when: 'show' }); each({ part: 'line', line: line('clear?'), when: 'show' }); each({ part: 'slide', slide }); each({ part: 'line', line: line('extra'), when: 'more' }); each({ part: 'end', asks: true }); },
      draw: async (_i, _s, each) => { await new Promise((r) => setTimeout(r, ms)); if (!ok) throw new Error('no'); each('<svg/>'); }, ...over });
    const told = (v: { said: string[] }) => v.said.filter((x) => ['one', 'two', 'LOOK', 'clear?', 'extra'].includes(x));
    it('explains the picture only once it is there, and goes on teaching until then', async () => {
      const { s, voice, say } = drawn(20_000); await tick(100); await say('why does it stop there'); for (let i = 0; i < 150; i++) { await tick(100); }
      expect(told(voice)).toEqual(['one', 'two', 'extra']); for (let i = 0; i < 150; i++) { await tick(100); }
      expect(told(voice)).toEqual(['one', 'two', 'extra', 'LOOK', 'clear?']); expect(s.state.answer!.shown).toBe(2); expect(s.state.answer!.over).toBe(true); expect(s.state.offer).toBe('clear');
    });
    it('says nothing spare when the picture is quick, and nothing about one that never came', async () => {
      const a = drawn(10); await tick(100); await a.say('why does it stop there'); for (let i = 0; i < 80; i++) { await tick(100); } expect(told(a.voice)).toEqual(['one', 'two', 'LOOK', 'clear?']);
      const b = drawn(3000, false); await tick(100); await b.say('why does it stop there'); for (let i = 0; i < 120; i++) { await tick(100); } expect(told(b.voice)).toEqual(['one', 'two']); expect(b.s.state).toMatchObject({ offer: null, mode: 'quiet' }); expect(b.s.state.answer!.over).toBe(true);
    });
    it('writes them under the picture in text mode, and stops waiting when they ask on', async () => {
      const { s } = drawn(5000, true, { text: true }); await tick(100); s.type('why does it stop there'); await tick(1000); const lines = () => s.state.answer!.lines.map((x) => x.caption); expect(lines()).toEqual(['one', 'two']); expect(s.state.answer!.over).toBe(false);
      await tick(6000); expect(lines()).toEqual(['one', 'two', 'LOOK', 'clear?']); expect(s.state.answer!.over).toBe(true);
      const c = drawn(20_000, true, { text: true }); await tick(100); c.s.type('why does it stop there'); await tick(1000); c.s.clear(); await tick(30_000); expect(c.s.state.answer).toBeNull();
    });
  });
  it('reads what the video shows, and answers about it once it is read', async () => {
    let read = (_: string) => {}; const { s, asked } = make({ video: true, text: true, frame: () => new Promise<string>((r) => { read = r; }) }); await tick(100);
    s.lens = { live: true, shot: async () => 'JPEG' }; void s.look(); await tick(10); expect(s.state.line).toMatchObject({ text: '', shot: 'data:image/jpeg;base64,JPEG' });
    s.suggest('explain', 'Explain'); await tick(500); expect(asked).toHaveLength(0);
    read('Three cards.'); await tick(500); expect(asked[0].spot).toMatchObject({ line: 'Three cards.', seen: true, sees: true });
  });
  it('looks by itself when the question is about the picture, and lets go when it can’t be read', async () => {
    const { s, asked } = make({ video: true, text: true, ask: async (_i, heard, spot, _h, _t, each) => { asked.push({ heard, spot, typed: true }); if (!spot.seen) each({ part: 'do', act: 'screen' }); else each({ part: 'line', line: line('three cards') }); each({ part: 'end' }); } }); await tick(100);
    s.lens = { live: true, shot: async () => 'JPEG' }; s.type('what is on this slide'); await tick(1500); expect(asked.map((a) => !!a.spot.seen)).toEqual([false, true]); expect(s.state.answer!.lines[0].caption).toBe('three cards');
    const bad = make({ video: true, text: true, frame: async () => { throw new Error('no'); } }); await tick(100); bad.s.lens = { live: true, shot: async () => 'JPEG' }; void bad.s.look(); await tick(300); expect(bad.s.state.line).toBeNull();
    const no = make({ video: true, text: true }); await tick(100); no.s.lens = { live: false, shot: async () => { throw Object.assign(new Error('x'), { name: 'NotAllowedError' }); } }; await no.s.look(); expect(no.s.state).toMatchObject({ line: null, error: '', mode: 'quiet' });
  });
  it('ends when they say so', () => { for (const x of ['end session', 'session khatam karo', 'bye', 'end the lesson']) expect(simple(x, true)).toEqual({ act: 'end' }); expect(simple('close', true)).toEqual({ act: 'clear' }); expect(simple('what is the end of a session', true)).toBeNull(); });
  it('asks more about a longer piece', async () => {
    for (const [words, n] of [[8, 2], [30, 2], [31, 3], [71, 4], [121, 5], [600, 5]]) { const { s } = make({ text: true }); await tick(100); s.choose({ ...pick(), text: 'word '.repeat(words).trim() }); s.start('cards'); await tick(700); expect(s.state.practice!.items).toHaveLength(n); }
  });
  it('comes back to the page', async () => { const { s, voice } = make({ kept: { page: 4, time: 0, read: [1, 2, 3, 4], missed: [], had: [], last: null } }); await tick(3000); expect(s.state.page).toBe(4); expect(voice.said).toEqual(['<back>']); });
});

describe('short commands', () => {
  const act = (t: string, v = false) => simple(t, v)?.act ?? null;
  it('knows them in every way they are said', () => {
    for (const t of ['next page', 'agla page', 'अगला पेज', 'अगला पेज दिखाओ', 'go to the next page', 'Agle page par chalo.']) expect(act(t), t).toBe('next');
    for (const t of ['quiz me', 'mera quiz lo', 'क्विज लो', 'is page ka quiz lo', 'quiz']) expect(act(t), t).toBe('quiz');
    for (const t of ['flashcards', 'flash card banao', 'फ्लैशकार्ड बनाओ']) expect(act(t), t).toBe('cards');
    expect(simple('page number 12', false)).toEqual({ act: 'page', n: 12 }); expect(simple('is line ka quiz', false)).toEqual({ act: 'quiz', scope: 'line' }); expect(simple('poore pdf ka quiz lo', false)).toEqual({ act: 'quiz', scope: 'all' });
    for (const t of ['play', 'video chalao', 'chala do']) expect(act(t, true), t).toBe('play'); for (const t of ['ruko', 'pause', 'stop']) expect(act(t, true), t).toBe('pause');
  });
  it('leaves questions alone', () => { for (const t of ['what is on the next page', 'quiz kya hota hai', 'page 3 par jo likha hai uska matlab', 'next step kya hai is process ka', 'why does it stop', 'flash card kya hai', 'play ka matlab kya hai']) expect(act(t) ?? act(t, true), t).toBeNull(); });
  it('tells a no from a question', () => { expect(isNo('nahi')).toBe(true); expect(isNo('नहीं')).toBe(true); expect(isNo('nahi samjha')).toBe(false); expect(isNo('not now')).toBe(true); });
  it('knows an echo', () => { expect(isEcho('friction stops', 'Friction stops the box.')).toBe(true); expect(isEcho('what is friction', 'Friction stops the box.')).toBe(false); expect(isEcho('', 'x')).toBe(false); });
  it('has every sentence, said by a man or a woman', () => { for (const who of ['meera', 'kabir', 'rao']) for (const l of ['hi', 'hinglish', 'en']) for (const k of SAY) { const t = written(l, who)![k]; expect(t.length, k).toBeGreaterThan(4); expect(t).not.toMatch(/[{}|]/); } expect(written('hi', 'kabir')!.watch).toMatch(/रहा/); expect(written('hi', 'meera')!.watch).toMatch(/रही/); expect(written('ta', 'meera')).toBeNull(); });
});

describe('how much they know', () => {
  const with_ = (told = true, over: Over = {}) => { const sent: any[] = []; return { sent, ...make({ asksLevel: async () => true, saysLevel: async (_i, x) => { sent.push(x); return told; }, ...over }) }; };
  it('is asked once after the greeting, and an answer in words is passed on', async () => {
    const { s, voice, say, sent, asked } = with_(); await tick(6000); expect(voice.said).toEqual(['<read>', '<level>']); expect(s.state.offer).toBe('level');
    await say('thoda bahut aata hai'); await tick(3000); expect(sent).toEqual([{ asked: '<level>', heard: 'thoda bahut aata hai' }]); expect(voice.said.at(-1)).toBe('<fit>'); expect(asked).toHaveLength(0); expect(s.state.mode).toBe('quiet');
    await tick(60_000); expect(voice.said.filter((x) => x === '<level>')).toHaveLength(1);
  });
  it('hears an answer made of her own words, but not her own question', async () => {
    const q = 'Yeh topic tumhare liye naya hai, ya thoda aata hai?', { say, sent } = with_(true, { sayings: async () => ({ ...said, level: line(q) }) }); await tick(9000);
    await say(q); await tick(500); expect(sent).toHaveLength(0); await say('thoda aata hai'); await tick(500); expect(sent).toHaveLength(1);
  });
  it('can be tapped, also in Text', async () => { const { s, voice, sent } = with_(true, { text: true }); await tick(6000); expect(s.state.offer).toBe('level'); s.chooseLevel('strong'); await tick(100); expect(sent).toEqual([{ level: 'strong' }]); expect(s.state.offer).toBeNull(); expect(s.state.caption).toBe('<fit>'); expect(voice.said).toEqual([]); });
  it('a question instead of an answer is answered', async () => { const { say, asked } = with_(false); await tick(6000); await say('what is friction'); await tick(1000); expect(asked.map((a) => a.heard)).toEqual(['what is friction']); });
  it('a bare no is let go', async () => { const { s, say, asked } = with_(false); await tick(6000); await say('nahi'); await tick(1000); expect(asked).toHaveLength(0); expect(s.state.mode).toBe('quiet'); });
  it('still answers when the server cannot be reached', async () => { const { say, asked } = with_(false, { saysLevel: async () => { throw new Error('down'); } }); await tick(6000); await say('what is friction'); await tick(1000); expect(asked).toHaveLength(1); });
  it('never talks over a video, and waits until it stops', async () => { const { voice, watch } = with_(true, { video: true }); await watch(1); await tick(8000); expect(voice.said).not.toContain('<level>'); await watch(9, false); await tick(3000); expect(voice.said).toContain('<level>'); });
  it('is not asked after they have asked something', async () => { const { s, voice, say } = with_(); await say('what is friction'); await tick(8000); s.clear(); await tick(5000); expect(voice.said).not.toContain('<level>'); });
  it('is not asked again when they come back', async () => { const a = with_(); await tick(6000); a.s.close(); expect(a.mem.it?.level).toBe(true); const b = with_(true, { kept: a.mem.it! }); await tick(8000); expect(b.voice.said).not.toContain('<level>'); });
});

describe('what needs care', () => {
  const care: StudyApi['ask'] = async (_i, heard, _s, _h, _t, each) => { if (heard === 'mujhe marna hai') { each({ part: 'wait', help: ['mind', 'now'] }); each({ part: 'line', line: line('call 14416') }); } else each({ part: 'line', line: line('fine') }); each({ part: 'end' }); };
  it('shows who to call, keeps the video stopped and offers nothing else', async () => {
    const { s, voice, say, watch, player, isPlaying } = make({ video: true, ask: care }); await tick(3000); await watch(20); await say('mujhe marna hai'); await tick(200);
    expect(s.state.help).toEqual(['mind', 'now']); await tick(200_000); expect(isPlaying()).toBe(false); expect(player.play).not.toHaveBeenCalled(); expect(voice.said.at(-1)).toBe('call 14416'); expect(s.state.help).toEqual(['mind', 'now']);
  });
  it('the numbers go when they go on with something else', async () => { const { s, say } = make({ ask: care }); await tick(3000); await say('mujhe marna hai'); await tick(3000); expect(s.state.help).not.toBeNull(); await say('what is mass'); await tick(500); expect(s.state.help).toBeNull(); });
  it('said instead of an answer to a card, it is no wrong answer', async () => {
    const { s, say, went } = make({ ask: care, mark: async () => ({ right: false, line: line('<wrong>'), other: true }) }); await tick(3000); s.start('cards'); await tick(600);
    await say('mujhe marna hai'); await tick(3000); expect(s.state.help).toEqual(['mind', 'now']); expect(went).toEqual([]); expect(s.state.practice?.at).toBe('ask');
  });
  it('a page held to the camera can say it too', async () => { const { s, voice } = make(); await tick(3000); expect(s.noticed('work', { sees: 'work', do: 'say', with: 'yes', seems: 'fine', help: ['mind', 'now'], line: line('call 14416') })).toBe(true); expect(s.state.help).toEqual(['mind', 'now']); expect(voice.said.at(-1)).toBe('call 14416'); });
});
