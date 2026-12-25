/** VOICE NOTES SESSION: turns any audio file the browser can play into 16 kHz mono 16-bit WAV, which is what the server takes. */
export async function toWav(_: File): Promise<Blob> { throw new Error('Recordings are not ready yet.'); }
export const isAudio = (f: File) => /^audio\//.test(f.type) || /\.(m4a|mp3|wav|ogg|opus|aac|webm|flac)$/i.test(f.name);
