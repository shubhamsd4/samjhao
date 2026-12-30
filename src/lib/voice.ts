import { api } from './api.ts';
import { Mouth } from './mouth.ts';
import { SHUT, type Lips } from './lips.ts';
import { evened, lasts } from '../../shared/rate.ts';

/** Where a line can be played from while it is being made, and once it is finished. */
interface Clip { live: Promise<string>; whole: Promise<string> }

/** Plays the tutor's lines, one clip per sentence, and fetches the next ones early. */
export class Voice {
  private audio = new Audio();
  private clips = new Map<string, Clip>();
  private queue: { text: string; run: () => Promise<void> }[] = [];
  private running = 0;
  private stopNow: (() => void) | null = null;
  private now = '';
  /** What each line is sped up by, once its length is known. */
  private even = new Map<string, number>();
  private pace = 1;
  /** What the line that is playing is sped up by. It is settled when the line starts, so the speed never jumps in the middle of a sentence. */
  private by = 1;
  private lips = new Mouth();
  private sounding = false;
  constructor(private lang: string, private teacher: string) { this.audio.preservesPitch = true; }
  /** Another language from the next line on. What was made ready before is still in the old one. */
  speak(lang: string) { this.lang = lang; }

  /** Browsers allow sound only after a tap, so this has to run inside one. */
  unlock() { this.audio.src = SILENCE; this.audio.play().catch(() => {}); }

  private clip(text: string): Clip {
    let c = this.clips.get(text);
    if (!c) {
      let live!: (x: string) => void, whole!: (x: string) => void, no1!: (e: unknown) => void, no2!: (e: unknown) => void;
      c = { live: new Promise((y, n) => { live = y; no1 = n; }), whole: new Promise((y, n) => { whole = y; no2 = n; }) };
      const lang = this.lang;
      this.queue.push({ text, run: async () => { try { const s = await api.speech(text, lang, this.teacher); live(s.live); whole(await this.keep(text, await s.whole)); } catch (e) { this.clips.delete(text); no1(e); no2(e); } } });
      c.live.catch(() => {}); c.whole.catch(() => {});
      this.clips.set(text, c);
      this.pump();
    }
    return c;
  }
  /** A line that was voiced before the lesson began. */
  adopt(text: string, live: Promise<string>, sound: Promise<Blob>) {
    const whole = sound.then((b) => this.keep(text, b));
    whole.catch(() => { this.clips.delete(text); });
    this.clips.set(text, { live, whole });
  }
  private async keep(text: string, b: Blob) {
    this.even.set(text, evened(text, lasts(new Uint8Array(await b.slice(0, 4).arrayBuffer()), b.size), this.teacher));
    return URL.createObjectURL(b);
  }
  private pump() { while (this.running < 3 && this.queue.length) this.go(); }
  private go() { this.running++; this.queue.shift()!.run().finally(() => { this.running--; this.pump(); }); }
  prepare(texts: string[]) { texts.filter(Boolean).forEach((t) => this.clip(t)); }

  get playing() { return !!this.stopNow; }
  /** How much of the current line has been spoken, from 0 to 1. */
  get progress() { const d = this.audio.duration, all = Number.isFinite(d) ? d : this.now.length / 13; return all ? Math.min(1, this.audio.currentTime / all) : 0; }

  /** The shape of the speaker's lips. Shut until there is something to hear. */
  get mouth(): Lips { return this.stopNow && this.sounding && !this.audio.paused ? this.lips.shape() : SHUT; }

  /** `onStart` is called when the line is first heard, not when it is asked for. It fails when nothing could be heard at all, so that nobody goes on as if it had been said. */
  async play(text: string, speed: number, onStart: () => void): Promise<'ended' | 'stopped'> {
    this.stop();
    let done!: (how: 'ended' | 'stopped') => void, mute!: (e: Error) => void;
    const result = new Promise<'ended' | 'stopped'>((r, no) => { done = r; mute = no; });
    result.catch(() => {});
    const mine = this.stopNow = () => { if (this.stopNow === mine) this.stopNow = null; this.audio.pause(); done('stopped'); };
    // What has to be said now is fetched before anything that was only being prepared, and it starts before the whole of it is there.
    const get = () => { const c = this.clip(text), k = this.queue.findIndex((x) => x.text === text); if (k >= 0) { this.queue.unshift(...this.queue.splice(k, 1)); this.go(); } return Promise.race([c.whole, c.live]); };
    let url: string;
    try { url = await get(); } catch { try { url = await get(); } catch (e) { if (this.stopNow === mine) this.stopNow = null; throw e; } }
    if (this.stopNow !== mine) return result;
    this.audio.volume = 1;
    this.now = text;
    this.by = this.even.get(text) ?? 1;
    this.sounding = false;
    let begun = false;
    const start = () => { if (!begun && this.stopNow === mine) { begun = true; onStart(); } };
    this.audio.onplaying = () => { if (this.stopNow !== mine) return; this.sounding = true; this.lips.follow(this.audio); start(); };
    this.audio.src = url;
    this.speed(speed);
    const over = () => { if (this.stopNow !== mine) return; this.stopNow = null; if (this.sounding) done('ended'); else mute(new Error('No sound came.')); };
    this.audio.onended = this.audio.onerror = over;
    // The browser itself can pause a line just as it starts, for example when the microphone opens. It never ends then, and the teacher would wait for it for ever.
    let tries = 3;
    this.audio.onpause = () => { if (this.stopNow === mine && this.audio.paused && !this.audio.ended && this.audio.currentTime < 0.5 && tries-- > 0) this.audio.play().catch(() => {}); };
    // A browser that wants a tap first is not a broken clip.
    const begin = () => this.audio.play().catch((e) => { if (this.stopNow === mine) { if (e?.name === 'NotAllowedError') mine(); else over(); } });
    if (url.startsWith('blob:')) await begin();
    else {
      // If playing it early doesn't work, the finished clip is played instead.
      let tried = false;
      const instead = async () => {
        if (tried || this.stopNow !== mine) return;
        tried = true;
        try { const w = await this.clip(text).whole; if (this.stopNow !== mine) return; this.audio.onerror = over; this.audio.src = w; this.speed(this.pace); await begin(); } catch { over(); }
      };
      this.audio.onerror = instead;
      await this.audio.play().catch(instead);
    }
    return result;
  }
  stop() { this.stopNow?.(); }
  /** When this line can be heard at once. */
  async ready(text: string) { const c = this.clip(text); await Promise.race([c.live, c.whole]); }
  /** Near-silence the moment someone starts to speak, before it's known whether they really did. */
  duck(on: boolean) { this.audio.volume = on ? 0.06 : 1; }
  speed(x: number) { this.pace = x; this.audio.playbackRate = this.audio.defaultPlaybackRate = x * this.by; }
  close() { this.stop(); this.queue = []; for (const c of this.clips.values()) c.whole.then(URL.revokeObjectURL, () => {}); this.clips.clear(); }
}
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
