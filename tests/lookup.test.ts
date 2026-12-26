import { expect, it, vi } from 'vitest';
import { remembering } from '../server/lookup.ts';

const gone = Object.assign(new Error('gone'), { code: 'ENOTFOUND' });
const get = (l: ReturnType<typeof remembering>, host = 'a.b') => new Promise<string>((y, n) => l(host, { all: true }, (e, a) => (e ? n(e) : y(String(a)))));
it('goes on with the address it knows when the lookup fails', async () => {
  let up = true, asked = 0, now = 0; const l = remembering((_h, _o, cb) => { asked++; up ? cb(null, '1.2.3.4', 4) : cb(gone, ''); }, () => now);
  expect(await get(l)).toBe('1.2.3.4'); expect(await get(l)).toBe('1.2.3.4'); expect(asked).toBe(1);
  up = false; now = 120_000; expect(await get(l)).toBe('1.2.3.4'); expect(asked).toBe(2); expect(await get(l)).toBe('1.2.3.4');
});
it('tries a few times when nothing is known, and then says so', async () => {
  vi.useFakeTimers(); let n = 0; const l = remembering((_h, _o, cb) => { n++; n < 3 ? cb(gone, '') : cb(null, '5.6.7.8', 4); }); const x = get(l); await vi.advanceTimersByTimeAsync(2000); expect(await x).toBe('5.6.7.8');
  const no = remembering((_h, _o, cb) => cb(gone, '')), y = expect(get(no)).rejects.toThrow('gone'); await vi.advanceTimersByTimeAsync(5000); await y; vi.useRealTimers();
});
