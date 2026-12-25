/** Translates the tutor's fixed lines into every language, in one request each. Run it after changing a line in English. */
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from '../shared/languages.ts';
import { PHRASES } from '../shared/phrases.ts';
import { INTRO } from '../server/lesson.ts';
import { HOLD } from '../server/tutor.ts';
import { chat } from '../server/sarvam.ts';
import { TEACHERS, type Teacher } from '../shared/teachers.ts';
import { forVoice } from '../server/words.ts';

const file = path.join(import.meta.dirname, '../server/translated.json');
const had = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, Record<string, string>>;
const plain = [...Object.values(PHRASES).map((p) => p[1]), ...Object.values(INTRO).map((i) => i.en), HOLD[1]];
const out: Record<string, Record<string, string>> = {};
await Promise.all(LANGUAGES.filter((l) => l.id !== 'hinglish' && l.id !== 'en').map(async (l) => {
  const mine: Record<string, string> = {};
  const some = async (lines: string[], who: string) => {
    const need = lines.filter((t) => !(had[l.id]?.[t])), keys = need.map((_, i) => `l${i}`);
    lines.forEach((t) => { if (had[l.id]?.[t]) mine[t] = had[l.id][t]; });
    if (!need.length) return;
    const r = await chat<Record<string, string>>({ label: 'phrases', maxTokens: 1500, temperature: 0.1,
      system: `Translate each line into ${l.say}, in ${l.script} script, the way ${who} would say it aloud to one student: short, natural and spoken, not formal and not word for word. Keep the names Meera, Kabir, Zoya, Rao sir and Dadi, written in ${l.script} script.`,
      user: need.map((t, i) => `l${i}: ${t}`).join('\n'), schema: { type: 'object', additionalProperties: false, required: keys, properties: Object.fromEntries(keys.map((k) => [k, { type: 'string' }])) } });
    need.forEach((t, i) => { mine[t] = forVoice(r[`l${i}`].trim(), l.id); });
  };
  await some(plain, 'a friendly tutor (use no verb form that shows whether the tutor is a man or a woman)');
  for (const t of TEACHERS as Teacher[]) await some([t.hello[1], t.right[1], t.wrong[1], t.again[1], t.more[1]], `${t.name}, ${t.man ? 'a man, using masculine verb forms for himself' : 'a woman, using feminine verb forms for herself'}. Manner: ${t.manner}`);
  out[l.id] = mine;
}));
fs.writeFileSync(file, JSON.stringify(Object.fromEntries(LANGUAGES.filter((l) => out[l.id]).map((l) => [l.id, out[l.id]])), null, 1) + '\n');
process.exit();
