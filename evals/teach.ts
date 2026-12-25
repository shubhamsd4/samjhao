/** Re-teaches ideas of a saved lesson with drawings, then saves them as a lesson to look at. `npx tsx evals/teach.ts <lesson id> 2,4` */
import fs from 'node:fs';
import path from 'node:path';
import { spent } from '../server/budget.ts';
import { draw, writeStep } from '../server/lesson.ts';
import type { Lesson, Step } from '../shared/types.ts';

const [id, pick = '1'] = process.argv.slice(2);
const dir = path.resolve(import.meta.dirname, '../.data/lessons'), pdfs = path.resolve(dir, '../files');
const old = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8')) as Lesson, before = spent();
const ideas = old.steps.map((s) => ({ title: s.idea, about: s.about ?? s.idea, refs: s.refs ?? s.slide.cite?.blocks ?? [] }));
const since = (t: number) => ((Date.now() - t) / 1000).toFixed(1);

async function teach(n: number): Promise<Step> {
  const t = Date.now(), at: string[] = [];
  const s = await writeStep(ideas, n - 1, old.sources, old.lang, old.teacher ?? 'meera', old.kind, old.topic ?? '', (_, more) => {
    if (!at.length) at.push(`first words ${since(t)}s`);
    if (!more) at.push(`all lines ${since(t)}s`);
  });
  at.push(`quiz ready ${since(t)}s`);
  s.id = `t${n}`; s.slide.id = `s-t${n}`; s.again.id = `a-t${n}`;
  if (s.quiz.picture) s.quiz.picture.id = `q-t${n}`;
  await Promise.all([s.slide, s.quiz.picture].map(async (x, k) => {
    if (x?.kind !== 'made' || x.visual.type !== 'diagram') return;
    const u = Date.now(); let first = '';
    const ok = await draw(x, () => { first ||= since(u); });
    at.push(`${k ? 'quiz' : 'main'} drawing: first part ${first}s, finished ${since(u)}s${ok ? '' : ', FAILED'}`);
  }));
  console.log(`\n${s.idea}\n  ${at.join('\n  ')}\n  picture: ${s.slide.kind === 'made' ? s.slide.visual.type : ''}`);
  s.slide.lines.forEach((l) => console.log('  - ' + l.caption));
  console.log(`  Q ${s.quiz.ask}  ${s.quiz.options.map((o, i) => (i === s.quiz.answer ? `[${o}]` : o)).join(' / ')}\n  right: ${s.quiz.right.caption}`);
  return s;
}

const steps = await Promise.all(pick.split(',').map((n) => teach(Number(n))));
const out: Lesson = { ...old, id: `${id.slice(0, 8)}-e${pick.replaceAll(',', '').slice(0, 2).padStart(2, '0')}`, teacher: old.teacher ?? 'meera', steps };
fs.writeFileSync(path.join(dir, `${out.id}.json`), JSON.stringify(out));
for (const s of old.sources) {
  const file = path.join(pdfs, `${id}-${s.id}.pdf`);
  if (fs.existsSync(file)) fs.copyFileSync(file, path.join(pdfs, `${out.id}-${s.id}.pdf`));
}
console.log(`\nlesson ${out.id}, cost $${(spent() - before).toFixed(3)}, total $${spent().toFixed(2)}`);
process.exit();
