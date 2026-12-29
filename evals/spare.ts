/** Which Token Factory model can stand in for Claude: live answers, sorting, tools and drawings. About 15 cents. `npx tsx evals/spare.ts <out folder>` */
import fs from 'node:fs';
import { spent } from '../server/budget.ts';
import { instead, type Need, type Spare, type Turn } from '../server/spare.ts';
import { DIAGRAM_RULES, diagramPrompt } from '../server/claude.ts';
import { cleanSvg, svgProblems } from '../server/svg.ts';

const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const MODELS = ['gemma4', 'glm5.3-flash', 'glm5.3', 'deepseekv4.1-flash-1214'] as Spare[], before = spent();
const VOICE = 'You are a warm teacher in a live voice lesson on light and refraction. Reply in natural Hinglish as spoken (Hindi in Devanagari, English words in Latin). 1 or 2 short sentences, no lists.';
const TOOLS = [['draw', 'draw a new picture. What it should show'], ['change_plan', 'change how you teach from now on'], ['quiz', 'give a quiz now']].map(([name, description]) => ({ name, description, input_schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } }));
const DIAGRAM = { title: 'Pencil paani mein tedhi kyun dikhti hai', brief: 'A pencil in a glass of water. A light ray leaves the tip under water, bends away from the normal at the surface, and reaches an eye above.', labels: ['Hawa', 'Paani'], lines: ['Glass mein pencil dekho.', 'Light paani se hawa mein aate hue mudti hai.', 'Isliye pencil tedhi dikhti hai.'] };
const jobs: [string, string, Turn[], Need][] = [
  ['live', VOICE, [{ role: 'user', content: 'Learner: sir lekin agar paani ki jagah tel ho toh pencil zyada mudi dikhegi kya?' }], { quick: true }],
  ['live2', VOICE, [{ role: 'user', content: 'Learner: yaar kuch samajh nahi aa raha, bore ho raha hoon' }], { quick: true }],
  ['json', 'Sort what the learner says.', [{ role: 'user', content: 'Learner: "nahi ruko, pehle quiz do phir aage chalna"' }], { quick: true, schema: { type: 'object', properties: { wants: { type: 'array', items: { type: 'string', enum: ['quiz', 'next', 'pause', 'explain'] } }, clear: { type: 'boolean' } }, required: ['wants', 'clear'], additionalProperties: false } }],
  ['tools', 'You are the planning teacher. Do everything the learner asks with the tools, in order, then say one short sentence.', [{ role: 'user', content: 'Learner: ek naya chitra banao tel mein pencil ka, aur ab se cricket ke example do' }], { tools: TOOLS }],
  ['drawing', DIAGRAM_RULES, [{ role: 'user', content: diagramPrompt(DIAGRAM) }], {}],
];
const rows = await Promise.all(MODELS.flatMap((m) => jobs.map(async ([name, system, turns, need]) => {
  const t = Date.now(), end: { inr?: number } = {};
  let first = 0;
  try {
    const a = await instead(`trial ${m}`, system, turns, { ...need, model: m, ms: 80_000, ...(need.schema || need.tools ? {} : { onText: () => { first ||= Date.now() - t; } }) }, end);
    let say = a.text.replace(/\s+/g, ' ');
    if (name === 'drawing') { const svg = cleanSvg(a.text); fs.writeFileSync(`${out}/${m}.svg`, svg ?? a.text); say = svg ? `problems: ${svgProblems(svg, 3).join(' ') || 'none'}` : 'not an svg'; }
    return [m, name, `${first || '-'}/${Date.now() - t} ms`, `₹${end.inr!.toFixed(3)}`, `${say.slice(0, 260)} ${a.uses.map((u) => `${u.name}(${JSON.stringify(u.input)})`).join(' ')}`];
  } catch (e) { return [m, name, `${Date.now() - t} ms`, '', `FAILED ${(e as Error).message.slice(0, 160)}`]; }
})));
for (const [name] of jobs) { console.log(`\n== ${name}`); for (const r of rows) if (r[1] === name) console.log(`${r[0]} | ${r[2]} | ${r[3]}\n   ${r[4]}`); }
console.log(`\n$${(spent() - before).toFixed(3)}`);
