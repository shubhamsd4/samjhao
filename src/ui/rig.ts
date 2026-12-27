import { SHUT, type Lips } from '../lib/lips.ts';

/** Every number that moves in a teacher's face. `brow` lifts both, `worry` lifts the inner ends, `skew` lifts one. `joy` is smiling eyes. `f` is what the hand does. */
export interface Pose { brow: number; worry: number; skew: number; lid: number; joy: number; gx: number; gy: number; smile: number; tilt: number; nod: number; hx: number; hy: number; ha: number; f: number; lips: Lips }
export type Mood = 'calm' | 'explaining' | 'telling' | 'watching' | 'asking' | 'listening' | 'thinking' | 'delighted' | 'encouraging' | 'puzzled' | 'amazed' | 'sip' | 'timing' | 'marking';
const REST: Omit<Pose, 'lips'> = { brow: 0, worry: 0, skew: 0, lid: 1, joy: 0, gx: 0, gy: 0, smile: 0.6, tilt: 0, nod: 0, hx: 186, hy: 560, ha: -90, f: 0 };
const POINT = 1, PALM = 2, CUP = 3, FIST = 4;
export const MOODS: Record<Mood, Partial<Omit<Pose, 'lips'>> & { mouth?: Partial<Lips> }> = {
  calm: {},
  explaining: { brow: 0.35, gx: 9, gy: -4, tilt: 5, smile: 0.55, hx: 268, hy: 168, ha: -28, f: POINT },
  telling: { brow: 0.25, tilt: 2, smile: 0.6, hx: 232, hy: 264, ha: -58, f: PALM },
  watching: { gx: 9, gy: -6, tilt: 5, smile: 0.5 },
  asking: { brow: 0.55, skew: 0.7, tilt: -5, smile: 0.4, hx: 232, hy: 232, ha: -62, f: PALM },
  listening: { brow: 0.4, tilt: 8, smile: 0.5, lid: 1.08, hx: 146, hy: 66, ha: -100, f: CUP },
  thinking: { brow: 0.1, skew: -0.8, gx: -10, gy: -10, tilt: -6, smile: 0.05, hx: 28, hy: 182, ha: -104, f: FIST, mouth: { w: 17 } },
  delighted: { brow: 0.7, joy: 1, smile: 1, tilt: 4, nod: -4, hx: 226, hy: 168, ha: -84, f: PALM, mouth: { w: 34, o: 0.42, t: 1 } },
  encouraging: { brow: 0.2, worry: 0.9, tilt: 7, smile: 0.5, hx: 92, hy: 262, ha: -150, f: PALM },
  // The three ways of learning: with a glass of chai, a stopwatch, or a red pen and glasses.
  sip: { brow: 0.3, joy: 1, smile: 0.95, tilt: -4, hx: 172, hy: 196 },
  timing: { brow: 0.85, lid: 1.12, smile: 0.9, gx: 9, tilt: 5, hx: 176, hy: 158, mouth: { w: 33, o: 0.4, t: 1 } },
  marking: { brow: 0.35, skew: 0.75, smile: 0.5, gx: 7, gy: 3, tilt: -4, hx: 168, hy: 190, ha: -120 },
  puzzled: { brow: 0.05, skew: 1, lid: 0.72, tilt: -8, smile: -0.35, mouth: { w: 19 } },
  amazed: { brow: 1, lid: 1.28, smile: 0.2, nod: -5, hx: 218, hy: 214, ha: -80, f: PALM, mouth: { w: 17, o: 0.62 } },
};
/** The face for a mood. While the teacher talks, the lips follow the voice instead of the mood. */
export function poseOf(mood: Mood, at: 'learner' | 'slide' | 'left', stern?: boolean, lips?: Lips): Pose {
  const { mouth, ...m } = MOODS[mood], p: Pose = { ...REST, ...(at === 'slide' && !m.gx ? MOODS.watching : at === 'left' ? { gx: -9, gy: 1, tilt: -4 } : {}), ...m, lips: lips ?? { ...SHUT, ...mouth } };
  // Rao sir smiles less than the others, but he does smile.
  if (stern) p.smile *= p.smile > 0.9 ? 0.8 : 0.45;
  if (lips && (lips.o > 0.05 || lips.m > 0.5)) p.smile *= 0.55;
  return p;
}
/** One step towards where the face should be. Lips are quick, eyes a little slower, and the head and hand take their time. */
export function towards(now: Pose, to: Pose): Pose {
  const go = (a: number, b: number, k: number) => a + (b - a) * k, out = { ...now, f: to.f, lips: { ...now.lips } };
  for (const k of Object.keys(REST) as (keyof typeof REST)[]) if (k !== 'f') out[k] = go(now[k], to[k], k === 'lid' || k === 'joy' ? 0.35 : k === 'smile' ? 0.3 : 0.14);
  for (const k of Object.keys(SHUT) as (keyof Lips)[]) out.lips[k] = go(now.lips[k], to.lips[k], 0.6);
  return out;
}

const n = (x: number) => Math.round(x * 10) / 10;
/** One finger is never drawn alone from the middle of the hand: that is a rude sign. Pointing uses the outer finger, with the thumb out. */
const HAND: Record<number, string> = {
  0: '', [POINT]: 'M6 -13 L60 -17 M-8 -14 L8 -44 M8 5 L27 5 M4 18 L22 18', [PALM]: 'M6 -14 L42 -26 M10 -4 L52 -8 M10 8 L50 10 M4 18 L40 26 M-10 -14 L6 -46', [CUP]: 'M4 -20 L42 -20 M8 -7 L50 -7 M8 7 L48 7 M4 20 L38 20', [FIST]: 'M4 -21 L21 -21 M8 -7 L27 -7 M8 7 L27 7 M4 21 L21 21',
};
export type Part = 'back' | 'head' | 'eyes' | 'left' | 'right' | 'shineL' | 'shineR' | 'joy' | 'brows' | 'lips' | 'teeth' | 'tongue' | 'sleeve' | 'seam' | 'arm' | 'armEdge' | 'hand' | 'fingers' | 'fingersEdge';
/** Turns the numbers into what is drawn. `sway` and `bob` are the small movements of someone who is alive. */
export function draw(p: Pose, sway = 0, bob = 0): Record<Part, Record<string, string | number>> {
  const by = -33 - p.brow * 15, inn = p.worry * -13, out = p.worry * 9, sl = p.skew * 7, { w, o, t, l, m } = p.lips;
  const cy = 62 - 7 * p.smile, open = o > 0.06, up = 62 + 6 * p.smile - o * 7, low = open ? up + 6 + o * 40 : 62 + 7 * p.smile, W = n(w), round = w < 22 ? 1.45 : 1;
  /** Where a curve has to be pulled so that its middle ends up here. */
  const q = (mid: number, from = cy) => n(2 * mid - from), c = (mid: number) => n((mid - 0.25 * cy) / 0.75);
  const tw = n(w * 0.74), ty = n(cy + (up - cy) * (1 - 0.74 ** 2) + 1), td = Math.min(11, (low - up) * 0.42), gw = n(w * 0.55), gy = l > 0.4 ? up + td + 1 : low - 9 * o;
  const hy = p.hy + bob * 1.5, ex = Math.max(178, p.hx) + 34 + Math.max(0, 200 - p.hx) * 0.28, ey = Math.max(292, hy) + 118, mx = n(ex + (p.hx - ex) * 0.55), my = n(ey + (hy - ey) * 0.55);
  const lid = Math.max(0.8, 12.5 * p.lid), y = n(1 + p.gy), sleeve = `M178 292 L${n(ex)} ${n(ey)} L${mx} ${my}`, arm = `M${mx} ${my} L${n(p.hx)} ${n(hy)}`, fingers = HAND[p.f] ?? '', joy = p.joy > 0.5;
  const head = { transform: `translate(0 ${n(p.nod + bob)}) rotate(${n(p.tilt + sway)} 0 120)` };
  return {
    back: head, head,
    eyes: { opacity: joy ? 0 : 1 }, left: { cx: n(-38 + p.gx), cy: y, ry: n(lid) }, right: { cx: n(38 + p.gx), cy: y, ry: n(lid) },
    shineL: { cx: n(-34 + p.gx), cy: n(y - 4), r: lid > 7 ? 3 : 0 }, shineR: { cx: n(42 + p.gx), cy: n(y - 4), r: lid > 7 ? 3 : 0 }, joy: { opacity: joy ? 1 : 0 },
    brows: { d: `M-57 ${n(by + out + sl)} Q-40 ${n(by - 11 + sl)} -21 ${n(by + inn + sl)} M21 ${n(by + inn - sl)} Q40 ${n(by - 11 - sl)} 57 ${n(by + out - sl)}` },
    lips: { d: open ? `M${-W} ${n(cy)} Q0 ${q(up)} ${W} ${n(cy)} C${n(w * round)} ${c(low)} ${n(-w * round)} ${c(low)} ${-W} ${n(cy)} Z` : `M${-W} ${n(cy)} Q0 ${q(low)} ${W} ${n(cy)}`, fill: open ? '#4a1220' : 'none', 'stroke-width': open ? 4 : m > 0.5 ? 9 : 7, 'data-open': open ? 1 : 0 },
    teeth: { d: open && t > 0.35 ? `M${-tw} ${ty} Q0 ${q(up + 1, ty)} ${tw} ${ty} Q0 ${q(up + td, ty)} ${-tw} ${ty} Z` : '' },
    tongue: { d: o > 0.36 && w > 14 ? `M${-gw} ${n(low - 3)} Q0 ${q(gy, low)} ${gw} ${n(low - 3)} Q0 ${n(low + 2)} ${-gw} ${n(low - 3)} Z` : '' },
    sleeve: { d: sleeve }, seam: { d: sleeve }, arm: { d: arm }, armEdge: { d: arm }, hand: { transform: `translate(${n(p.hx)} ${n(hy)}) rotate(${n(p.ha)})` }, fingers: { d: fingers }, fingersEdge: { d: fingers },
  };
}
