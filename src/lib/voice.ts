import { api } from './api.ts';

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
  constructor(private lang: string, private teacher: string) { this.audio.preservesPitch = true; }

  /** Browsers allow sound only after a tap, so this has to run inside one. */
  unlock() { this.audio.src = SILENCE; this.audio.play().catch(() => {}); }

  private clip(text: string): Clip {
    let c = this.clips.get(text);
    if (!c) {
      let live!: (x: string) => void, whole!: (x: string) => void, no1!: (e: unknown) => void, no2!: (e: unknown) => void;
      c = { live: new Promise((y, n) => { live = y; no1 = n; }), whole: new Promise((y, n) => { whole = y; no2 = n; }) };
      this.queue.push({ text, run: async () => { try { const s = await api.speech(text, this.lang, this.teacher); live(s.live); whole(URL.createObjectURL(await s.whole)); } catch (e) { this.clips.delete(text); no1(e); no2(e); } } });
      c.live.catch(() => {}); c.whole.catch(() => {});
      this.clips.set(text, c);
      this.pump();
    }
    return c;
  }
  private pump() { while (this.running < 3 && this.queue.length) this.go(); }
  private go() { this.running++; this.queue.shift()!.run().finally(() => { this.running--; this.pump(); }); }
  prepare(texts: string[]) { texts.filter(Boolean).forEach((t) => this.clip(t)); }

  get playing() { return !!this.stopNow; }
  /** How much of the current line has been spoken, from 0 to 1. */
  get progress() { const d = this.audio.duration, all = Number.isFinite(d) ? d : this.now.length / 13; return all ? Math.min(1, this.audio.currentTime / all) : 0; }

  async play(text: string, speed: number, onStart: () => void): Promise<'ended' | 'stopped'> {
    this.stop();
    let done!: (how: 'ended' | 'stopped') => void;
    const result = new Promise<'ended' | 'stopped'>((r) => { done = r; });
    const mine = this.stopNow = () => { if (this.stopNow === mine) this.stopNow = null; this.audio.pause(); done('stopped'); };
    // What has to be said now is fetched before anything that was only being prepared, and it starts before the whole of it is there.
    const get = () => { const c = this.clip(text), k = this.queue.findIndex((x) => x.text === text); if (k >= 0) { this.queue.unshift(...this.queue.splice(k, 1)); this.go(); } return Promise.race([c.whole, c.live]); };
    let url: string;
    try { url = await get(); } catch { try { url = await get(); } catch (e) { if (this.stopNow === mine) this.stopNow = null; throw e; } }
    if (this.stopNow !== mine) return result;
    this.audio.volume = 1;
    this.now = text;
    this.audio.src = url;
    this.audio.playbackRate = this.audio.defaultPlaybackRate = speed;
    const over = () => { if (this.stopNow === mine) { this.stopNow = null; done('ended'); } };
    this.audio.onended = this.audio.onerror = over;
    onStart();
    const begin = () => this.audio.play().catch(() => { if (this.stopNow === mine) mine(); });
    if (url.startsWith('blob:')) await begin();
    else {
      // If playing it early doesn't work, the finished clip is played instead.
      let tried = false;
      const instead = async () => {
        if (tried || this.stopNow !== mine) return;
        tried = true;
        try { const w = await this.clip(text).whole; if (this.stopNow !== mine) return; this.audio.onerror = over; this.audio.src = w; this.audio.playbackRate = this.audio.defaultPlaybackRate = speed; await begin(); } catch { over(); }
      };
      this.audio.onerror = instead;
      await this.audio.play().catch(instead);
    }
    return result;
  }
  stop() { this.stopNow?.(); }
  /** Near-silence the moment someone starts to speak, before it's known whether they really did. */
  duck(on: boolean) { this.audio.volume = on ? 0.06 : 1; }
  speed(x: number) { this.audio.playbackRate = this.audio.defaultPlaybackRate = x; }
  close() { this.stop(); this.queue = []; for (const c of this.clips.values()) c.whole.then(URL.revokeObjectURL, () => {}); this.clips.clear(); }
}
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
