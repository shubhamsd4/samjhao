import type { TeacherId } from '../../shared/teachers.ts';

/** TEACHERS SESSION: the teacher's drawn face. `at` is where the eyes point: up at the slide, or out at the learner. */
export function Face(_: { id: TeacherId; talking?: boolean; at?: 'slide' | 'learner'; size?: number }) { return null; }
