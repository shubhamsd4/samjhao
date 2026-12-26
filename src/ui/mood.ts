import type { State } from '../lib/tutor.ts';
import type { Mood } from './rig.ts';

const asks = (t: string) => /[?？]\s*$/.test(t), wow = (t: string) => /!\s*$/.test(t);
/** How the teacher looks at this moment. It comes from what the lesson already knows, so it costs nothing and is never late. */
export function moodOf(s: State): Mood {
  const v = s.view, speaks = s.mode === 'speak';
  if (s.paused) return s.care?.aloud ? 'encouraging' : 'calm';
  if (s.mode === 'listen') return 'listening';
  if (s.net === 'down') return 'puzzled';
  if (s.mode === 'think') return 'thinking';
  if (s.notice) return 'puzzled';
  // While the video talks, the teacher watches it too.
  if (v.kind === 'clip') return speaks && s.caption ? 'telling' : 'watching';
  if (v.kind === 'quiz') return v.pick === undefined ? 'asking' : v.pick === s.lesson!.steps[v.step].quiz.answer ? 'delighted' : 'encouraging';
  if (v.kind === 'explain' && s.verdict && speaks) return s.verdict === 'yes' ? 'delighted' : 'encouraging';
  if (v.kind === 'explain' || v.kind === 'check') return 'asking';
  if (v.kind === 'done') return 'delighted';
  if (v.kind === 'soon') return speaks ? 'telling' : 'thinking';
  if (!speaks) return s.holding || v.kind === 'home' ? 'watching' : 'calm';
  if (asks(s.caption)) return 'asking';
  if (wow(s.caption)) return 'amazed';
  return (v.kind === 'slide' && !s.own) || v.kind === 'page' || v.kind === 'home' ? 'explaining' : 'telling';
}
