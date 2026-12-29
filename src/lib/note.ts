import { api } from './api.ts';
import { fill, type Screen } from './words.ts';
import type { Source } from '../../shared/types.ts';

export const RATE = 16000, SHORTEST = 5, LONGEST = 10 * 60;
/** Up to this many seconds are taken as something said to the chat box, and written down. Anything longer is a voice note. */
export const SAID = 28;
const NOTHING = 'Nothing can be heard in that recording. Check your microphone and try again.';
const MAX_BYTES = 150 * 1024 * 1024;
export const isAudio = (f: File) => /^audio\//.test(f.type) || /\.(m4a|mp3|wav|ogg|opus|aac|webm|flac)$/i.test(f.name);

/** Says what is wrong with a recording of this many seconds, if anything. */
export const lengthProblem = (seconds: number) => (seconds < SHORTEST ? 'That recording is too short. It needs at least 5 seconds.' : seconds > LONGEST ? 'That recording is too long. It can be up to 10 minutes.' : '');

/** A microphone that is off or broken gives a recording with next to nothing in it. */
export const isSilent = (channels: Float32Array[]) => channels.every((c) => c.every((x) => Math.abs(x) < 0.01));

/** Joins the channels into one and writes a 16-bit WAV file. */
export function wavFile(channels: Float32Array[], rate = RATE): ArrayBuffer {
  const n = channels[0].length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
  const word = (at: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  word(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    let x = 0;
    for (const c of channels) x += c[i];
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x / channels.length)) * 32767, true);
  }
  return b;
}
export const wavSeconds = (wav: Blob) => (wav.size - 44) / 2 / RATE;

/** The length written in the file, so that a very long one is refused before it is unpacked. Some recordings don't have it. */
const writtenLength = (f: File) => new Promise<number>((done) => {
  const a = new Audio(), url = URL.createObjectURL(f), end = (n: number) => { clearTimeout(late); URL.revokeObjectURL(url); done(n); };
  const late = setTimeout(() => end(NaN), 3000);
  a.preload = 'metadata'; a.onloadedmetadata = () => end(a.duration); a.onerror = () => end(NaN); a.src = url;
});

/** The sound in a file, unless there is nothing to hear in it. */
async function unpack(f: File, wrong: (seconds: number) => string): Promise<[Float32Array[], number]> {
  let sound: AudioBuffer;
  // Decoding in a 16 kHz context also changes the sound to 16 kHz.
  try { sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await f.arrayBuffer()); } catch { throw new Error('That recording can’t be read. Try an MP3, M4A or WAV file.'); }
  const why = wrong(sound.duration);
  if (why) throw new Error(why);
  const channels = Array.from({ length: sound.numberOfChannels }, (_, i) => sound.getChannelData(i));
  if (isSilent(channels)) throw new Error(NOTHING);
  return [channels, sound.sampleRate];
}

/** Turns any audio file the browser can play into 16 kHz mono 16-bit WAV, which is what the server takes. */
export async function toWav(f: File): Promise<Blob> {
  const written = await writtenLength(f);
  if (f.size > MAX_BYTES || (Number.isFinite(written) && written > LONGEST)) throw new Error(lengthProblem(Infinity));
  return new Blob([wavFile(...await unpack(f, lengthProblem))], { type: 'audio/wav' });
}

/** What was said to the chat box, as text. It is sent as it was recorded, which is small enough for slow internet. Silence isn't sent, because words are sometimes made up for it. */
export async function written(f: File, lang: string): Promise<string> {
  if (!f.size) throw new Error(NOTHING);
  await unpack(f, () => '');
  const text = await api.dictate(f, lang).catch((e) => { if (e instanceof TypeError || e.name === 'TimeoutError') return api.dictate(f, lang); throw e; });
  if (!text) throw new Error(NOTHING);
  return text;
}

/** "Nani’s 5-minute voice note". The invisible mark keeps "5-minute" on one line. */
export function noteName(s: Source, t: Screen): string {
  const sec = Math.round(s.moments.at(-1)?.end ?? 0);
  return fill((sec < 60 ? t.noteNameShort : t.noteName).replace('{n}-', '{n}-\u2060'), { name: s.name, n: sec < 60 ? sec : Math.round(sec / 60) });
}
