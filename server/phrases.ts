import fs from 'node:fs';
import path from 'node:path';
import { DATA } from './env.ts';
import { spoken } from './lesson.ts';
import type { Lang } from '../shared/languages.ts';
import { PHRASES, type PhraseKey } from '../shared/phrases.ts';
import type { Line } from '../shared/types.ts';

/** The tutor's fixed lines in one language. Translated once, then kept on disk. */
export async function phrases(lang: Lang): Promise<Record<PhraseKey, Line>> {
  const file = path.join(DATA, `phrases-${lang}.json`);
  const keys = Object.keys(PHRASES) as PhraseKey[];
  if (fs.existsSync(file)) { const saved = JSON.parse(fs.readFileSync(file, 'utf8')); if (keys.every((k) => saved[k] && saved[k].en === PHRASES[k][1])) return saved; }
  const out = Object.fromEntries(await Promise.all(keys.map(async (k) => [k, { ...(await spoken(PHRASES[k][0], PHRASES[k][1], lang)), en: PHRASES[k][1] }])));
  fs.writeFileSync(file, JSON.stringify(out));
  return out as Record<PhraseKey, Line>;
}
