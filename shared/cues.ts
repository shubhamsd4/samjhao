/** The short things a teacher says between the parts of a lesson. Only the moments are named here: the words are written afresh for each one, by server/cues.ts. */
export const CUES = ['begin', 'hello', 'noted', 'moment', 'still', 'back', 'next', 'soon', 'known', 'basic', 'drawing', 'drawing2', 'again', 'more', 'retry', 'opt0', 'opt1', 'opt2', 'quiz1', 'quiz2', 'quiz3', 'explain1', 'explain2', 'explain3', 'check1', 'check2', 'check3', 'guess1', 'pause', 'pause2', 'away', 'done', 'hold', 'notsaid', 'notry', 'failed', 'later', 'hint'] as const;
export type Cue = (typeof CUES)[number];
/** What the words should fit. */
export interface CueAsk { step: number; /** What was being said, or the question they are looking at. */ line?: string; heard?: string; /** Said lately, so not said again. */ recent?: string[]; /** The idea that comes next. */ next?: number; /** They have never met this teacher. */ first?: boolean; /** For a pause. */ why?: 'soon' | 'thinking' }
