/** The same pictures from different models, with times and costs, to be judged by eye. `npx tsx evals/pictures.ts <lesson id>` */
import fs from 'node:fs';
import path from 'node:path';
import { spent } from '../server/budget.ts';
import { claude, DIAGRAM_RULES, diagramPrompt } from '../server/claude.ts';
import { cleanSvg, svgProblems } from '../server/svg.ts';
import type { Lesson } from '../shared/types.ts';

const l = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../.data/lessons/${process.argv[2]}.json`), 'utf8')) as Lesson;
const WAYS = [['claude-haiku-5-5', 'low'], ['claude-haiku-5-5', 'medium'], ['claude-sonnet-5-6', 'low']] as const;
const rows: string[] = [];
for (const s of l.steps) {
  if (s.slide.kind !== 'made' || s.slide.visual.type !== 'diagram') continue;
  const v = s.slide.visual, ask = { title: s.slide.title, brief: v.brief, labels: v.labels, lines: s.slide.lines.map((x) => x.caption) };
  const cells = [`<td>Opus<br>${v.svg}</td>`];
  for (const [model, effort] of WAYS) {
    const t = Date.now(), before = spent();
    let first = 0;
    const onText = (x: string) => { if (!first && x.includes('</g>')) first = Date.now() - t; };
    const raw = await claude('diagram', DIAGRAM_RULES, diagramPrompt(ask), { model, effort, onText }).catch((e) => String(e));
    const svg = cleanSvg(raw), bad = svg ? svgProblems(svg, ask.lines.length) : ['no picture', raw.slice(0, 200)];
    const note = `${model} ${effort}: first part ${(first / 1000).toFixed(1)}s, all ${((Date.now() - t) / 1000).toFixed(1)}s, $${(spent() - before).toFixed(4)} ${bad.join(' ')}`;
    console.log(note);
    cells.push(`<td>${note}<br>${svg ?? ''}</td>`);
  }
  rows.push(`<tr>${cells.slice(0, 2).join('')}</tr><tr>${cells.slice(2).join('')}</tr>`);
}
fs.writeFileSync(path.join(import.meta.dirname, 'out/pictures.html'), `<meta charset="utf-8"><style>body{margin:0;background:#f7d98f;font:15px sans-serif}td{width:700px;vertical-align:top;border:2px solid #0002}svg{width:690px;height:510px;display:block}</style><table>${rows.join('')}</table>`);
process.exit();
