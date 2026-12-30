const WORKLET = `
class Down extends AudioWorkletProcessor {
  constructor() { super(); this.at = 0; this.sum = 0; this.n = 0; this.out = new Int16Array(1600); this.k = 0; this.peak = 0; }
  process([input]) {
    const x = input[0];
    if (!x) return true;
    const step = 16000 / sampleRate;
    for (let i = 0; i < x.length; i++) {
      this.sum += x[i]; this.n++; this.at += step;
      if (this.at < 1) continue;
      this.at -= 1;
      const v = Math.max(-1, Math.min(1, this.sum / this.n));
      this.sum = 0; this.n = 0; this.peak = Math.max(this.peak, Math.abs(v));
      this.out[this.k++] = v * 32767;
      if (this.k === 1600) { const b = this.out.buffer; this.port.postMessage({ pcm: b, peak: this.peak }, [b]); this.out = new Int16Array(1600); this.k = 0; this.peak = 0; }
    }
    return true;
  }
}
registerProcessor('down', Down);`;

export interface Ears { start(): void; partial(text: string): void; final(text: string): void; level(peak: number): void; lost(reason: 'blocked' | 'offline'): void; back(): void }

/** The microphone, sent to our own server, which passes it on to Sarvam. */
export class Mic {
  muted = false;
  private stream?: MediaStream;
  private ctx?: AudioContext;
  private ws?: WebSocket;
  /** What was said before our own server was reached. */
  private early: ArrayBuffer[] = [];
  private closed = false;
  private fails = 0;
  constructor(private lang: string, private ears: Ears) {}

  async open(): Promise<boolean> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    } catch { this.ears.lost('blocked'); return false; }
    if (this.closed) { this.stream.getTracks().forEach((t) => t.stop()); return false; }
    this.stream.getAudioTracks()[0].onended = () => { if (!this.closed) this.ears.lost('blocked'); };
    this.ctx = new AudioContext();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    await this.ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const node = new AudioWorkletNode(this.ctx, 'down', { numberOfOutputs: 0 });
    this.ctx.createMediaStreamSource(this.stream).connect(node);
    node.port.onmessage = ({ data }) => {
      if (this.muted) return;
      this.ears.level(data.peak);
      if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(data.pcm); else { this.early.push(data.pcm); if (this.early.length > 200) this.early.shift(); }
    };
    this.connect();
    return true;
  }

  /** The lesson's own words, so names like "Snell" are heard correctly. Our server changes over without missing anything. */
  terms(words: string[]) { this.words = words; if (words.length && this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(words)); }
  private words: string[] = [];
  /** They asked for another language, so that is what is listened for from now on. */
  speak(lang: string) { if (lang === this.lang) return; this.lang = lang; if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ lang })); }

  private connect() {
    // The lesson can be left while the microphone is still starting.
    if (this.closed) return;
    const ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/listen?${new URLSearchParams({ lang: this.lang, terms: JSON.stringify(this.words) })}`), had = this.words, spoke = this.lang;
    ws.onopen = () => { if (this.lang !== spoke) ws.send(JSON.stringify({ lang: this.lang })); if (this.words !== had) this.terms(this.words); this.early.splice(0).forEach((b) => ws.send(b)); };
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.event === 'session.begin') { this.fails = 0; this.ears.back(); }
      else if (m.event === 'link') { if (m.slow) this.ears.lost('offline'); else this.ears.back(); }
      else if (m.event === 'vad.speech_start') this.ears.start();
      else if (m.event === 'transcript.partial' && m.text?.trim()) this.ears.partial(m.text.trim());
      else if (m.event === 'transcript.final') this.ears.final((m.text ?? '').trim());
    };
    ws.onclose = () => {
      if (this.closed || this.ws !== ws) return;
      this.fails++;
      if (this.fails > 1) this.ears.lost('offline');
      setTimeout(() => { if (!this.closed && this.ws === ws) this.connect(); }, Math.min(8000, 400 * 2 ** this.fails));
    };
    this.ws = ws;
  }

  mute(on: boolean) {
    // A little silence lets a sentence in progress finish properly.
    if (on && this.ws?.readyState === WebSocket.OPEN) for (let i = 0; i < 10; i++) this.ws.send(new ArrayBuffer(3200));
    this.muted = on;
  }
  close() { this.closed = true; this.ws?.close(); this.stream?.getTracks().forEach((t) => t.stop()); this.ctx?.close().catch(() => {}); }
}
