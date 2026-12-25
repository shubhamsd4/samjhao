/** The five teachers: every voice, their manner and the gender of their verbs. `npx tsx evals/teachers.ts [voices|manner|gender]` */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LANGUAGES, language, type Lang } from '../shared/languages.ts';
import { roman } from '../shared/roman.ts';
import { TEACHERS, voiceOf, type Teacher } from '../shared/teachers.ts';
import { claude, SKETCH } from '../server/claude.ts';
import { voiceRules } from '../server/lesson.ts';
import { cues } from '../server/cues.ts';
import { chat, hearRecording, speech } from '../server/sarvam.ts';
import { write } from '../server/write.ts';
import { fixture, suite } from './lib.ts';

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
    const line = (await cues(null, ['hello'], { step: -1 }, { lang: l.id, teacher: t.id })).hello!, at = path.join(tmp, `${l.id}-${t.id}`);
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
  await suite('verb forms fit the teacher', 0.95, langs.flatMap((lang) => TEACHERS.map((t) => ({ name: `${lang} ${t.id}`, run: async () => {
    const own = Object.values(await cues({ ...fixture('light'), lang, teacher: t.id }, ['hello', 'again', 'still', 'back', 'away'], { step: 1 }));
    const { say } = await chat<{ say: string }>({ label: 'teachers', maxTokens: 400, schema: obj({ say: text }), system: `The learner asks what you are doing and what you will do next. Answer in 3 full sentences about yourself, using "I" in the lesson's language: what you are doing now, what you like to do, what you will show next.\n${voiceRules(lang, t.id)}`, user: 'What are you doing, and what comes next?' });
    const r = await ask<{ answer: string; lines: string; proof: string }>(`Text spoken by one person in ${language(lang).say}. Find the verb and adjective forms that show whether the SPEAKER is a man or a woman, such as रहा हूँ or रही हूँ. Ignore words about other people or things, forms that agree with an object, forms that are the same for everyone, and plural "we" forms. For ANSWER and for SHORT LINES say "man", "woman", "both" if they mix, or "none" if nothing shows it. Quote the words in proof.`, `ANSWER\n${say}\n\nSHORT LINES\n${own.map((x) => x.say).join('\n')}`, obj({ answer: { type: 'string', enum: ['man', 'woman', 'both', 'none'] }, lines: { type: 'string', enum: ['man', 'woman', 'both', 'none'] }, proof: text }));
    const right = t.man ? 'man' : 'woman';
    // The answer has to show it, except in Gujarati and Marathi, where many verbs with "I" are the same for everyone.
    const fine = (x: string, must: boolean) => x === right || (x === 'none' && !must);
    return fine(r.answer, lang !== 'gu' && lang !== 'mr') && fine(r.lines, false) ? null : `answer ${r.answer}, short lines ${r.lines}, should be ${right} (${r.proof}): ${say}`;
  } }))), 4);
}

process.exit();
