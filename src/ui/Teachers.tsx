import type { TeacherId } from '../../shared/teachers.ts';

/** TEACHERS SESSION: the "Kaun padhaye?" screen. Opened from the start screen and the resume screen. */
export function Teachers(_: { value: TeacherId; lang: string; pick: (t: TeacherId) => void; close: () => void }) { return null; }
