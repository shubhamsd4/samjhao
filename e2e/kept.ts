/** Makes a new lesson and checks that its first picture arrives in parts, covers every sentence, and is saved with it. About 15 cents. `npx tsx e2e/kept.ts <url> "<topic>"` */
import fs from 'node:fs';
import path from 'node:path';
const [url, topic] = process.argv.slice(2), t = Date.now(), since = () => ((Date.now() - t) / 1000).toFixed(1) + 's', form = new FormData();
form.append('text', topic); form.append('lang', 'hinglish');
const rows = async function* (res: Response) { let rest = ''; const d = new TextDecoder(); for await (const c of res.body as any) { rest += d.decode(c, { stream: true }); const x = rest.split('\n'); rest = x.pop()!; for (const r of x.filter(Boolean)) yield JSON.parse(r); } };
let id = '', job: Promise<string> | null = null, final: any = null;
const picture = async (slide: string) => { let svg = '', was = 0; for await (const r of rows(await fetch(`${url}/api/lessons/${id}/draw/${slide}`, { method: 'POST' }))) { svg = r.svg ?? svg; const n = (svg.match(/data-part=/g) ?? []).length; if (n > was) { was = n; console.log(since(), `part ${n} of the picture`); } } return svg; };
for await (const p of rows(await fetch(`${url}/api/lessons`, { method: 'POST', body: form }))) {
  if (p.type === 'error') throw new Error(p.message);
  if (p.type === 'read') id = p.lesson.id;
  // The learner's browser asks as soon as the first sentence is there.
  if (p.type === 'step' && p.index === 0 && p.step.slide.lines.length && !job) { console.log(since(), 'first sentence', p.step.slide.visual.type); job = picture(p.step.slide.id); }
  if (p.type === 'ready') { final = p.lesson; console.log(since(), 'lesson ready'); }
}
const svg = await job!; await new Promise((r) => setTimeout(r, 500));
const saved = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, `../.data/lessons/${id}.json`), 'utf8')).steps[0].slide, parts = new Set([...svg.matchAll(/data-part="(\d+)"/g)].map((m) => m[1])).size;
const ok = [['a part for every sentence', parts >= final.steps[0].slide.lines.length, `${parts} of ${final.steps[0].slide.lines.length}`], ['saved with the lesson', !!saved.visual.svg, saved.visual.type]] as const;
for (const [a, b, c] of ok) console.log(b ? 'ok  ' : 'FAIL', a, c); console.log('lesson', id); process.exit(ok.every((x) => x[1]) ? 0 : 1);
