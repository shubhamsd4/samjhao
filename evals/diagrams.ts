/** The same five pictures from Claude and from Sarvam 105B, side by side, to be judged by eye. Writes evals/out/diagrams.html */
import fs from 'node:fs';
import path from 'node:path';
import { DIAGRAM_RULES, diagramPrompt, drawDiagram, type DiagramAsk } from '../server/claude.ts';
import { cleanSvg, svgProblems } from '../server/svg.ts';
import { chat } from '../server/sarvam.ts';
const ASK: DiagramAsk[] = [
  { title: 'Paani mein mudti ray', brief: 'A light ray goes from air down into water. The boundary is a horizontal line across the middle, with a dashed vertical normal. In water the ray bends TOWARDS the normal.', labels: ['Air', 'Water', 'Normal'], lines: ['Yeh air aur water ki boundary hai.', 'Ray air se tirchi aati hai.', 'Water mein woh normal ki taraf mud jaati hai.'] },
  { title: 'Plant cell', brief: 'A plant cell with a thick cell wall, a nucleus, a large central vacuole and three green chloroplasts drawn in indigo.', labels: ['Cell wall', 'Nucleus', 'Vacuole', 'Chloroplast'], lines: ['Bahar mazboot cell wall hai.', 'Nucleus cell ko control karta hai.', 'Beech mein bada vacuole paani rakhta hai.', 'Chloroplast khana banata hai.'] },
  { title: 'Series circuit', brief: 'A rectangular circuit with a battery on the left, and two bulbs in series on the top wire. Arrows show current from the positive terminal.', labels: ['Battery', 'Bulb 1', 'Bulb 2'], lines: ['Battery current ko dhakka deti hai.', 'Current pehle bulb se guzarta hai.', 'Phir wahi current doosre bulb se guzarta hai.'] },
  { title: 'Water cycle', brief: 'Sea at bottom left with the sun above it, arrows rising to a cloud at the top, rain falling on a mountain at right, a river running back to the sea.', labels: ['Evaporation', 'Cloud', 'Rain', 'River'], lines: ['Suraj paani ko bhaap banata hai.', 'Bhaap upar cloud banati hai.', 'Pahad par baarish hoti hai.', 'River paani wapas sea mein le jaati hai.'] },
  { title: 'Right triangle', brief: 'A right triangle with legs 3 and 4 and hypotenuse 5, drawn to scale, with the right angle marked at the bottom left.', labels: ['3', '4', '5'], lines: ['Ek side teen hai.', 'Doosri side chaar hai.', 'Sabse lambi side paanch hai.'] },
];
const rows = await Promise.all(ASK.map(async (a) => {
  const run = async (f: () => Promise<string | null>) => { const t = Date.now(); let svg: string | null = null, why = ''; try { svg = await f(); } catch (e) { why = (e as Error).message.slice(0, 80); } const bad = svg ? svgProblems(svg, a.lines.length) : [why || 'no picture']; return { svg, s: ((Date.now() - t) / 1000).toFixed(0), bad }; };
  const [c, s] = await Promise.all([run(() => drawDiagram(a)), run(async () => cleanSvg((await chat<{ svg: string }>({ label: 'diagram', system: DIAGRAM_RULES + '\nPut the whole <svg> element in "svg".', user: diagramPrompt(a), schema: { type: 'object', required: ['svg'], properties: { svg: { type: 'string' } } }, maxTokens: 6000 })).svg))]);
  console.log(`${a.title}: Claude ${c.s}s ${c.bad.length ? c.bad.join('; ') : 'ok'} | Sarvam ${s.s}s ${s.bad.length ? s.bad.join('; ') : 'ok'}`);
  return `<tr><th>${a.title}</th>${[c, s].map((x) => `<td>${x.svg ?? 'none'}</td>`).join('')}</tr>`;
}));
fs.writeFileSync(path.join(import.meta.dirname, 'out/diagrams.html'), `<meta charset="utf-8"><style>body{margin:0;background:#f7d98f;font:20px sans-serif}td{width:560px;border:2px solid #0002}svg{width:560px;height:417px;display:block}th{width:110px}</style><table><tr><th></th><th>Claude Opus 5.6</th><th>Sarvam 105B</th></tr>${rows.join('')}</table>`);
