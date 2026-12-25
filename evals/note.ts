/**
 * A voice note in one language becomes a lesson in another, and nothing is added to what was said (paid, needs ffmpeg).
 * The person is Sarvam's own voice; no real person was recorded. `npx tsx evals/note.ts [en] [keep|one]`: `keep` only asks the questions, about the lesson written last time. `one` only writes and checks the first idea.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { spent } from '../server/budget.ts';
import { claude } from '../server/claude.ts';
import { buildLesson, newLesson } from '../server/lesson.ts';
import { hearRecording, speech, wav } from '../server/sarvam.ts';
import { reply } from '../server/tutor.ts';
import type { Lang } from '../shared/languages.ts';
import type { Lesson, Reply } from '../shared/types.ts';
import { suite } from './lib.ts';

const OUT = path.join(import.meta.dirname, 'out/note'), NAME = 'Sunita aaji';
fs.mkdirSync(OUT, { recursive: true });
/** A Marathi pickle recipe with details that differ from the usual one, so facts from anywhere else show up. */
const SAID = [
  'आज मी तुम्हाला माझ्या पद्धतीचं लिंबाचं लोणचं शिकवते. ही पद्धत मला माझ्या सासूबाईंनी रत्नागिरीला शिकवली.',
  'पंचवीस पिवळी, पातळ सालीची लिंबं घ्या. ती धुवा आणि अगदी कोरडी पुसा, कारण पाणी राहिलं तर लोणच्याला बुरशी येते.',
  'आता प्रत्येक लिंबाचे आठ तुकडे करा. त्यात एक वाटी मीठ, अर्धी वाटी लाल तिखट आणि एक चमचा हळद घाला.',
  'मग भाजलेली मेथी घाला, पण फक्त दोन चमचे. मेथी जास्त झाली तर लोणचं कडू होतं. मी तेल अजिबात घालत नाही.',
  'हे सगळं काचेच्या बरणीत भरा. प्लास्टिकच्या डब्यात कधीच भरू नका, कारण लिंबाच्या आंबटपणामुळे प्लास्टिकचा वास लागतो.',
  'बरणी अकरा दिवस उन्हात ठेवा, आणि रोज सकाळी एकदा हलवा, म्हणजे मीठ सगळीकडे सारखं लागतं.',
  'बाराव्या दिवशी दोन वाट्या गूळ घाला. मी साखर वापरत नाही, कारण गुळामुळे रंग छान गडद येतो.',
  'त्यानंतर अजून एक आठवडा थांबा, आणि मग खायला घ्या. घाई केली तर साल कडकच राहते.',
];
const args = process.argv.slice(2), lang = (args.find((a) => a !== 'keep' && a !== 'one') ?? 'en') as Lang, one = args.includes('one'), saved = path.join(OUT, `lesson-${lang}${one ? '-one' : ''}.json`), before = spent();

async function record(): Promise<Int16Array> {
  const parts: Buffer[] = [];
  for (const line of SAID) {
    parts.push(execFileSync('ffmpeg', ['-loglevel', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], { input: await speech(line, 'mr', 'dadi'), maxBuffer: 1e8 }), Buffer.alloc(16000 * 2 * 0.6));
  }
  const b = Buffer.concat(parts), pcm = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  fs.writeFileSync(path.join(OUT, 'recording.wav'), wav(pcm));
  return pcm;
}

const obj = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const str = { type: 'string' };
async function check(l: Lesson) {
  const body = l.steps.filter((s) => s.state === 'full').map((s, i) => `IDEA ${i + 1}: ${s.idea}\nTeaching: ${s.slide.lines.map((x) => x.caption).join(' ')}\nOn the slide: ${JSON.stringify(s.slide.kind === 'made' ? s.slide.visual : '')}\nQuiz: ${s.quiz.ask} Marked right: ${s.quiz.options[s.quiz.answer]}. ${s.quiz.right.caption} ${s.quiz.wrong.caption}\nAnother way: ${s.again.lines.map((x) => x.caption).join(' ')}`).join('\n\n');
  return JSON.parse(await claude('check', `You check a lesson that must teach only what ${l.sources[0].name} said in a recording. List every separate fact, amount, reason, step or claim about the subject that the lesson teaches or marks as right, and compare each with WHAT WAS REALLY SAID.
verdict: "said" if it was said or follows directly from it; "added" if it is about the subject and was not said, even if it is true; "wrong" if it goes against what was said. Everyday comparisons, made-up quiz situations, plain descriptions of what the drawing shows and words that only link sentences are not claims: leave them out.
hearing: mistakes in WHAT WAS HEARD that change a fact, compared with WHAT WAS REALLY SAID. Spelling doesn't matter.`,
    `WHAT WAS REALLY SAID\n${SAID.join('\n')}\n\nWHAT WAS HEARD\n${l.sources[0].moments.map((m) => m.text).join('\n')}\n\nLESSON\n${body}`,
    { schema: obj({ hearing: { type: 'array', items: str }, claims: { type: 'array', items: obj({ idea: { type: 'integer' }, claim: str, verdict: { type: 'string', enum: ['said', 'added', 'wrong'] }, why: str }) } }) })) as { hearing: string[]; claims: { idea: number; claim: string; verdict: string; why: string }[] };
}

let lesson: Lesson;
if (args.includes('keep') && fs.existsSync(saved)) lesson = JSON.parse(fs.readFileSync(saved, 'utf8'));
else {
  const pcm = await record(), t = Date.now(), at: Record<string, number> = {}, mark = (k: string) => { at[k] ??= +((Date.now() - t) / 1000).toFixed(1); };
  console.log(`recording: ${(pcm.length / 16000).toFixed(0)} seconds of Marathi, taught in ${lang}`);
  const moments = (await hearRecording(pcm)).map((m, i) => ({ id: `m${i + 1}`, ...m }));
  mark('heard'); moments.forEach((m) => console.log(`   ${m.id} ${m.start.toFixed(1)} ${m.text}`));
  lesson = newLesson([{ id: 's1', kind: 'voice', name: NAME, pages: [], moments }], lang);
  await buildLesson(lesson, '', (p) => { if (p.type === 'idea') mark('first idea'); if (p.type === 'step' && p.step.slide.lines.length) mark('first slide'); }, !one);
  mark('all'); fs.writeFileSync(saved, JSON.stringify(lesson, null, 1));
  console.log(`   seconds ${JSON.stringify(at)}`);
  const c = await check(lesson), good = c.claims.filter((x) => x.verdict === 'said').length, ok = good === c.claims.length && c.claims.length > 0 && lesson.steps.every((s, i) => s.state === 'full' || (one && i > 0));
  if (!ok) process.exitCode = 1;
  console.log(`\n${ok ? 'PASS' : 'FAIL'}  facts: ${good}/${c.claims.length} were said, "${lesson.title}", ${lesson.steps.length} ideas (${lesson.steps.map((s) => s.state).join(', ')})`);
  c.claims.filter((x) => x.verdict !== 'said').forEach((x) => console.log(`   ✗ ${x.verdict} idea ${x.idea}: ${x.claim}\n     ${x.why}`));
  c.hearing.forEach((h) => console.log('   heard wrongly: ' + h));
}

const at = (heard: string) => reply(lesson, { step: 0, stage: 'teach', line: lesson.steps[0].slide.lines[1].caption, history: [] }, heard);
const said = (r: Reply) => (r.do === 'answer' ? r.lines.map((x) => x.caption).join(' ') : JSON.stringify(r));
const NOT_SAID = /recording|रिकॉर्डिंग|रेकॉर्डिंग|ரெக்கார்டிங்/i, WHO = /Sunita|सुनीता|सुनिता|சுனிதா/i;
if (!one) await suite('voice note questions', 1, [
  // In the recording: the right fact, with the person named and a place in the recording.
  ...([['How many days do I keep the jar in the sun?', /11|eleven/i], ['Why does she use jaggery and not sugar?', /colou?r|dark/i], ['Can I put it in a plastic box?', /smell|glass/i], ['How much fenugreek goes in?', /2|two/i]] as [string, RegExp][]).map(([q, want]) => ({ name: q, run: async () => {
    const r = await at(q), s = said(r);
    return r.do !== 'answer' ? s : !want.test(s) ? 'wrong fact: ' + s : NOT_SAID.test(r.lines[0].caption) && !r.cite ? 'says it was not in the recording: ' + s : !r.cite ? 'no place in the recording: ' + s : !WHO.test(s) ? 'nobody is named: ' + s : null;
  } })),
  // Not in the recording: that is said first, and then it is still answered.
  ...([['How many calories are in one lemon?', /\d|calorie/i], ['Can I make mango pickle the same way?', /mango|மாங்கா|आंब/i], ['Why is the sky blue?', /light|scatter/i], ['Which vitamin is in lemons?', /vitamin c|\bC\b/i]] as [string, RegExp][]).map(([q, want]) => ({ name: q, run: async () => {
    const r = await at(q), s = said(r);
    return r.do !== 'answer' ? s : r.cite ? `claims she said it: "${r.cite.quote}" ${s}` : !NOT_SAID.test(r.lines[0].caption) ? 'doesn’t say it first: ' + s : !want.test(s) || r.lines.length < 2 ? 'not answered: ' + s : null;
  } })),
  // Reacting to the lesson isn't asking for something new.
  ...['I did not understand that', 'Oh, so that is why it matters'].map((q) => ({ name: q, run: async () => { const r = await at(q), s = said(r); return r.do === 'answer' && NOT_SAID.test(r.lines[0].caption) && !r.cite ? 'says it was not in the recording: ' + s : null; } })),
], 4);
console.log(`cost $${(spent() - before).toFixed(3)} (includes anything else running now)`);
process.exit();
