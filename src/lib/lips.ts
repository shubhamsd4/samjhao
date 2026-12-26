import net from './lips.json' with { type: 'json' };
/** Which shape the mouth takes for the sound that is heard right now. It only needs the sound, so it works in every language and while a line is still being made. */
const BANDS = 17, LOW = 150, HIGH = 7800;
const mel = (f: number) => 2595 * Math.log10(1 + f / 700), hertz = (m: number) => 700 * (10 ** (m / 2595) - 1);
export const EDGES = Array.from({ length: BANDS + 1 }, (_, i) => hertz(mel(LOW) + ((mel(HIGH) - mel(LOW)) * i) / BANDS));

/** `db` is what an AnalyserNode gives without smoothing. The features are the shape of the sound, whatever its loudness, and how loud it is next to the loudest so far. */
export function bandsOf(db: ArrayLike<number>, rate: number, peak: number): { features: number[]; loud: number; peak: number } {
  const bin = rate / 2 / db.length, b: number[] = [];
  for (let k = 0; k < BANDS; k++) {
    let sum = 0, n = 0;
    for (let i = Math.max(1, Math.round(EDGES[k] / bin)); i <= Math.max(Math.round(EDGES[k] / bin), Math.round(EDGES[k + 1] / bin) - 1); i++) { sum += 10 ** (Math.max(-110, db[i]) / 10); n++; }
    b.push(Math.max(-90, 10 * Math.log10(sum / n + 1e-11)));
  }
  const loud = 10 * Math.log10(b.reduce((a, x) => a + 10 ** (x / 10), 0) / BANDS), top = Math.max(loud, peak - 0.02), mean = b.reduce((a, x) => a + x, 0) / BANDS;
  return { features: [...b.map((x) => (x - mean) / 10), (loud - top) / 10, (Math.max(...b.slice(11)) - Math.max(...b.slice(0, 6))) / 10], loud, peak: top };
}

/** A mouth: half its width, how far it is open, whether teeth show, whether the tongue is up, and whether the lips are pressed together. */
export interface Lips { w: number; o: number; t: number; l: number; m: number }
export const SHUT: Lips = { w: 26, o: 0, t: 0, l: 0, m: 0 };
export const SHAPES: Record<string, Lips> = {
  rest: SHUT, M: { w: 23, o: 0, t: 0, l: 0, m: 1 }, A: { w: 29, o: 1, t: 0.7, l: 0, m: 0 }, N: { w: 27, o: 0.4, t: 0.7, l: 0, m: 0 }, E: { w: 35, o: 0.42, t: 1, l: 0, m: 0 },
  O: { w: 17, o: 0.74, t: 0, l: 0, m: 0 }, U: { w: 11, o: 0.36, t: 0, l: 0, m: 0 }, F: { w: 24, o: 0.17, t: 1, l: 0, m: 0 }, L: { w: 26, o: 0.46, t: 0.8, l: 1, m: 0 }, S: { w: 30, o: 0.2, t: 1, l: 0, m: 0 },
};
const KEYS = Object.keys(SHUT) as (keyof Lips)[];
export const mixed = (parts: [Lips, number][]): Lips => Object.fromEntries(KEYS.map((k) => [k, parts.reduce((a, [x, n]) => a + x[k] * n, 0)])) as unknown as Lips;

/** How likely each shape is for this moment of sound. The numbers were learnt from Samjhao's own voices: see evals/lips.ts. */
export function heardAs(features: number[]): number[] {
  const x = features.map((f, i) => (f - net.mean[i]) / net.spread[i]), layer = (rows: number[][], v: number[]) => rows.map((r) => v.reduce((a, y, i) => a + y * r[i], r[v.length]));
  const out = layer(net.two, layer(net.one, x).map(Math.tanh)), top = Math.max(...out), e = out.map((y) => Math.exp(y - top)), all = e.reduce((a, y) => a + y, 0);
  return e.map((y) => y / all);
}
export const NAMES = net.shapes;
