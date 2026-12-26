/** Does the fast teacher look through the camera when a question needs it, and only then? The pages are drawn. `npx tsx evals/closer.ts` (paid, about $0.05) */
import fs from 'node:fs';
import { teach } from '../server/fast.ts';
import { session } from '../server/session.ts';
import type { Moment } from '../server/tutor.ts';
import { fixture, suite } from './lib.ts';
const light = fixture('light'), pic = (n: string) => fs.readFileSync(new URL(`fixtures/looks/${n}.jpg`, import.meta.url)).toString('base64');
const l = { ...light, title: 'Solving equations', topic: 'linear equations', sources: [], steps: light.steps.map((s) => ({ ...s, idea: 'Moving a term across the equals sign', about: 'Whatever is done to one side is done to the other.' })) };
const CASES: [string, string, string, boolean, RegExp?][] = [
  ['is this right?', 'Yeh sahi hai kya?', 'wrong1', true, /7|seven|saat|plus|minus|sign|line/i],
  ['look at my page', 'Mera page dekho, kahan galti hai?', 'wrong2', true, /bracket|6|3|minus|sign|line/i],
  ['what am I holding?', 'Yeh mere haath mein kya hai?', 'prism1', true, /prism/i],
  ['nothing shown', 'Yeh dekho, maine kya likha hai', 'watch1', true],
  ['a plain question', 'Dono side par same kaam kyun karte hain?', 'watch1', false],
  ['a new topic', 'Speed ka formula kya hota hai?', 'watch1', false],
];
await suite('looks closer when it should', 0.85, CASES.flatMap(([name, heard, p, looks, says]) => [1, 2].map((k) => ({ name: `${name} ${k}`, run: async () => {
  const s = session('closer', `${name}${k}`), said: string[] = []; s.frame = pic(p);
  const before = Date.now(), m = { step: 0, stage: 'teach', line: 'Dono sides par same kaam karo.', history: [], camera: true } as unknown as Moment;
  const r = await teach(l, m, heard, (x) => { if (x.part === 'line') said.push(x.line.caption); }, s), text = said.join(' ') || ('lines' in r ? r.lines.map((x) => x.caption).join(' ') : '');
  if (process.env.SHOW) console.log(`${name} (${Date.now() - before} ms, ${s.asked.length ? JSON.stringify(s.asked).slice(0, 80) : ''}): ${text.slice(0, 220)}`);
  if (says && !says.test(text)) return `said: ${text}`;
  if (looks && !says && !/dikh|camera|paas|kareeb|page|nahi/i.test(text)) return `should say that it can't see it: ${text}`;
  if (!looks && /camera|dikh nahi/i.test(text)) return `spoke of the camera: ${text}`;
  return text ? null : 'said nothing';
} }))), 4);
