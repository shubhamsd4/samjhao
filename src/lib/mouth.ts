import { bandsOf, heardAs, mixed, NAMES, SHAPES, SHUT, type Lips } from './lips.ts';

/** How loud the teacher's voice is right now, so the mouth moves with what is really heard. The sound itself is only listened to, never changed. */
let ctx: AudioContext | undefined;

export class Mouth {
  private from?: MediaStreamAudioSourceNode;
  private meter?: AnalyserNode;
  private bits = new Float32Array(2048);
  private tones = new Float32Array(1024);
  private top = -60;
  private last = 0;
  private peak = 0;
  private since = 0;

  /** Call when a clip has begun to sound. */
  follow(audio: HTMLAudioElement) {
    this.from?.disconnect(); this.meter = undefined; this.last = this.peak = 0; this.top = -60; this.since = performance.now();
    try {
      const s = (audio as unknown as { captureStream?: () => MediaStream }).captureStream?.();
      if (!s?.getAudioTracks().length) return;
      ctx ??= new AudioContext();
      if (ctx.state === 'suspended') void ctx.resume();
      const m = ctx.createAnalyser(); m.fftSize = this.bits.length; m.smoothingTimeConstant = 0;
      this.from = ctx.createMediaStreamSource(s); this.from.connect(m); this.meter = m;
    } catch { this.meter = undefined; }
  }

  /** From 0, closed, to 1, wide open. Where a browser can't measure the sound, it moves at the pace of speech. */
  open(): number {
    const t = performance.now() - this.since;
    if (this.meter && ctx?.state === 'running') {
      this.meter.getFloatTimeDomainData(this.bits);
      let sum = 0; for (const x of this.bits) sum += x * x;
      const loud = Math.sqrt(sum / this.bits.length);
      this.peak = Math.max(this.peak, loud);
      if (this.peak > 0.001 || t < 1500) {
        const to = openFor(loud);
        // It opens faster than it closes, as a mouth does.
        return this.last += (to - this.last) * (to > this.last ? 0.65 : 0.35);
      }
    }
    return 0.35 + 0.35 * Math.sin(t / 75);
  }
  /** The shape of the lips for the sound that is heard right now. It needs no words, so it works in every language. */
  shape(): Lips {
    const open = this.open();
    if (open < 0.06) return SHUT;
    // Where a browser can't measure the sound, the mouth goes through a few shapes at the pace of speech.
    if (!this.meter || ctx?.state !== 'running') { const k = Math.floor((performance.now() - this.since) / 150); return SHAPES[['A', 'L', 'E', 'M', 'O', 'S', 'N'][k % 7]]; }
    this.meter.getFloatFrequencyData(this.tones);
    const b = bandsOf(this.tones, ctx.sampleRate, this.top);
    this.top = b.peak;
    return mixed(heardAs(b.features).map((p, i): [Lips, number] => [SHAPES[NAMES[i]], p]));
  }
}
/** Breath and hiss keep it shut. Ordinary speech moves it through the middle; only loud words open it wide. */
export const openFor = (loud: number) => Math.min(1, Math.max(0, (loud - 0.012) * 3.6));
