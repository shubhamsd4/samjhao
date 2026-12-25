import { api } from './api.ts';

/** Plays the tutor's lines, one clip per sentence, and fetches the next ones early. */
export class Voice {
  private audio = new Audio();
  private clips = new Map<string, Promise<string>>();
  private queue: { text: string; run: () => Promise<void> }[] = [];
  private running = 0;
  private stopNow: (() => void) | null = null;
  constructor(private lang: string, private teacher: string) { this.audio.preservesPitch = true; }

  /** Browsers allow sound only after a tap, so this has to run inside one. */
  unlock() { this.audio.src = SILENCE; this.audio.play().catch(() => {}); }

  private clip(text: string): Promise<string> {
    let c = this.clips.get(text);
    if (!c) {
      c = new Promise((resolve, reject) => {
        this.queue.push({ text, run: async () => { try { resolve(URL.createObjectURL(await api.speech(text, this.lang, this.teacher))); } catch (e) { this.clips.delete(text); reject(e); } } });
      });
      c.catch(() => {});
      this.clips.set(text, c);
      this.pump();
    }
    return c;
  }
  private pump() { while (this.running < 4 && this.queue.length) { this.running++; this.queue.shift()!.run().finally(() => { this.running--; this.pump(); }); } }
  prepare(texts: string[]) { texts.filter(Boolean).forEach((t) => this.clip(t)); }

  get playing() { return !!this.stopNow; }
  /** How much of the current line has been spoken, from 0 to 1. */
  get progress() { return this.audio.duration ? this.audio.currentTime / this.audio.duration : 0; }

  async play(text: string, speed: number, onStart: () => void): Promise<'ended' | 'stopped'> {
    this.stop();
    let done!: (how: 'ended' | 'stopped') => void;
    const result = new Promise<'ended' | 'stopped'>((r) => { done = r; });
    const mine = this.stopNow = () => { if (this.stopNow === mine) this.stopNow = null; this.audio.pause(); done('stopped'); };
    // What has to be said now is fetched before anything that was only being prepared.
    this.queue.sort((a, b) => Number(b.text === text) - Number(a.text === text));
    let url: string;
    try { url = await this.clip(text); } catch { try { url = await this.clip(text); } catch (e) { if (this.stopNow === mine) this.stopNow = null; throw e; } }
    if (this.stopNow !== mine) return result;
    this.audio.volume = 1;
    this.audio.src = url;
    this.audio.playbackRate = this.audio.defaultPlaybackRate = speed;
    this.audio.onended = this.audio.onerror = () => { if (this.stopNow === mine) { this.stopNow = null; done('ended'); } };
    onStart();
    await this.audio.play().catch(() => { if (this.stopNow === mine) mine(); });
    return result;
  }
  stop() { this.stopNow?.(); }
  /** Near-silence the moment someone starts to speak, before it's known whether they really did. */
  duck(on: boolean) { this.audio.volume = on ? 0.06 : 1; }
  speed(x: number) { this.audio.playbackRate = this.audio.defaultPlaybackRate = x; }
  close() { this.stop(); this.queue = []; for (const c of this.clips.values()) c.then(URL.revokeObjectURL, () => {}); this.clips.clear(); }
}
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
