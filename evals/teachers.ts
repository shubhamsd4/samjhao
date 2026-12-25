/** The five teachers: every voice, their manner, the gender of their verbs and their translated lines. `npx tsx evals/teachers.ts [voices|manner|gender|lines]` */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LANGUAGES, language, type Lang } from '../shared/languages.ts';
import { roman } from '../shared/roman.ts';
import { TEACHERS, voiceOf, type Teacher } from '../shared/teachers.ts';
import { claude, SKETCH } from '../server/claude.ts';
import { voiceRules } from '../server/lesson.ts';
import { phrases } from '../server/phrases.ts';
import { chat, hearRecording, speech } from '../server/sarvam.ts';
import { write } from '../server/write.ts';
import TRANSLATED from '../server/translated.json' with { type: 'json' };
import { suite } from './lib.ts';

const only = process.argv[2] ?? '', want = (part: string) => !only || only === part;
const text = { type: 'string' }, obj = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const ask = async <T>(system: string, user: string, schema: Record<string, unknown>) => JSON.parse(await claude('teachers', system, user, { model: SKETCH, schema })) as T;

const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
/** How alike two texts are, from 0 to 1, by the pairs of letters they share. */
function alike(a: string, b: string): number {
  const pairs = (s: string) => Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2));
  const x = pairs(letters(a)), y = pairs(letters(b)), left = [...y];
  const same = x.filter((p) => { const i = left.indexOf(p); if (i >= 0) left.splice(i, 1); return i >= 0; }).length;
  return (2 * same) / Math.max(1, x.length + y.length);
}

if (want('voices')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'samjhao-teachers-'));
  await suite('teacher voices in every language', 0.95, LANGUAGES.flatMap((l) => TEACHERS.map((t) => ({ name: `${l.id} ${t.id} (${voiceOf(l.id, t.id).speaker})`, run: async () => {
    const line = (await phrases(l.id, t.id)).hello, at = path.join(tmp, `${l.id}-${t.id}`);
    fs.writeFileSync(at + '.mp3', await speech(line.say, l.id, t.id));
    execFileSync('ffmpeg', ['-loglevel', 'error', '-i', at + '.mp3', '-ac', '1', '-ar', '16000', '-f', 's16le', at + '.pcm']);
    const raw = fs.readFileSync(at + '.pcm'), pcm = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
    const heard = (await hearRecording(pcm)).map((h) => h.text).join(' ');
    // Hinglish comes back in either script, so it is also compared in Latin letters.
    const like = Math.max(alike(heard, line.say), l.id === 'hinglish' ? alike(roman(heard), roman(line.say)) : 0);
    return like < 0.6 ? `said "${line.say}", heard "${heard}" (${like.toFixed(2)})` : null;
  } }))), 4);
}

const IDEAS = [
  { about: 'Why a pencil half in water looks bent', facts: 'Light bends when it passes from water into air. The eye assumes light came in a straight line, so the part under water looks higher than it is. The pencil itself is straight.' },
  { about: 'Compound interest', facts: 'Interest is added to the amount, and the next interest is worked out on that larger amount. 1000 rupees at 10 percent a year becomes 1100 after one year and 1210 after two.' },
];
const strip = (s: string) => TEACHERS.reduce((x, t) => x.replaceAll(t.name, '…'), s).replace(/मीरा|कबीर|ज़ोया|राव सर/g, '…');

if (want('manner')) {
  const LETTER = { meera: 'A', zoya: 'B', rao: 'C', dadi: 'D', kabir: 'E' }, manners = TEACHERS.map((t) => `${LETTER[t.id]}: ${strip(t.manner)}`).sort().join('\n');
  const facts: { name: string; run: () => Promise<string | null> }[] = [];
  // Lessons are written by Claude and live answers by Sarvam, so the manner has to survive both.
  await suite('each teacher is recognised by manner', 0.85, IDEAS.flatMap((idea) => (['lesson', 'live'] as const).flatMap((by) => TEACHERS.map((t) => ({ name: `${t.id}, ${by}: ${idea.about}`, run: async () => {
    const a = { label: 'teachers', maxTokens: 600, schema: obj({ say: text }), user: `Idea: ${idea.about}\nCorrect facts: ${idea.facts}`, system: `Explain one idea aloud to a learner in 4 to 6 sentences.\n${voiceRules('hinglish', t.id)}` };
    const said = strip((await (by === 'lesson' ? write<{ say: string }>(a) : chat<{ say: string }>(a))).say);
    const r = await ask<{ letter: string; wrong: string }>('You hear one short explanation from a teacher, in mixed Hindi and English. Say which teacher it is by manner alone. Then list any false statement about the subject, compared with the correct facts; a story, a joke or a simplification is not an error. Leave wrong empty if there is none.', `TEACHERS\n${manners}\n\nCORRECT FACTS\n${idea.facts}\n\nEXPLANATION\n${said}`, obj({ letter: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] }, wrong: text }));
    facts.push({ name: `${t.id}, ${by}: ${idea.about}`, run: async () => (r.wrong.trim() ? `${r.wrong}\n     ${said}` : null) });
    return r.letter === LETTER[t.id] ? null : `taken for ${r.letter}, is ${LETTER[t.id]}: ${said}`;
  } })))), 4);
  await suite('the facts stay correct in every manner', 0.95, facts);
}

if (want('gender')) {
  const langs: Lang[] = ['hinglish', 'hi', 'mr', 'gu', 'pa'];
  // A new line that scripts/translate.ts hasn't translated yet is worded afresh each time, so it can't be checked here.
  const ready = new Set(Object.values(TRANSLATED).flatMap((x) => Object.values(x)));
  await suite('verb forms fit the teacher', 0.95, langs.flatMap((lang) => TEACHERS.map((t) => ({ name: `${lang} ${t.id}`, run: async () => {
    const own = Object.values(await phrases(lang, t.id)).filter((x) => lang === 'hinglish' || ready.has(x.say));
    const { say } = await chat<{ say: string }>({ label: 'teachers', maxTokens: 400, schema: obj({ say: text }), system: `The learner asks what you are doing and what you will do next. Answer in 3 full sentences about yourself, using "I" in the lesson's language: what you are doing now, what you like to do, what you will show next.\n${voiceRules(lang, t.id)}`, user: 'What are you doing, and what comes next?' });
    const r = await ask<{ answer: string; lines: string; proof: string }>(`Text spoken by one person in ${language(lang).say}. Find the verb and adjective forms that show whether the SPEAKER is a man or a woman, such as रहा हूँ or रही हूँ. Ignore words about other people or things, forms that agree with an object, forms that are the same for everyone, and plural "we" forms. For ANSWER and for FIXED LINES say "man", "woman", "both" if they mix, or "none" if nothing shows it. Quote the words in proof.`, `ANSWER\n${say}\n\nFIXED LINES\n${own.map((x) => x.say).join('\n')}`, obj({ answer: { type: 'string', enum: ['man', 'woman', 'both', 'none'] }, lines: { type: 'string', enum: ['man', 'woman', 'both', 'none'] }, proof: text }));
    const right = t.man ? 'man' : 'woman';
    // The answer has to show it, except in Gujarati and Marathi, where many verbs with "I" are the same for everyone.
    const fine = (x: string, must: boolean) => x === right || (x === 'none' && !must);
    return fine(r.answer, lang !== 'gu' && lang !== 'mr') && fine(r.lines, false) ? null : `answer ${r.answer}, fixed lines ${r.lines}, should be ${right} (${r.proof}): ${say}`;
  } }))), 4);
}

if (want('lines')) {
  await suite('translated lines say the same as the English', 1, LANGUAGES.filter((l) => l.id !== 'en').map((l) => ({ name: l.id, run: async () => {
    const at = l.id === 'hinglish' ? 0 : -1;
    const rows = (await Promise.all((TEACHERS as Teacher[]).map(async (t) => { const p = await phrases(l.id, t.id); return (['hello', 'right', 'wrong', 'again', 'more'] as const).map((k) => `${t.id}.${k} | ${t[k][1]} | ${at === 0 ? t[k][0] : p[k].say}`); }))).flat();
    const { problems } = await ask<{ problems: { line: string; why: string }[] }>(`Check spoken lines a teacher uses, translated from English into ${l.say}. Each row is: name | English | translation. List a row only if the translation adds a statement or question that isn't in the English, leaves out a part that matters, means something else, or has a real language mistake a native speaker would notice. Free, natural wording is right: a local word for friend, child or grandmother is fine, and so is "we will learn this with fun" for "we will have fun with this". An empty list is a good answer.`, rows.join('\n'), obj({ problems: { type: 'array', items: obj({ line: text, why: text }) } }));
    return problems.length ? problems.map((p) => `${p.line}: ${p.why}`).join('\n     ') : null;
  } })), 4);
}
process.exit();
