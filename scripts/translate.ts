/** Translates the tutor's fixed lines into every language, in one request each. Run it after changing a line in English. */
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from '../shared/languages.ts';
import { PHRASES } from '../shared/phrases.ts';
import { INTRO } from '../server/lesson.ts';
import { HOLD } from '../server/tutor.ts';
import { claude } from '../server/claude.ts';

const file = path.join(import.meta.dirname, '../server/translated.json');
const all = [...Object.values(PHRASES).map((p) => p[1]), ...Object.values(INTRO).map((i) => i.en), HOLD[1]];
const keys = all.map((_, i) => `l${i}`), out: Record<string, Record<string, string>> = {};
await Promise.all(LANGUAGES.filter((l) => l.id !== 'hinglish' && l.id !== 'en').map(async (l) => {
  const r = JSON.parse(await claude('phrases', `Translate each line into ${l.say}, in ${l.script} script, the way a friendly young woman tutor would say it aloud to one student: warm, short, natural, not formal and not word for word. In the first line, "wait" is the word the student should say to interrupt: use the everyday spoken word for it.`, all.map((t, i) => `l${i}: ${t}`).join('\n'),
    { schema: { type: 'object', additionalProperties: false, required: keys, properties: Object.fromEntries(keys.map((k) => [k, { type: 'string' }])) } }));
  out[l.id] = Object.fromEntries(all.map((t, i) => [t, r[`l${i}`]]));
}));
fs.writeFileSync(file, JSON.stringify(Object.fromEntries(LANGUAGES.filter((l) => out[l.id]).map((l) => [l.id, out[l.id]])), null, 1) + '\n');
process.exit();
