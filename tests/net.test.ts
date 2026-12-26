/** On a bad connection the lesson says so, waits, and goes on by itself. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { both } from '../server/lookup.ts';
import { unreached, Watch, type Net } from '../server/net.ts';
import { lessonOf, start, tick, upTo } from './fake.ts';

beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
it('says there is no internet after two misses, and takes it back at the first good answer', async () => {
  let up = true; const w = new Watch(async () => { if (!up) throw new Error('fetch failed'); }), told: Net[] = [], stop = w.follow((n) => told.push(n));
  await tick(10_000); expect(told).toEqual(['ok']); up = false; await tick(2500); expect(told).toEqual(['ok']); await tick(1500); expect(told).toEqual(['ok', 'down']); up = true; await tick(1100); expect(told).toEqual(['ok', 'down', 'ok']);
  stop(); up = false; await tick(60_000); expect(told).toHaveLength(3);
});
it('says it is slow only when that lasts', async () => {
  let ms = 2000; const w = new Watch(() => new Promise((r) => setTimeout(r, ms))), told: Net[] = []; w.follow((n) => told.push(n)); await tick(2100); expect(told).toEqual(['ok']); await tick(3100); expect(told).toEqual(['ok', 'slow']); ms = 100; await tick(1200); expect(told.at(-1)).toBe('ok');
});
it('waits for the way to be open, but not for ever', async () => {
  let up = false; const w = new Watch(async () => { if (!up) throw new Error('x'); }), got: string[] = []; void w.open(60_000).then(() => got.push('a')); await tick(8000); expect(got).toEqual([]); up = true; await tick(2500); expect(got).toEqual(['a']);
  up = false; void w.open(20_000).then(() => got.push('b')); await tick(19_000); expect(got).toHaveLength(1); await tick(1100); expect(got).toHaveLength(2);
});
it('knows a request that never got through', () => { expect(unreached(Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } }))).toBe(true); expect(unreached(new Error('Connection to api.anthropic.com failed: ENOTFOUND'))).toBe(true); expect(unreached(new Error('Sarvam answered 400'))).toBe(false); });
it('asks another name server when the usual one fails or hangs', async () => {
  const other = (_h: string, cb: (e: null, ips: string[]) => void) => cb(null, ['9.9.9.9']), get = (usual: any) => new Promise((r) => both(usual, other)('a.b', { all: true }, (_e, a) => r(a)));
  expect(await get((_h: string, _o: object, cb: any) => cb(new Error('ENOTFOUND')))).toEqual([{ address: '9.9.9.9', family: 4 }]); const x = get(() => {}); await tick(1300); expect(await x).toEqual([{ address: '9.9.9.9', family: 4 }]);
});
it('the lesson stops without internet, asks nobody anything, and then says the lost line', async () => {
  const x = start(lessonOf(2)); await upTo(() => x.voice.said.includes('i1 line 1'), 'first line'); let lost = 0; const play = x.voice.play.bind(x.voice);
  x.voice.play = (async (...a: Parameters<typeof play>) => { if (x.t.state.net === 'down') { lost++; throw new Error('no sound'); } return play(...a); }) as typeof play;
  x.t.setNet('down'); await tick(3000); const n = x.voice.said.length; await tick(120_000); expect(x.voice.said).toHaveLength(n); expect(lost).toBeLessThan(2);
  x.t.setNet('ok'); await tick(3000); expect(x.voice.said.length).toBeGreaterThan(n); expect(x.voice.said[n]).toBe('i1 line 2'); x.t.close();
});
