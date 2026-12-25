/** Teaching skills: plain text files that say how to do one part of the job. The context builder picks the ones that fit the moment. */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './env.ts';

export interface Skill { name: string; description: string; when: string[]; text: string }
const DIR = path.join(ROOT, 'skills');

export function readSkill(raw: string): Skill {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('A skill needs a header.');
  const head = Object.fromEntries(m[1].split('\n').map((r) => [r.slice(0, r.indexOf(':')).trim(), r.slice(r.indexOf(':') + 1).trim()]));
  if (!head.name || !head.when) throw new Error('A skill needs a name and a time to use it.');
  return { name: head.name, description: head.description ?? '', when: head.when.split(',').map((x) => x.trim()), text: m[2].trim() };
}
let all: Skill[] | null = null;
export const skills = (): Skill[] => (all ??= fs.readdirSync(DIR).filter((d) => fs.existsSync(path.join(DIR, d, 'SKILL.md'))).sort().map((d) => readSkill(fs.readFileSync(path.join(DIR, d, 'SKILL.md'), 'utf8'))));
/** The skills for a moment. One that is for "always" comes with every learner-facing moment, but not with background work. */
export const skillsFor = (moments: string[], always = true): Skill[] => skills().filter((s) => s.when.some((w) => moments.includes(w) || (always && w === 'always')));
export const skillText = (list: Skill[]) => list.map((s) => `## ${s.name}\n${s.text}`).join('\n\n');
