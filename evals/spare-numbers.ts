/** Claude and its spare on the same work, with the model each really uses for it: right answers, time and cost. About 15 cents. `npx tsx evals/spare-numbers.ts <out folder>` */
import fs from 'node:fs';
import { claude, DIAGRAM_RULES, diagramPrompt, loop, SKETCH } from '../server/claude.ts';
import { breakdown } from '../server/budget.ts';
import { instead, type Need, type Turn } from '../server/spare.ts';
import { cleanSvg, svgProblems } from '../server/svg.ts';

const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
interface Got { ms: number; /** It kept to the scripts it was told to use. */ form?: boolean; first?: number; wrong: string; said: string }
const VOICE = 'You are a warm teacher in a live voice lesson. A learner interrupts with a question. Reply in Hinglish: Hindi words in Devanagari script, English words in Latin script. At most 2 short spoken sentences. No lists. Give the fact itself.';
const indic = /[\u0900-\u097f]/;
const LIVE: [string, RegExp][] = [
  ['Sir agar paani ki jagah tel ho toh pencil zyada mudi dikhegi kya?', /^(?!.*(नहीं|nahi)).*(ज़्यादा|ज्यादा|zyada|more)/i], ['Light glass mein kitni speed se chalti hai?', /2 ?lakh|दो लाख|2,?00,?000|200,?000|2 लाख|2 ?[x×*] ?10/i],
  ['Yeh sab chhodo, Lok Sabha mein kitni seats hain?', /543|550/], ['Chand par wazan kitna ho jaata hai?', /1\/6|6 (guna|गुना)|छठ|one[- ]sixth|sixth|छह|छः|एक बटा/i],
  ['Photosynthesis mein kaunsi gas nikalti hai?', /oxygen|ऑक्सीजन/i], ['Pressure cooker mein khana jaldi kyun pakta hai?', /boiling|temperature|तापमान|उबल|120|heat/i],
  ['Aasman neela kyun dikhta hai?', /scatter|बिखर|blue/i], ['12 ka 15 percent kitna hota hai?', /1\.8|1 point 8|एक point/i],
  ['Current ka unit kya hai aur voltage ka?', /ampere|एम्पीयर|amp/i], ['Dil mein kitne chambers hote hain?', /4|four|चार|chaa?r/i],
];
const WANTS = ['next', 'pause', 'quiz', 'draw', 'example', 'repeat', 'question', 'shorter', 'nothing'], form = { type: 'object', properties: { want: { type: 'string', enum: WANTS } }, required: ['want'], additionalProperties: false };
const SORT_RULES = 'A learner in a live lesson says something, in Hindi, English or a mix. What do they want?\nnext: go on to the next idea\npause: stop for a while\nquiz: be tested\ndraw: a new picture\nexample: another example\nrepeat: the same explanation again\nquestion: they ask about the subject\nshorter: less talking from now on\nnothing: only a sign of listening';
const SORT: [string, string][] = [['aage badho yaar yeh aata hai mujhe', 'next'], ['ek minute ruko mummy bula rahi hai', 'pause'], ['mera test lo iss pe', 'quiz'], ['iska chitra bana ke dikhao na', 'draw'], ['koi aur example do cricket wala', 'example'], ['phir se samjhao, samajh nahi aaya', 'repeat'], ['toh diamond itna kyun chamakta hai?', 'question'], ['itna lamba mat bolo, short mein batao ab se', 'shorter'], ['haan haan', 'nothing'], ['aage mat jao, pehle ek sawal poochho mujhse', 'quiz'], ['accha ruk jao, paani pee ke aata hoon', 'pause'], ['hmm theek hai', 'nothing']];
const TOOLS = [['draw', 'draw a new picture. What it should show, in English'], ['change_plan', 'change how you teach from now on. The wish in English'], ['quiz', 'give a quiz now. About what'], ['go_to', 'go to another idea of the lesson. Which one'], ['save_memory', 'remember a fact about the learner. The fact']].map(([name, description]) => ({ name, description, input_schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } }));
const PLANNER = 'You are the planning teacher in a live lesson about light and refraction. The ideas are: speed of light, refraction, lenses, rainbow. Do everything the learner asks with the tools, in the order they want, and nothing else. After any change of mind, only the last wish counts. Then say one short sentence.';
const PLANS: [string, string][] = [['tel mein pencil ka chitra banao, aur ab se cricket ke example do', 'change_plan draw'], ['mera naam Rohan hai, class 10 mein hoon, yaad rakhna. Ab quiz do', 'quiz save_memory'], ['rainbow pe chalo... nahi ruko, pehle lenses', 'go_to'], ['ek naya chitra banao aur phir quiz le lo', 'draw quiz'], ['ab se chhota bolna, aur rainbow wale idea pe chalo', 'change_plan go_to']];
const PICTURES = [
  { title: 'Pencil paani mein tedhi kyun dikhti hai', brief: 'A pencil in a glass of water. A light ray leaves the tip under water, bends away from the normal at the surface, and reaches an eye above.', labels: ['Hawa', 'Paani'], lines: ['Glass mein pencil dekho.', 'Light paani se hawa mein aate hue mudti hai.', 'Isliye pencil tedhi dikhti hai.'] },
  { title: 'Simple circuit', brief: 'A battery, a switch and a bulb in one closed loop of wire. The current flows round from plus to minus and the bulb glows.', labels: ['Battery', 'Switch', 'Bulb'], lines: ['Yeh battery hai.', 'Switch band karo, raasta poora.', 'Current ghoomta hai aur bulb jalta hai.'] },
];
const user = (text: string): Turn[] => [{ role: 'user', content: text }];
type Way = (label: string, system: string, text: string, need: Need & { sketch?: boolean }) => Promise<string>;
const BY: Record<string, Way> = {
  Claude: (l, s, t, n) => claude(l, s, t, n.sketch ? { model: SKETCH, onText: n.onText } : { eyes: true, quick: true, schema: n.schema, onText: n.onText }),
  'Token Factory': async (l, s, t, n) => (await instead(l, s, user(t), n, {})).text,
};
const rows: { who: string; job: string; got: Got[] }[] = [];
async function each<T>(who: string, job: string, cases: T[], f: (c: T, n: number, label: string) => Promise<Omit<Got, 'ms'> & { ms?: number }>) {
  const got: Got[] = [];
  // One after the other, so that nobody is timed while waiting for their own neighbours.
  for (const [n, c] of cases.entries()) { const t = Date.now(); try { const g = await f(c, n, `numbers ${who} ${job}`); got.push({ ms: Date.now() - t, ...g }); } catch (e) { got.push({ ms: Date.now() - t, wrong: `failed: ${(e as Error).message.slice(0, 120)}`, said: '' }); } }
  rows.push({ who, job, got });
}
const before = breakdown();
await Promise.all(Object.entries(BY).flatMap(([who, ask]) => [
  each(who, 'live', LIVE, async ([q, right], _n, label) => { const t = Date.now(); let first = 0; const said = (await ask(label, VOICE, `Learner: ${q}`, { quick: true, onText: () => { first ||= Date.now() - t; } })).replace(/\s+/g, ' '); return { first, said: `${q} → ${said}`, form: indic.test(said), wrong: right.test(said) ? '' : 'fact missing or wrong' }; }),
  each(who, 'sort', SORT, async ([q, right], _n, label) => { const want = JSON.parse(await ask(label, SORT_RULES, `"${q}"`, { quick: true, schema: form })).want; return { said: `${q} → ${want}`, wrong: want === right ? '' : `should be ${right}` }; }),
  each(who, 'tools', PLANS, async ([q, right], _n, label) => {
    const did: string[] = [], run = async (name: string, input: unknown) => { did.push(name); return `Done: ${name} ${JSON.stringify(input)}`; };
    if (who === 'Claude') await loop(label, PLANNER, q, TOOLS, async (t) => ({ text: await run(t.name, t.input), ok: true }));
    else { const turns = user(q); for (let n = 0; n < 4; n++) { const a = await instead(label, PLANNER, turns, { tools: TOOLS }, {}); if (!a.uses.length) break; const back = []; for (const u of a.uses) back.push({ type: 'tool_result' as const, tool_use_id: u.id, content: await run(u.name, u.input) }); turns.push({ role: 'assistant', content: a.uses.map((u) => ({ type: 'tool_use' as const, ...u })) }, { role: 'user', content: back }); } }
    return { said: `${q} → ${did.join(', ')}`, wrong: [...did].sort().join(' ') === right.split(' ').sort().join(' ') ? '' : `should be ${right}` };
  }),
  each(who, 'drawing', PICTURES, async (d, n, label) => { const t = Date.now(); let first = 0; const svg = cleanSvg(await ask(label, DIAGRAM_RULES, diagramPrompt(d), { sketch: true, onText: () => { first ||= Date.now() - t; } })); if (svg) fs.writeFileSync(`${out}/${who.replace(' ', '-')}-${n + 1}.svg`, svg); const bad = svg ? svgProblems(svg, d.lines.length) : ['not a picture']; return { first, said: d.title, wrong: bad.join(' ') }; }),
]));
const after = breakdown(), mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0, spentOn = (who: string, job: string) => Object.entries(after).filter(([k]) => k.endsWith(`numbers ${who} ${job}`)).reduce((n, [k, v]) => n + v - (before[k] ?? 0), 0);
for (const job of ['live', 'sort', 'tools', 'drawing']) { console.log(`\n== ${job}`); for (const r of rows.filter((x) => x.job === job)) console.log(`${r.who.padEnd(14)} right ${r.got.filter((g) => !g.wrong).length}/${r.got.length}, first word ${mid(r.got.map((g) => g.first ?? 0)) || '-'} ms, all ${mid(r.got.map((g) => g.ms))} ms, slowest ${Math.max(...r.got.map((g) => g.ms))} ms, ${job === 'live' ? `kept the script ${r.got.filter((g) => g.form).length}/${r.got.length}, ` : ''}₹${((spentOn(r.who, job) * 85) / r.got.length).toFixed(4)} each`); }
for (const r of rows) for (const g of r.got) if (g.wrong || r.job === 'live') console.log(`${g.wrong ? '✗' : '✓'} ${r.who} ${r.job}: ${g.said}${g.wrong ? `  [${g.wrong}]` : ''}`);
console.log(`\n$${(['Claude', 'Token Factory'].flatMap((w) => ['live', 'sort', 'tools', 'drawing'].map((j) => spentOn(w, j))).reduce((a, b) => a + b, 0)).toFixed(3)} in all`);
