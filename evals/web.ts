/** Photos and web answers, against the real services. Costs about $0.10. `npx tsx evals/web.ts [photos|answers|choice]` */
import { findPhoto } from '../server/photos.ts';
import { buildLesson, newLesson } from '../server/lesson.ts';
import { reply, wants, type Moment } from '../server/tutor.ts';
import type { Lesson, ReplyPart } from '../shared/types.ts';
import { fixture, suite } from './lib.ts';
const only = process.argv[2] ?? '', on = (n: string) => !only || only === n;

if (on('photos')) {
  const seen: string[] = [];
  const PHOTOS: [string, string, string, RegExp | null][] = [
    ['Mahatma Gandhi portrait', 'A photograph of Mahatma Gandhi', 'Gandhi ji kaun the', /gandhi/i],
    ['Salt March Dandi 1930', 'Gandhi walking with others on the Dandi salt march in 1930', 'Dandi March', /dandi|salt|gandhi/i],
    ['Taj Mahal Agra', 'The Taj Mahal building in Agra', 'Taj Mahal', /taj/i],
    ['Ficus benghalensis banyan tree', 'A banyan tree with hanging roots', 'Bargad ka ped', /banyan|ficus|bargad/i],
    ['Zorblax Quenimator', 'The Zorblax Quenimator machine', 'Zorblax', null],
  ];
  await suite('Photos', 1, PHOTOS.map(([search, shows, title, want]) => ({ name: search, run: async () => {
    const p = await findPhoto({ search, shows, title });
    seen.push(`${search}: ${p ? `${p.file} "${p.title}" by ${p.by || '(not known)'}, ${p.license} ${p.page} | ${p.alt}` : 'none'}`);
    return want ? (p && want.test(`${p.title} ${p.alt}`) && p.page && p.license ? null : `got ${JSON.stringify(p)}`) : p ? `should have found nothing, got ${p.title}` : null;
  } })), 2);
  console.log(seen.join('\n'));
}

const at = (l: Lesson, step = 0): Moment => ({ step, stage: 'teach', line: l.steps[step].slide.lines[0].caption, history: [] });
if (on('answers')) {
  const rows: string[] = [];
  const ask = (l: Lesson, heard: string, searches: boolean) => ({ name: heard, run: async () => {
    const parts: (ReplyPart & { ms: number })[] = [], t = Date.now();
    const r = await reply(l, at(l), heard, (p) => parts.push({ ...p, ms: Date.now() - t }));
    const web = parts.find((p) => p.part === 'web'), lines = parts.filter((p) => p.part === 'line');
    rows.push(`${heard}\n   ${lines.map((p) => `[${(p.ms / 1000).toFixed(1)}s] ${p.part === 'line' && p.line.caption}`).join('\n   ')}\n   ${web?.part === 'web' ? web.sites.map((s) => `${s.name} <${s.url}>`).join(', ') : r.do === 'answer' && r.cite ? `from the source: ${r.cite.quote}` : 'no source'}`);
    const looked = lines.some((p) => p.part === 'line' && /internet/i.test(p.line.caption)) && lines.length > 1;
    if (looked && !web && !/nahi mil|nahin mil|nahi pata|pata nahi|couldn|not find|nahi hai|nahi bata/i.test(lines.map((p) => p.part === 'line' ? p.line.caption : '').join(' '))) return 'gave facts without a source';
    if (looked !== searches) return searches ? 'did not search' : 'searched for nothing';
    return lines.some((p) => p.part === 'line' && /https?:|www\./.test(p.line.caption)) ? 'read out an address' : null;
  } });
  const pdf = fixture('light');
  await suite('Web answers', 0.85, [
    ask(pdf, 'Is saal ka physics Nobel Prize kisko mila?', true),
    ask(pdf, 'ISRO ka sabse naya mission kaun sa hai?', true),
    ask(pdf, 'Aaj Delhi mein petrol ka daam kya hai?', true),
    ask(pdf, 'Glass mein light slow kyun ho jaati hai?', false),
    ask(pdf, 'Refractive index ka matlab kya hai?', false),
    ask(pdf, 'Gandhi ji ka janm kab hua tha?', false),
    ask(pdf, 'Mere mohalle ke Sharma ji ki dukaan aaj kitne baje khulegi, internet pe dekho', true),
  ], 4);
  console.log(rows.join('\n'));
}

if (on('need')) {
  const l = fixture('light'), m = at(l);
  const Q: [string, boolean][] = [['Abhi India ka president kaun hai?', true], ['Internet pe dekh ke batao yeh sach hai kya', true], ['Kal ka cricket match kaun jeeta?', true], ['Sabse naya iPhone kaun sa hai?', true], ['Snell law kisne banaya?', false], ['Samajh nahi aaya, phir se batao', false], ['Paani mein pencil tedhi kyun dikhti hai', false], ['Photosynthesis kya hota hai?', false], ['Do aur example do', false], ['Second world war kab khatam hua?', false], ['Aage badho', false], ['Cricket se samjhao', false], ['Gandhi ji ka janm kab hua tha?', false], ['Newton kaun the?', false], ['Bharat ki population abhi kitni hai?', true], ['Taj Mahal kisne banwaya?', false]];
  await suite('Knowing when to search', 0.9, Q.map(([q, yes]) => ({ name: q, run: async () => { const x = await wants(q, m); return x.web === yes ? null : `web ${x.web}, want ${x.want}`; } })));
}

if (on('choice')) {
  const rows: string[] = [];
  await suite('Photo or drawing', 1, ([['Gandhi ji', true], ['Friction kaise kaam karta hai', false]] as const).map(([topic, photos]) => ({ name: topic, run: async () => {
    const l = newLesson([], 'hinglish');
    await buildLesson(l, topic, () => {}, photos);
    const v = l.steps.filter((s) => s.state === 'full').map((s) => s.slide.kind === 'made' ? s.slide.visual : null);
    rows.push(`${topic}: ${l.steps.map((s) => s.idea).join('; ')}\n   ${v.map((x) => x?.type === 'photo' ? `PHOTO "${x.search}" (${x.shows})` : x?.type).join('\n   ')}`);
    const n = v.filter((x) => x?.type === 'photo').length;
    return photos ? (n >= 1 && n < v.length ? null : `${n} photos of ${v.length}`) : n ? `${n} photos where a drawing teaches better` : null;
  } })));
  console.log(rows.join('\n'));
}
if (on('asked')) {
  const rows: string[] = [];
  const ask = async (l: Lesson, heard: string, m = at(l)) => { const parts: ReplyPart[] = [], t = Date.now(); const r = await reply(l, m, heard, (p) => { parts.push(p); }); const slide = parts.find((p) => p.part === 'slide'); const v = slide?.part === 'slide' && slide.slide.kind === 'made' ? slide.slide.visual : null; rows.push(`${heard} (${Date.now() - t} ms)\n   ${r.do === 'answer' ? r.lines.map((x) => x.caption).join(' ') : r.do}\n   ${v ? `${v.type} ${v.type === 'photo' ? `${v.search} | ${v.shows}` : v.type === 'diagram' ? v.brief : ''}` : 'no slide'}`); return { v, l }; };
  await suite('Photos when asked', 1, [
    { name: 'photo of a thing', run: async () => ((await ask(fixture('light'), 'Prism ki asli photo dikhao na')).v?.type === 'photo' ? null : 'no photo') },
    { name: 'photo of a person', run: async () => ((await ask(fixture('light'), 'Isaac Newton kaise dikhte the, photo dikhao')).v?.type === 'photo' ? null : 'no photo') },
    { name: 'a drawing is still a drawing', run: async () => ((await ask(fixture('light'), 'Light kaise mudti hai, slide pe draw karke dikhao')).v?.type === 'diagram' ? null : 'not a drawing') },
    { name: 'no photos from now on', run: async () => { const l = fixture('light'); await ask(l, 'Photos mat dikhao ab, bas drawing se samjhao'); rows.push(`   wishes: ${JSON.stringify(l.wishes)}`); if (!l.wishes?.length) return 'not remembered'; const { v } = await ask(l, 'Taj Mahal ke baare mein ek slide banao'); return v?.type === 'photo' ? 'showed a photo anyway' : null; } },
  ], 2);
  console.log(rows.join('\n'));
}
process.exit();
