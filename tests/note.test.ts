import { describe, expect, it } from 'vitest';
import { cutAtQuiet, timed, wav } from '../server/sarvam.ts';
import { SCREEN } from '../src/lib/words.ts';
import { isAudio, isSilent, lengthProblem, noteName, wavFile } from '../src/lib/note.ts';
import type { Source } from '../shared/types.ts';

const RATE = 16000;
/** Loud everywhere, except for a third of a second of silence at each given second. */
const speechWith = (seconds: number, quiet: number[]) => {
  const pcm = new Int16Array(Math.round(seconds * RATE)).map((_, i) => (i % 2 ? 9000 : -9000));
  quiet.forEach((q) => pcm.fill(0, Math.round((q - 0.17) * RATE), Math.round((q + 0.17) * RATE)));
  return pcm;
};

describe('cutting a recording', () => {
  it.each([3, 28, 28.1, 30, 33, 56.05, 61, 300, 600])('keeps every moment of %s seconds, in parts of 28 seconds or less', (seconds) => {
    const pcm = speechWith(seconds, []), parts = cutAtQuiet(pcm);
    expect(parts[0][0]).toBe(0);
    expect(parts.at(-1)![1]).toBe(pcm.length);
    parts.forEach(([a, b], i) => { expect(b - a).toBeLessThanOrEqual(28 * RATE); expect(b).toBeGreaterThan(a); if (i) expect(a).toBe(parts[i - 1][1]); });
    // A part with almost nothing in it can't be recognised.
    if (seconds > 5) expect(Math.min(...parts.map(([a, b]) => b - a))).toBeGreaterThanOrEqual(4.9 * RATE);
  });
  it('cuts where the person pauses', () => {
    const cuts = cutAtQuiet(speechWith(70, [22, 45])).slice(0, -1).map(([, b]) => b / RATE);
    expect(cuts).toHaveLength(2);
    expect(Math.abs(cuts[0] - 22)).toBeLessThan(0.2);
    expect(Math.abs(cuts[1] - 45)).toBeLessThan(0.2);
  });
});

describe('WAV files', () => {
  const pcm = Int16Array.from([0, 16383, -16383, 32767, -32767]);
  const read = (b: Buffer) => ({ riff: b.toString('latin1', 0, 4), size: b.readUInt32LE(4), kind: b.toString('latin1', 8, 16), format: b.readUInt16LE(20), channels: b.readUInt16LE(22), rate: b.readUInt32LE(24), bytes: b.readUInt32LE(28), bits: b.readUInt16LE(34), data: b.toString('latin1', 36, 40), length: b.readUInt32LE(40) });
  const right = { riff: 'RIFF', size: 46, kind: 'WAVEfmt ', format: 1, channels: 1, rate: 16000, bytes: 32000, bits: 16, data: 'data', length: 10 };
  it('have the right header on the server', () => { const b = wav(pcm); expect(read(b)).toEqual(right); expect(b.length).toBe(54); expect(b.readInt16LE(46)).toBe(16383); });
  it('have the same header and sound in the browser', () => {
    const b = Buffer.from(wavFile([Float32Array.from([0, 0.5, -0.5, 1, -1])]));
    expect(read(b)).toEqual(right);
    expect(b.equals(wav(pcm))).toBe(true);
  });
  it('mix two channels into one, without going over the top', () => {
    const b = Buffer.from(wavFile([Float32Array.from([1, 2]), Float32Array.from([0, 2])]));
    expect([b.readInt16LE(44), b.readInt16LE(46)]).toEqual([16383, 32767]);
  });
});

describe('times', () => {
  it('run in order and fill the whole part, with no words lost', () => {
    const text = 'Take 1.5 cups of rice. Wash it twice! Soak it for 30 minutes. ' + 'Then stir it slowly on a low flame until it smells nice. '.repeat(6) + 'And serve', t = timed(text, 28, 56);
    expect(t.length).toBeGreaterThan(1);
    expect(t[0].start).toBe(28);
    expect(t.at(-1)!.end).toBeCloseTo(56, 5);
    t.forEach((m, i) => { expect(m.end).toBeGreaterThan(m.start); if (i) expect(m.start).toBe(t[i - 1].end); });
    expect(t.map((m) => m.text).join(' ')).toBe(text);
  });
  it('are empty when nothing was said', () => expect(timed('  ', 0, 20)).toEqual([]));
});

it('says why a recording can’t be used', () => {
  expect(lengthProblem(4.9)).toMatch(/too short/); expect(lengthProblem(601)).toMatch(/too long/);
  expect(lengthProblem(5)).toBe(''); expect(lengthProblem(600)).toBe('');
});
it('notices a recording with nothing in it', () => { expect(isSilent([new Float32Array(900).fill(0.002)])).toBe(true); expect(isSilent([new Float32Array(9), Float32Array.from([0, 0.2])])).toBe(false); });
it('knows an audio file by its type or its name', () => {
  expect([new File([], 'a', { type: 'audio/webm;codecs=opus' }), new File([], 'WhatsApp.opus'), new File([], 'notes.pdf', { type: 'application/pdf' })].map(isAudio)).toEqual([true, true, false]);
});
it('names the person and the length', () => {
  const s = (end: number): Source => ({ id: 's1', kind: 'voice', name: 'Nani', pages: [], moments: [{ id: 'm1', start: 0, end, text: 'x' }] });
  expect(noteName(s(298), SCREEN.en)).toBe('Nani’s 5-\u2060minute voice note'); expect(noteName(s(59.7), SCREEN.en)).toBe('Nani’s 1-\u2060minute voice note'); expect(noteName(s(41), SCREEN.en)).toBe('Nani’s 41-\u2060second voice note');
});
