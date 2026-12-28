import { expect, it, vi } from 'vitest';
import { soonest } from '../server/sarvam.ts';
const after = <T>(ms: number, x: T, bad = false) => new Promise<T>((ok, no) => setTimeout(() => (bad ? no(x) : ok(x)), ms));
it('asks once when the answer comes in time', async () => { const ask = vi.fn(() => after(5, 'a')); expect(await soonest(ask, 60)).toBe('a'); await after(80, 0); expect(ask).toHaveBeenCalledTimes(1); });
it('asks a second time when the first is slow, and takes whichever comes first', async () => { let n = 0; expect(await soonest(() => (n++ ? after(5, 'second') : after(300, 'first')), 20)).toBe('second'); n = 0; expect(await soonest(() => (n++ ? after(300, 'second') : after(40, 'first')), 20)).toBe('first'); });
it('asks again at once when the first fails, and fails only when both do', async () => { let n = 0; expect(await soonest(() => (n++ ? after(5, 'b') : after(5, 'x', true)), 1000)).toBe('b'); const ask = vi.fn(() => after(5, 'x', true)); await expect(soonest(ask, 1000)).rejects.toBe('x'); expect(ask).toHaveBeenCalledTimes(2); });
it('still waits for the other when one of two fails', async () => { let n = 0; expect(await soonest(() => (n++ ? after(5, 'x', true) : after(80, 'first')), 20)).toBe('first'); });
