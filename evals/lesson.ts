/** Builds real lessons through the running app and checks them. `npx tsx evals/lesson.ts money:ta hindi:hi video:en` */
import fs from 'node:fs';
import path from 'node:path';
import { claude } from '../server/claude.ts';
import { spent } from '../server/budget.ts';
import { hasIndic } from '../server/words.ts';
import { language } from '../shared/languages.ts';
import type { Lesson, Progress } from '../shared/types.ts';

const ROOT = path.resolve(import.meta.dirname, '..'), APP = process.env.APP ?? 'http://localhost:3210';
const WHAT: Record<string, { files?: string[]; text?: string }> = {
  light: { files: ['light-and-refraction.pdf'] }, two: { files: ['light-and-refraction.pdf', 'class-notes.pdf'] }, money: { files: ['how-savings-grow.pdf'] }, hindi: { files: ['prakash-sanshleshan.pdf'] },
  video: { text: 'https://www.youtube.com/watch?v=aircAruvnKk' }, gst: { text: 'How does GST work in India?' }, sky: { text: 'Why is the sky blue?' },
};
async function build(name: string, lang: string) {
  const form = new FormData(), w = WHAT[name], t = Date.now(), at: Record<string, number> = {}, mark = (k: string) => { at[k] ??= +((Date.now() - t) / 1000).toFixed(1); };
  form.append('text', w.text ?? ''); form.append('lang', lang);
  for (const f of w.files ?? []) form.append('files', new Blob([fs.readFileSync(path.join(ROOT, 'samples', f))], { type: 'application/pdf' }), f);
  const res = await fetch(APP + '/api/lessons', { method: 'POST', body: form }), dec = new TextDecoder(); let rest = '', lesson: Lesson | null = null, failed = '';
  for await (const c of res.body as any) { rest += dec.decode(c, { stream: true }); const rows = rest.split('\n'); rest = rows.pop()!; for (const r of rows.filter(Boolean)) { const p = JSON.parse(r) as Progress; if (p.type === 'read') mark('read'); if (p.type === 'idea') mark('first idea'); if (p.type === 'step') { mark('first sentence'); if (p.step.state === 'full') mark('first full step'); } if (p.type === 'ready') { mark('all'); lesson = p.lesson; } if (p.type === 'error') failed = p.message; } }
  if (!lesson) throw new Error(failed || 'no lesson');
  return { lesson, at };
}
function faults(l: Lesson): string[] {
  const bad: string[] = [], L = language(l.lang);
  for (const [i, s] of l.steps.entries()) {
    const n = `idea ${i + 1}: `; if (s.state !== 'full') { bad.push(n + s.state); continue; }
    if (s.check !== false && (s.quiz.options.length !== 3 || new Set(s.quiz.options.map((o) => o.toLowerCase())).size !== 3)) bad.push(n + 'quiz options ' + s.quiz.options.join(' | '));
    if (s.slide.lines.length < 2 || s.slide.lines.length > 6) bad.push(n + s.slide.lines.length + ' lines');
    if (s.check !== false && !s.explain.mustSay.length) bad.push(n + 'nothing to mark the explanation by');
    if (s.slide.kind === 'page') { const pg = l.sources.find((x) => x.id === (s.slide as any).cite.sourceId)?.pages.find((x) => x.num === (s.slide as any).cite.page); if (!s.slide.cite.blocks.every((b) => pg?.blocks.some((k) => k.id === b))) bad.push(n + 'shows something that is not on the page'); if (!s.slide.lines.some((x) => x.focus.length)) bad.push(n + 'nothing highlighted'); }
    for (const x of [...s.slide.lines, ...s.again.lines, s.quiz.right, s.quiz.wrong, s.explain.ask]) { if (L.roman && hasIndic(x.caption)) bad.push(n + 'caption not in Latin letters: ' + x.caption); if (!['en', 'hinglish'].includes(L.id) && !hasIndic(x.say)) bad.push(n + 'not in ' + L.name + ': ' + x.say); if (/\[|\]|\*\*|undefined/.test(x.say)) bad.push(n + 'stray marks: ' + x.say); }
  }
  return bad;
}
const material = (l: Lesson) => l.sources.flatMap((s) => [...s.pages.flatMap((p) => p.blocks.map((b) => `[p${p.label}] ${b.text}`)), ...s.moments.map((m) => m.text)]).join('\n').slice(0, 24000);
/** A second, separate reading: every claim is checked against the material. */
async function wrong(l: Lesson): Promise<{ idea: number; claim: string; why: string; serious: boolean }[]> {
  const str = { type: 'string' }, body = l.steps.filter((s) => s.state === 'full').map((s, i) => `IDEA ${i + 1}: ${s.idea}\nTeaching: ${s.slide.lines.map((x) => x.say).join(' ')}\nQuiz: ${s.quiz.ask} Options: ${s.quiz.options.map((o, k) => (k === s.quiz.answer ? `[marked right] ${o}` : o)).join(' / ')}. ${s.quiz.right.say} ${s.quiz.wrong.say}\nAnother way: ${JSON.stringify(s.again.kind === 'made' ? s.again.visual : '')} ${s.again.lines.map((x) => x.say).join(' ')}`).join('\n\n');
  const out = await claude('check', 'You check a lesson for mistakes. List only real errors: a false statement, a claim that contradicts the material, a wrong calculation, a quiz whose marked answer is wrong or where another option is also right. Simplifications that a good teacher would make are fine. An empty list is a normal result. serious = a learner would learn something false.', `${l.sources.length ? `MATERIAL\n${material(l)}\n\n` : ''}LESSON\n${body}`,
    { schema: { type: 'object', additionalProperties: false, required: ['errors'], properties: { errors: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['idea', 'claim', 'why', 'serious'], properties: { idea: { type: 'integer' }, claim: str, why: str, serious: { type: 'boolean' } } } } } } });
  return JSON.parse(out).errors;
}
const before = spent();
await Promise.all(process.argv.slice(2).map(async (a) => {
  const [name, lang = 'hinglish'] = a.split(':');
  try {
    const { lesson, at } = await build(name, lang), bad = faults(lesson), errs = await wrong(lesson), serious = errs.filter((e) => e.serious);
    fs.mkdirSync(path.join(ROOT, 'evals/out/lessons'), { recursive: true }); fs.writeFileSync(path.join(ROOT, `evals/out/lessons/${name}-${lang}.json`), JSON.stringify(lesson, null, 1));
    console.log(`\n${bad.length || serious.length ? 'FAIL' : 'PASS'}  lesson ${a}: "${lesson.title}", ${lesson.steps.length} ideas, id ${lesson.id}\n   seconds ${JSON.stringify(at)}`);
    bad.forEach((b) => console.log('   ✗ ' + b)); errs.forEach((e) => console.log(`   ${e.serious ? '✗ WRONG' : '· minor'} idea ${e.idea}: ${e.claim}\n       ${e.why}`));
    if (bad.length || serious.length) process.exitCode = 1;
  } catch (e) { console.log(`\nFAIL  lesson ${a}: ${(e as Error).message}`); process.exitCode = 1; }
}));
console.log(`\ncost about $${(spent() - before).toFixed(2)} (checking only; lessons are logged by the app). Total so far: see /api/health`);
