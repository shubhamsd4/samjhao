import { randomBytes } from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { split } from '../server/sarvam.ts';

const pdf = async (n: number) => { const d = await PDFDocument.create(); for (let i = 0; i < n; i++) d.addPage([200, 200 + i]); return d.save(); };

describe('cutting a PDF into parts', { timeout: 30_000 }, () => {
  it('sends a short one whole', async () => { expect(await split(await pdf(3), 40)).toEqual({ total: 3, parts: [{ from: 0, bytes: null }] }); });

  it('cuts a long one, and leaves out what is over the limit', async () => {
    const r = await split(await pdf(50), 40), counts = await Promise.all(r.parts.map(async (p) => (await PDFDocument.load(p.bytes!)).getPages().map((x) => x.getHeight() - 200)));
    expect(r.total).toBe(50);
    expect(counts.flat()).toEqual(Array.from({ length: 40 }, (_, i) => i));
    expect(r.parts.map((p) => p.from)).toEqual(counts.map((_, i) => counts.slice(0, i).flat().length));
  });

  it('gives up on a damaged one without holding anyone up, and reads the next', async () => {
    const bad = Buffer.concat([Buffer.from('%PDF-1.4\n'), randomBytes(4_000_000)]);
    let ticks = 0; const beat = setInterval(() => ticks++, 20), next = split(bad, 40, 1200).catch((e) => e), good = split(await pdf(1), 40);
    expect(await next).toBeInstanceOf(Error); clearInterval(beat);
    expect(ticks).toBeGreaterThan(30);
    expect((await good).total).toBe(1);
  });
});
