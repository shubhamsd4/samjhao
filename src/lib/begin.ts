/** The teacher's first words, written and voiced while the learner is still typing, so a lesson starts with a voice and not with a wait. */
import type { Line } from '../../shared/types.ts';
import type { TeacherId } from '../../shared/teachers.ts';
import { api } from './api.ts';

export interface Begin { line: Line; live: Promise<string>; sound: Promise<Blob> }
let kept: { key: string; words: Promise<Begin | null> } | null = null;
const metKey = (who: TeacherId) => `samjhao:met:${who}`;
export const isNew = (who: TeacherId) => !localStorage.getItem(metKey(who));
export const met = (who: TeacherId) => localStorage.setItem(metKey(who), '1');

export function getReady(lang: string, who: TeacherId) {
  const key = `${lang} ${who}`;
  if (kept?.key === key) return;
  const words = api.begin(lang, who, isNew(who), true).then((line) => { if (!line) return null; const s = api.speech(line.say, lang, who), live = s.then((x) => x.live), sound = s.then((x) => x.whole); live.catch(() => {}); sound.catch(() => {}); return { line, live, sound }; }).catch(() => null);
  kept = { key, words };
  void words.then((x) => { if (!x && kept?.words === words) kept = null; });
}
/** Each is said once only. */
export function takeWords(lang: string, who: TeacherId): Promise<Begin | null> { getReady(lang, who); const w = kept!.words; kept = null; return w; }
