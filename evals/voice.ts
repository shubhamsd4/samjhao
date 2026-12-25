/** Speaks a line in each language, plays it into the microphone channel, and checks what comes back. Needs the app running. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';
import { LANGUAGES, type Lang } from '../shared/languages.ts';
import { command } from '../shared/commands.ts';
import { cues } from '../server/cues.ts';
import { speech } from '../server/sarvam.ts';
import { suite, fixture } from './lib.ts';

const URL_ = process.env.APP ?? 'ws://localhost:3210';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'samjhao-'));
let n = 0;
async function pcm(text: string, lang: Lang, noise = 0): Promise<Buffer> {
  const at = path.join(tmp, `${n++}`); fs.writeFileSync(at + '.mp3', await speech(text, lang));
  const mix = noise ? ['-f', 'lavfi', '-i', `anoisesrc=color=pink:amplitude=${noise}:duration=20`, '-filter_complex', 'amix=inputs=2:duration=first:normalize=0'] : [];
  execFileSync('ffmpeg', ['-loglevel', 'error', '-i', at + '.mp3', ...mix, '-ac', '1', '-ar', '16000', '-f', 's16le', at + '.pcm']);
  return fs.readFileSync(at + '.pcm');
}
interface Heard { text: string; start: number; partial: number; final: number }
/** Sends audio at the speed it would be spoken, with quiet after it. */
function hear(audio: Buffer, lang: Lang): Promise<Heard> {
  return new Promise((ok, no) => {
    const ws = new WebSocket(`${URL_}/api/listen?lang=${lang}&terms=${encodeURIComponent('["refractive index","prism"]')}`), all = Buffer.concat([Buffer.alloc(9600), audio, Buffer.alloc(80000)]);
    const h: Heard = { text: '', start: 0, partial: 0, final: 0 }; let t0 = 0, tick: NodeJS.Timeout, i = 0;
    const end = (e?: Error) => { clearInterval(tick); clearTimeout(limit); ws.close(); e ? no(e) : ok(h); };
    const limit = setTimeout(() => (h.text ? end() : end(new Error('nothing heard'))), 25_000);
    ws.on('error', end);
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString()), now = Date.now() - t0 - 300;
      if (m.event === 'session.begin') { t0 = Date.now(); tick = setInterval(() => { const due = Math.floor((Date.now() - t0) / 100) + 1; for (; i < due; i++) { const c = all.subarray(i * 3200, (i + 1) * 3200); if (c.length) ws.send(c); else { clearInterval(tick); setTimeout(end, 1200); return; } } }, 50); }
      if (m.event === 'vad.speech_start') h.start ||= now;
      if (m.event === 'transcript.partial' && m.text) h.partial ||= now;
      if (m.event === 'transcript.final' && m.text) { h.text = `${h.text} ${m.text}`.trim(); h.final = now - audio.length / 32; }
      if (m.event === 'error') end(new Error(m.message));
    });
  });
}
const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
/** How alike two texts are, from 0 to 1, by the pairs of letters they share. */
function alike(a: string, b: string) { const g = (s: string) => { const m = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) ?? 0) + 1); return m; }; const x = g(letters(a)), y = g(letters(b)); let same = 0; for (const [k, v] of x) same += Math.min(v, y.get(k) ?? 0); const size = (m: Map<string, number>) => [...m.values()].reduce((p, c) => p + c, 0); return (2 * same) / Math.max(1, size(x) + size(y)); }

const SCRIPT: Record<string, RegExp> = { Devanagari: /[\u0900-\u097f]/, Latin: /[a-z]/i, Bengali: /[\u0980-\u09ff]/, Tamil: /[\u0b80-\u0bff]/, Telugu: /[\u0c00-\u0c7f]/, Gujarati: /[\u0a80-\u0aff]/, Kannada: /[\u0c80-\u0cff]/, Malayalam: /[\u0d00-\u0d7f]/, Gurmukhi: /[\u0a00-\u0a7f]/, Oriya: /[\u0b00-\u0b7f]/ };
const starts: number[] = [], partials: number[] = [], finals: number[] = [];
const note = (h: Heard) => { starts.push(h.start); partials.push(h.partial); finals.push(h.final); };

await suite('short lines in every language', 1, LANGUAGES.map((l) => ({ name: l.id, run: async () => { const p = await cues({ ...fixture('light'), lang: l.id }, ['again', 'more', 'next', 'quiz1'], { step: 1, next: 2 }); const bad = Object.entries(p).filter(([, x]) => !x.say.trim() || !SCRIPT[l.script].test(x.say)); return bad.length ? `wrong script or empty: ${bad.map(([k, x]) => `${k}=${x.say}`).join('; ')}` : null; } })), 4);
await suite('speak and hear in every language', 0.9, LANGUAGES.map((l) => ({ name: l.id, run: async () => {
  const p = (await cues({ ...fixture('light'), lang: l.id }, ['again'], { step: 1 })).again!, h = await hear(await pcm(p.say, l.id), l.id); note(h);
  const like = Math.max(alike(h.text, p.say), alike(h.text, p.caption)); return like < 0.6 ? `said "${p.say}", heard "${h.text}" (${like.toFixed(2)})` : null;
} })), 6);
const CMDS: [string, Lang, string][] = [['रुको', 'hinglish', 'stop'], ['एक मिनट', 'hinglish', 'stop'], ['आगे बढ़ो', 'hinglish', 'next'], ['फिर से बोलो', 'hinglish', 'repeat'], ['असली page दिखाओ', 'hinglish', 'page'], ['Wait.', 'en', 'stop'], ['Go on.', 'en', 'go'], ['रुको', 'hi', 'stop']];
await suite('spoken commands', 0.85, CMDS.map(([say, lang, want]) => ({ name: `${lang}: ${say}`, run: async () => { const h = await hear(await pcm(say, lang), lang); note(h); return command(h.text) === want ? null : `heard "${h.text}", understood ${command(h.text)}`; } })), 4);
await suite('a question in a noisy room', 1, [0.02, 0.06].map((a) => ({ name: `noise ${a}`, run: async () => { const h = await hear(await pcm('Glass में light की speed कितनी होती है?', 'hinglish', a), 'hinglish'); return /glass/i.test(h.text) && /speed/i.test(h.text) ? null : `heard "${h.text}"`; } })));
const mid = (x: number[]) => x.sort((a, b) => a - b)[x.length >> 1];
console.log(`\nSpeech noticed ${mid(starts)} ms after it starts, first words ${mid(partials)} ms, full sentence ${mid(finals)} ms after it ends`);
process.exit();
