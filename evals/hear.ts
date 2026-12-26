/** Real recorded speech through connections that are slow to open, freeze, drop or are thin. Is every sentence still heard, once? `npx tsx evals/hear.ts [kind]` */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';
import { listen, listenUrl } from '../server/listen.ts';
import { sarvamKey } from '../server/sarvam.ts';

const SAID: [file: number, want: RegExp][] = [[1, /sama?jh.*phir/i], [2, /ruk/i], [3, /number/i], [4, /ha+n|han/i]];
const pcm = (n: number) => { const b = fs.readFileSync(path.join(import.meta.dirname, `fixtures/speech/${n}.wav`)); return b.subarray(b.indexOf('data') + 8); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Kind = 'good' | 'slow to open' | 'freezes' | 'drops' | 'thin';
async function run(kind: Kind, port: number) {
  let calls = 0;
  // Stands between our server and Sarvam and spoils the connection.
  const mid = new WebSocketServer({ port: port + 1, verifyClient: (_i: unknown, yes: (ok: boolean) => void) => { const n = ++calls; if (kind === 'slow to open' && n === 1) return; setTimeout(() => yes(true), kind === 'slow to open' ? 5000 : 0); } });
  mid.on('connection', (a) => {
    const n = calls, b = new WebSocket(listenUrl('hinglish', []), { headers: { 'api-subscription-key': sarvamKey() } }), wait: Buffer[] = []; let stuck = false, free = 0;
    a.on('message', (d, bin) => { if (stuck) return; const at = kind === 'thin' ? (free = Math.max(free, Date.now()) + ((d as Buffer).length / 18_000) * 1000) - Date.now() : 0; setTimeout(() => { if (b.readyState === 1) b.send(d as Buffer, { binary: bin }); else wait.push(d as Buffer); }, at); });
    b.on('open', () => wait.splice(0).forEach((d) => b.send(d))); b.on('message', (d) => { if (!stuck) a.send(d.toString()); }); a.on('close', () => b.close()); b.on('close', () => a.close()); b.on('error', () => a.close());
    if (n === 1 && kind === 'freezes') setTimeout(() => { stuck = true; (a as any)._socket.pause(); }, 4500);
    if (n === 1 && kind === 'drops') setTimeout(() => a.terminate(), 4500);
  });
  const server = http.createServer(); listen(server, () => new WebSocket(`ws://localhost:${port + 1}`)); await new Promise<void>((r) => server.listen(port, r));
  const ws = new WebSocket(`ws://localhost:${port}/api/listen?lang=hinglish`), heard: { at: number; text: string }[] = []; let slow = 0; const t0 = Date.now();
  ws.on('message', (d) => { const m = JSON.parse(d.toString()); if (m.event === 'transcript.final' && m.text) heard.push({ at: Date.now() - t0, text: m.text }); if (m.event === 'link' && m.slow) slow++; });
  await new Promise((r) => ws.on('open', r));
  const ends: number[] = []; let n = 32000 * 3; const parts = [Buffer.alloc(n)];
  for (const [f] of SAID) { const p = Buffer.from(pcm(f)); parts.push(p); n += p.length; ends.push(n / 32); parts.push(Buffer.alloc(32000 * 3)); n += 96000; }
  const all = Buffer.concat(parts), from = Date.now(); for (let i = 0; i < all.length - 1; i += 2) all.writeInt16LE(Math.max(-32768, Math.min(32767, all.readInt16LE(i) * 0.5 + (Math.random() - 0.5) * 120)), i);
  for (let i = 0; i * 3200 < all.length; i++) { const w = from + i * 100 - Date.now(); if (w > 0) await rest(w); ws.send(all.subarray(i * 3200, (i + 1) * 3200)); }
  await rest(9000); ws.close(); server.close(); mid.close(); mid.clients.forEach((c) => c.terminate());
  const got = SAID.map(([, want], i) => { const h = heard.filter((x) => want.test(x.text)); return h.length === 1 ? `${((h[0].at - ends[i]) / 1000).toFixed(1)}s` : h.length ? `${h.length} times` : 'LOST'; });
  const fine = got.every((g) => /s$/.test(g) && !/times/.test(g));
  console.log(`${fine ? 'ok  ' : 'FAIL'} ${kind}: heard after ${got.join(', ')}; ${calls} connections, said it was slow ${slow} times${fine ? '' : `\n     ${heard.map((h) => h.text).join(' | ')}`}`);
  return fine;
}
const kinds = (['good', 'slow to open', 'freezes', 'drops', 'thin'] as Kind[]).filter((k) => !process.argv[2] || k === process.argv[2]);
const ok = await Promise.all(kinds.map((k, i) => run(k, 3410 + i * 10)));
console.log(ok.every(Boolean) ? 'All heard' : 'SOMETHING WAS LOST'); process.exit(ok.every(Boolean) ? 0 : 1);
