/** The ways a teacher can lead a lesson. The learner picks one before it, and may change it in the middle. */
export const MODES = ['normal', 'fast', 'exam'] as const;
export type Mode = (typeof MODES)[number];
export const modeOf = (x: unknown): Mode => MODES.find((m) => m === x) ?? 'normal';
