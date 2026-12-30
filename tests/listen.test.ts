/** What was said is still heard when the connection to Sarvam is slow, stuck or gone. */
import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Ear, LINK, mulaw } from '../server/listen.ts';

class Line extends EventEmitter {
  readyState = 0; got: Buffer[] = []; answers = true; gone = false;
  begin() { this.readyState = 1; this.emit('message', '{"event":"session.begin"}'); }
  says(m: object) { this.emit('message', JSON.stringify(m)); }
  send(b: Buffer | string) { if (typeof b !== 'string') this.got.push(b); }
  ping() { if (this.answers) this.emit('pong'); }
  close() { this.gone = true; } terminate() { this.gone = true; }
  get first() { return this.got.map((b) => b[0]); }
}
const sound = (level: number) => { const b = Buffer.alloc(3200); for (let i = 0; i < 1600; i++) b.writeInt16LE(level, i * 2); return b; }, code = (l: number) => mulaw(sound(l))[0];
let lines: Line[], told: any[], ear: Ear;
beforeEach(() => { vi.useFakeTimers(); lines = []; told = []; ear = new Ear('hinglish', [], (m) => told.push(m), (() => { const l = new Line(); lines.push(l); return l; }) as never); });
afterEach(() => { ear.close(); vi.useRealTimers(); });
const say = async (levels: number[]) => { for (const l of levels) { ear.hear(sound(l)); await vi.advanceTimersByTimeAsync(100); } };

it('halves the data and keeps the sound', () => { expect(mulaw(sound(5000))).toHaveLength(1600); expect(code(0)).toBe(0xff); expect(code(-32000)).toBeLessThan(0x10); });
it('keeps fifteen seconds of speech while it connects, and tries a second connection meanwhile', async () => {
  await say(Array(150).fill(4000)); expect(lines.length).toBe(LINK.tries); expect(told).toContainEqual({ event: 'link', slow: true });
  lines[1].begin(); expect(lines[1].got).toHaveLength(150); expect(lines[0].gone && lines[2].gone).toBe(true); expect(told.slice(-2)).toEqual([{ event: 'link', slow: false }, { event: 'session.begin' }]);
});
it('hears the sentence again on a new connection when the old one is stuck', async () => {
  lines[0].begin(); await say(Array(20).fill(0)); lines[0].answers = false; await say(Array(80).fill(4000)); expect(lines).toHaveLength(2);
  lines[1].begin(); expect(lines[1].first.filter((x) => x === code(4000))).toHaveLength(80); lines[0].says({ event: 'transcript.final', text: 'OLD' }); expect(told.some((m) => m.text === 'OLD')).toBe(false);
});
it('does not hear a finished sentence twice', async () => {
  lines[0].begin(); await say(Array(20).fill(4000)); lines[0].says({ event: 'transcript.final', text: 'ONE' }); await say(Array(20).fill(0)); lines[0].emit('close'); await vi.advanceTimersByTimeAsync(300);
  lines[1].begin(); expect(lines[1].first).not.toContain(code(4000));
});
it('goes on hearing while it learns the words of the lesson', async () => {
  lines[0].begin(); ear.learn(['Snell']); await say(Array(10).fill(4000)); expect(lines[0].got).toHaveLength(10); lines[1].begin(); expect(lines[1].got).toHaveLength(10); expect(lines[0].gone).toBe(true);
});
it('goes on hearing while it turns to another language, and does so only once', async () => {
  const asked: string[] = []; ear.close(); lines = []; ear = new Ear('hinglish', ['Snell'], (m) => told.push(m), ((lang: string) => { asked.push(lang); const l = new Line(); lines.push(l); return l; }) as never);
  lines[0].begin(); ear.speak('ta'); ear.speak('ta'); await say(Array(10).fill(4000)); expect(lines[0].got).toHaveLength(10);
  lines.at(-1)!.begin(); expect(lines.at(-1)!.got).toHaveLength(10); expect(lines[0].gone).toBe(true); expect(asked).toEqual(['hinglish', 'ta']);
});
