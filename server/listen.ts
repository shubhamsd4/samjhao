import type { Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { sarvamKey } from './sarvam.ts';
import { guard, payer, payFor, record } from './budget.ts';
import { addressOf } from './address.ts';
import { LANGUAGES, language } from '../shared/languages.ts';

export function listenUrl(lang: string, terms: string[]): string {
  const l = language(lang);
  const q = new URLSearchParams({
    model: 'saaras:v4', language_code: l.stt, mode: l.sttMode, stream_type: 'fast', sample_rate: '16000', encoding: 'mulaw',
    silence_duration_ms: '800', min_speech_duration_ms: '150',
  });
  if (terms.length) q.set('keyterms', JSON.stringify(terms.slice(0, 50)));
  return `wss://api.sarvam.ai/speech-to-text-realtime/ws?${q}`;
}

/** Passes the microphone on to Sarvam, so the key never reaches the browser. */
export function listen(server: Server, dial?: Dial) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname !== '/api/listen') return; // Vite's own socket
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) { socket.destroy(); return; }
    payFor({ address: addressOf(req) }, () => wss.handleUpgrade(req, socket, head, (ws) => bridge(ws, url, dial)));
  });
}

/** Half the data of plain 16-bit sound, which matters on a phone's hotspot. Sarvam hears it just as well (evals/hear.ts). */
export function mulaw(pcm: Buffer): Buffer {
  const out = Buffer.alloc(pcm.length >> 1);
  for (let i = 0; i < out.length; i++) {
    let x = pcm.readInt16LE(i * 2); const sign = x < 0 ? 0x80 : 0;
    x = Math.min(32635, Math.abs(x)) + 132;
    const e = 31 - Math.clz32(x) - 7;
    out[i] = ~(sign | (e << 4) | ((x >> (e + 3)) & 15)) & 255;
  }
  return out;
}

const SECOND = 16_000; // bytes of what is sent
export const LINK = { /** Another try starts when the first has not got through by then. */ again: 3500, tries: 3, /** No sign of life for this long: a new connection takes over. */ dead: 6000, /** Then the learner is told. */ slow: 3000, beat: 1500, /** At most this many seconds are kept to be sent, or sent again. */ keep: 25 };
type Dial = (lang: string, terms: string[]) => WebSocket;
const dialSarvam: Dial = (lang, terms) => new WebSocket(listenUrl(lang, terms), { headers: { 'api-subscription-key': sarvamKey() } });

/** One learner's microphone. The connection to Sarvam may be slow, get stuck or drop; what was said meanwhile is kept and still heard. */
export class Ear {
  private live: WebSocket | null = null;
  private trying = new Set<WebSocket>();
  /** What was said since the last finished sentence, with its place in the whole. */
  private kept: Buffer[] = []; private size = 0;
  private heardAt = 0; private since = Date.now(); private slow = false; private over = false; /** Something louder than the room came in, and no finished sentence has come back for it yet. */ private open = false; private fails = 0;
  private next?: ReturnType<typeof setTimeout>; private beat: ReturnType<typeof setInterval>;
  sent = 0;
  constructor(private lang: string, private terms: string[], private tell: (m: object) => void, private dial: Dial = dialSarvam) {
    this.beat = setInterval(() => this.check(), LINK.beat);
    this.connect();
  }
  hear(pcm: Buffer) {
    if (!this.open) for (let i = 0; i + 1 < pcm.length; i += 8) if (Math.abs(pcm.readInt16LE(i)) > 700) { this.open = true; break; }
    const b = mulaw(pcm); this.kept.push(b); this.size += b.length;
    // Between sentences only the last second is needed, in case the next one has just begun.
    const most = (this.live && !this.open ? 1.5 : LINK.keep) * SECOND;
    while (this.size > most) this.size -= this.kept.shift()!.length;
    if (this.live) { this.live.send(b); this.sent += b.length; }
  }
  /** The lesson's own words are known now. The old connection goes on hearing until the new one is there. */
  learn(terms: string[]) { this.terms = terms; this.connect(true); }
  /** They speak another language from now on. */
  speak(lang: string) { if (lang === this.lang) return; this.lang = lang; this.connect(true); }
  close() {
    this.over = true; clearInterval(this.beat); clearTimeout(this.next);
    for (const w of [...this.trying, ...(this.live ? [this.live] : [])]) this.drop(w);
    this.live = null; this.trying.clear();
  }
  private drop(w: WebSocket) { w.removeAllListeners(); w.on('error', () => {}); if (w.readyState === WebSocket.OPEN) { try { w.send('{"event":"end"}'); } catch { /* it is gone */ } w.close(); setTimeout(() => w.terminate(), 2000).unref?.(); } else w.terminate(); }
  private connect(fresh = false) {
    if (this.over || this.trying.size >= LINK.tries) return;
    clearTimeout(this.next);
    const w = this.dial(this.lang, this.terms), terms = this.terms, lang = this.lang;
    this.trying.add(w);
    this.next = setTimeout(() => this.connect(fresh), LINK.again);
    const lost = () => {
      this.trying.delete(w);
      if (this.over) return;
      if (this.live === w) { this.live = null; this.since = Date.now(); }
      if (!this.live && !this.trying.size) { clearTimeout(this.next); this.next = setTimeout(() => this.connect(), Math.min(4000, 250 * 2 ** this.fails++)); }
    };
    w.on('error', (e) => { console.error('listening:', e.message); });
    w.on('close', lost);
    w.on('pong', () => { if (this.live === w) this.alive(); });
    w.on('message', (d) => {
      let m: any; try { m = JSON.parse(d.toString()); } catch { return; }
      if (m.event === 'session.begin' && this.live !== w && this.trying.has(w)) return this.take(w, terms, lang);
      if (this.live !== w) return;
      this.alive();
      if (m.event === 'transcript.final') { this.open = false; this.trim(); }
      if (m.event !== 'pong') this.tell(m);
    });
  }
  private take(w: WebSocket, terms: string[], lang: string) {
    // Words for this lesson came in while it was connecting, so it is already out of date.
    if ((terms !== this.terms || lang !== this.lang) && this.live) { this.trying.delete(w); this.drop(w); return; }
    const old = this.live, mid = this.open || !old;
    clearTimeout(this.next); this.trying.delete(w); this.trying.forEach((x) => this.drop(x)); this.trying.clear();
    if (old) this.drop(old);
    this.live = w; this.fails = 0;
    // A sentence that was under way is heard again from its start.
    const again = mid ? this.kept : this.kept.slice(-5);
    for (const b of again) { w.send(b); this.sent += b.length; }
    this.alive(); this.tell({ event: 'session.begin' });
  }
  private trim() { while (this.size > SECOND / 2) this.size -= this.kept.shift()!.length; }
  private alive() { this.heardAt = Date.now(); if (this.slow) { this.slow = false; this.tell({ event: 'link', slow: false }); } }
  private check() {
    const quiet = Date.now() - (this.live ? this.heardAt : this.since);
    if (quiet > LINK.slow && !this.slow) { this.slow = true; this.tell({ event: 'link', slow: true }); }
    if (!this.live) return;
    if (quiet > LINK.dead && !this.trying.size) this.connect();
    if (this.live.readyState === WebSocket.OPEN) this.live.ping();
  }
}

function bridge(browser: WebSocket, url: URL, dial?: Dial) {
  const tell = (m: object) => { if (browser.readyState === WebSocket.OPEN) browser.send(JSON.stringify(m)); };
  try { guard(0.02); } catch (e) { tell({ event: 'error', message: (e as Error).message, fatal: true }); browser.close(); return; }
  const words = (x: unknown) => { try { const t = JSON.parse(String(x || '[]')); return Array.isArray(t) ? t.map((w) => String(w).slice(0, 60)) : []; } catch { return []; } };
  const tongue = (x: string) => { try { const id = JSON.parse(x)?.lang; return LANGUAGES.find((l) => l.id === id)?.id; } catch { return undefined; } };
  const ear = new Ear(url.searchParams.get('lang') ?? '', words(url.searchParams.get('terms')), tell, dial);
  const from = payer();
  let billed = false;
  const end = () => { ear.close(); if (!billed) { billed = true; record('sarvam:listen', { inr: (ear.sent / SECOND / 60) * 0.49 }, from); } browser.close(); };
  browser.on('message', (data, binary) => { if (binary) ear.hear(data as Buffer); else { const to = tongue(data.toString()); if (to) return ear.speak(to); const t = words(data.toString()); if (t.length) ear.learn(t); } });
  browser.on('close', end);
  browser.on('error', end);
}
