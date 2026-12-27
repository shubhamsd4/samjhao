/** The timing of one heartbeat. Times follow the square root of the beat's length, as the filling time shrinks most when the heart races. */
const bump = (t: number, a: number, len: number) => { const x = (t - a) / len; return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * Math.pow(x, 0.75)) ** 1.5; };
export interface Moment { atria: number; ventricles: number; /** Mitral and tricuspid. */ inlet: boolean; /** Aortic and pulmonary. */ outlet: boolean; ecg: number }
export function moment(phase: number, bpm: number): Moment {
  const T = 60 / bpm, q = Math.sqrt(T), t = phase * T, start = 0.17 * q, len = 0.34 * q, g = (at: number, w: number, h: number) => h * Math.exp(-(((t - at * q) / (w * q)) ** 2));
  return {
    atria: bump(t, 0.02 * q, 0.16 * q), ventricles: bump(t, start, len), inlet: t < start || t > start + len, outlet: t > start + 0.05 * q && t < start + len * 0.92,
    ecg: g(0.05, 0.025, 0.14) - g(0.142, 0.008, 0.12) + g(0.16, 0.01, 1) - g(0.18, 0.01, 0.24) + g(0.4, 0.045, 0.28),
  };
}
/** When the valves shut: the two sounds of a beat, as parts of it. */
export const sounds = (bpm: number) => { const q = Math.sqrt(60 / bpm), T = 60 / bpm; return [(0.17 * q) / T, (0.51 * q) / T]; };
