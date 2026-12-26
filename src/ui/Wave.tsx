import { memo } from 'react';
const PATH = (() => {
  let d = '';
  for (let x = 0; x <= 2880; x += 10) { const a = (x / 1440) * Math.PI * 2; d += `${x ? 'L' : 'M'}${x} ${(56 + 54 * Math.sin(a * 11) * (0.5 + 0.3 * Math.sin(a * 2) + 0.2 * Math.sin(a * 5))).toFixed(1)} `; }
  return d;
})();
/** The edge of the teacher's desk: a slow swell that rises with whoever is speaking. */
const EDGE = (() => {
  let d = '';
  for (let x = 0; x <= 2880; x += 20) { const a = (x / 1440) * Math.PI * 2; d += `${x ? 'L' : 'M'}${x} ${(56 + 54 * Math.sin(a * 3) * (0.62 + 0.38 * Math.sin(a * 2))).toFixed(1)} `; }
  return d + 'L2880 330 L0 330 Z';
})();
export const Edge = memo(({ still = false }: { still?: boolean }) => <svg viewBox="0 0 2880 112" preserveAspectRatio="none" aria-hidden style={{ animationPlayState: still ? 'paused' : 'running' }}><path d={EDGE} fill="currentColor" /></svg>);
export const Wave = memo(({ color, width = 9, still = false }: { color: string; width?: number; still?: boolean }) => (
  <svg viewBox="0 0 2880 112" preserveAspectRatio="none" aria-hidden style={{ animationPlayState: still ? 'paused' : 'running' }}><path d={PATH} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
));
