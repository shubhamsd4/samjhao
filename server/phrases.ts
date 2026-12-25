import { spoken } from './lesson.ts';
import type { Lang } from '../shared/languages.ts';
import { teacher } from '../shared/teachers.ts';
import { PHRASES, type PhraseKey } from '../shared/phrases.ts';
import type { Line } from '../shared/types.ts';

/** The tutor's fixed lines in one language. Reactions are in the teacher's own words. Translations are kept in translated.json, made by scripts/translate.ts. */
export async function phrases(lang: Lang, who?: string): Promise<Record<PhraseKey | 'hello', Line>> {
  const { hello, right, wrong, again, more } = teacher(who), all = { ...PHRASES, hello, right, wrong, again, more };
  const keys = Object.keys(all) as (PhraseKey | 'hello')[];
  return Object.fromEntries(await Promise.all(keys.map(async (k) => [k, await spoken(all[k][0], all[k][1], lang)]))) as Record<PhraseKey | 'hello', Line>;
}
