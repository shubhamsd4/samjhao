import { spoken } from './lesson.ts';
import type { Lang } from '../shared/languages.ts';
import { PHRASES, type PhraseKey } from '../shared/phrases.ts';
import type { Line } from '../shared/types.ts';

/** The tutor's fixed lines in one language. Translations are kept in translated.json, made by scripts/translate.ts. */
export async function phrases(lang: Lang): Promise<Record<PhraseKey, Line>> {
  const keys = Object.keys(PHRASES) as PhraseKey[];
  return Object.fromEntries(await Promise.all(keys.map(async (k) => [k, await spoken(PHRASES[k][0], PHRASES[k][1], lang)]))) as Record<PhraseKey, Line>;
}
