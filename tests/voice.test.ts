/** The player of the teacher's lines, and a lesson whose voice doesn't come. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/lib/mouth.ts', () => ({ Mouth: class { follow() {} shape() { return {}; } } }));
const speech = vi.hoisted(() => ({ whole: async (): Promise<Blob> => new Blob([]) }));
vi.mock('../src/lib/api.ts', () => ({ api: { speech: async () => ({ live: '/api/speech/x', whole: speech.whole() }) } }));
import { Voice } from '../src/lib/voice.ts';
import { lessonOf, start, tick, upTo } from './fake.ts';

/** What the browser does with a clip: it plays, it is broken, it wants a tap first, or it is paused by the browser as it starts. */
let does: 'plays' | 'broken' | 'tap' | 'paused' = 'plays';
class FakeAudio {
  src = ''; volume = 1; paused = true; duration = NaN; currentTime = 0; playbackRate = 1; defaultPlaybackRate = 1; preservesPitch = true;
  onplaying: (() => void) | null = null; onended: (() => void) | null = null; onerror: (() => void) | null = null; onpause: (() => void) | null = null; ended = false;
  pause() { this.paused = true; }
  async play() {
    if (does === 'tap') throw Object.assign(new Error('tap'), { name: 'NotAllowedError' });
    if (does === 'broken') { queueMicrotask(() => this.onerror?.()); throw Object.assign(new Error('no source'), { name: 'NotSupportedError' }); }
    this.paused = false; this.onplaying?.();
    if (does === 'paused') { does = 'plays'; this.paused = true; setTimeout(() => this.onpause?.(), 5); return; }
    setTimeout(() => this.onended?.(), 5);
  }
}
beforeEach(() => { does = 'plays'; vi.stubGlobal('Audio', FakeAudio); speech.whole = async () => new Blob([new Uint8Array(400)]); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('the player', () => {
  it('says when a line was heard to its end', async () => { const on = vi.fn(); expect(await new Voice('en', 'meera').play('Hello there.', 1, on)).toBe('ended'); expect(on).toHaveBeenCalledOnce(); });
  it('goes on with a line that the browser paused as it started, and shows it once', async () => { does = 'paused'; const on = vi.fn(); expect(await new Voice('en', 'meera').play('Hello there.', 1, on)).toBe('ended'); expect(on).toHaveBeenCalledOnce(); });
  it('never calls a line said when no sound came: an empty clip', async () => { does = 'broken'; speech.whole = async () => new Blob([]); await expect(new Voice('en', 'meera').play('Hello there.', 1, () => {})).rejects.toThrow('No sound'); });
  it('nor when the clip breaks off before it begins', async () => { does = 'broken'; speech.whole = async () => { throw new TypeError('terminated'); }; await expect(new Voice('en', 'meera').play('Hello there.', 1, () => {})).rejects.toThrow(); });
  it('does not take a browser that wants a tap for a broken voice', async () => { does = 'tap'; expect(await new Voice('en', 'meera').play('Hello there.', 1, () => {})).toBe('stopped'); });
});

describe('a lesson without a voice', () => {
  const mute = () => { const x = start(lessonOf(2)), at: { text: string; from: number }[] = [], real = x.voice.play.bind(x.voice); let off = true; x.voice.play = (t, s, on) => { at.push({ text: t, from: Date.now() }); return off ? Promise.reject(new Error('No sound came.')) : real(t, s, on); }; return { x, at, back: () => { off = false; } }; };
  const has = (at: { text: string }[], t: string) => at.some((a) => a.text === t);
  it('leaves every line up long enough to read, and says why it is quiet', async () => {
    const { x, at } = mute(); await upTo(() => has(at, 'i1 line 3'), 'the third line');
    const k = at.findIndex((a) => a.text === 'i1 line 1'), gaps = at.slice(k, k + 3).map((a, i, all) => (i ? a.from - all[i - 1].from : 0)).slice(1);
    for (const g of gaps) expect(g).toBeGreaterThanOrEqual(1900); expect(x.t.state.noVoice).toBe(true);
  });
  it('lets the learner jump to another idea without waiting for the line', async () => { const { x, at } = mute(); await upTo(() => has(at, 'i1 line 1'), 'a line'); x.t.goTo(1); await tick(600); expect(has(at, 'i2 line 1')).toBe(true); });
  it('stops saying so once the voice is back', async () => { const { x, at, back } = mute(); await upTo(() => has(at, 'i1 line 1'), 'a line'); back(); await upTo(() => x.voice.said.length > 0, 'the voice'); expect(x.t.state.noVoice).toBe(false); });
});
