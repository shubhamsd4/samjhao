/** Makes a recording of a learner talking to the tutor, with gaps: npx tsx e2e/recording.ts out.wav 8 "question" 12 "ruko" ... */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { speech } from '../server/sarvam.ts';
const [out, ...rest] = process.argv.slice(2), parts: Buffer[] = [];
for (const r of rest) {
  if (/^[\d.]+$/.test(r)) { parts.push(Buffer.alloc(Math.round(Number(r) * 16000) * 2)); continue; }
  fs.writeFileSync(out + '.mp3', await speech(r, 'hinglish'));
  parts.push(execFileSync('ffmpeg', ['-loglevel', 'error', '-i', out + '.mp3', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], { maxBuffer: 1e8 }));
}
const b = Buffer.concat(parts), h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + b.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(16000, 24); h.writeUInt32LE(32000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(b.length, 40);
fs.writeFileSync(out, Buffer.concat([h, b])); fs.unlinkSync(out + '.mp3'); console.log(out, (b.length / 32000).toFixed(1) + 's');
