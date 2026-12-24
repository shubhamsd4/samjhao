import type { Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { sarvamKey } from './sarvam.ts';
import { guard, record } from './budget.ts';
import { language } from '../shared/languages.ts';

export function listenUrl(lang: string, terms: string[]): string {
  const l = language(lang);
  const q = new URLSearchParams({
    model: 'saaras:v4', language_code: l.stt, mode: l.sttMode, stream_type: 'fast', sample_rate: '16000',
    silence_duration_ms: '800', min_speech_duration_ms: '150',
  });
  if (terms.length) q.set('keyterms', JSON.stringify(terms.slice(0, 50)));
  return `wss://api.sarvam.ai/speech-to-text-realtime/ws?${q}`;
}

/** Passes the microphone on to Sarvam, so the key never reaches the browser. */
export function listen(server: Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname !== '/api/listen') return; // Vite's own socket
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) { socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, (ws) => bridge(ws, url));
  });
}

function bridge(browser: WebSocket, url: URL) {
  const tell = (m: object) => { if (browser.readyState === WebSocket.OPEN) browser.send(JSON.stringify(m)); };
  try { guard(0.02); } catch (e) { tell({ event: 'error', message: (e as Error).message, fatal: true }); browser.close(); return; }
  let terms: string[] = [];
  try { const t = JSON.parse(url.searchParams.get('terms') || '[]'); if (Array.isArray(t)) terms = t.map((x) => String(x).slice(0, 60)); } catch { /* optional */ }
  const sarvam = new WebSocket(listenUrl(url.searchParams.get('lang') ?? '', terms), { headers: { 'api-subscription-key': sarvamKey() } });
  const early: Buffer[] = [];
  let bytes = 0, billed = false;
  const ping = setInterval(() => { if (sarvam.readyState === WebSocket.OPEN) sarvam.send('{"event":"ping"}'); }, 20_000);
  const end = () => {
    clearInterval(ping);
    if (!billed) { billed = true; record('sarvam:listen', { inr: (bytes / 32000 / 60) * 0.49 }); }
    if (sarvam.readyState === WebSocket.OPEN) sarvam.send('{"event":"end"}');
    if (sarvam.readyState <= WebSocket.OPEN) sarvam.close();
    browser.close();
  };
  browser.on('message', (data, binary) => {
    if (!binary) return;
    const pcm = data as Buffer;
    bytes += pcm.length;
    if (sarvam.readyState === WebSocket.OPEN) sarvam.send(pcm); else if (early.length < 50) early.push(pcm);
  });
  sarvam.on('open', () => { early.splice(0).forEach((b) => sarvam.send(b)); });
  sarvam.on('message', (data) => { if (browser.readyState === WebSocket.OPEN) browser.send(data.toString()); });
  sarvam.on('error', (e) => { console.error('listening:', e.message); tell({ event: 'error', message: 'Listening stopped.' }); });
  sarvam.on('close', end);
  browser.on('close', end);
  browser.on('error', end);
}
