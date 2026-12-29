/** A page of its own to try scenes that can be played with. */
import '@fontsource-variable/schibsted-grotesk';
import './play.css';
import { Model, readRow, type Row } from '../../shared/play/scene.ts';
import { Graph, View } from './view.ts';

const root = document.getElementById('play')!, NAMES: Record<string, string> = { carrom: 'Carrom', plant: 'Paudha', interest: 'Byaaj', heart: 'Dil', price: 'Pyaaz', history: 'Silk Road' };
root.innerHTML = `<header><b>Samjhao</b><form><input name="topic" aria-label="Kya samajhna hai?" placeholder="Kuch bhi likho: jaise, naav doobti kyun nahi?" maxlength="300" autocomplete="off"><button>Banao</button></form><nav aria-label="Bani hui duniya">${Object.entries(NAMES).map(([k, n]) => `<button data-n="${k}">${n}</button>`).join('')}</nav></header>
<main><section class="world"><svg class="stage" role="img"></svg><div class="top"><h1></h1><div class="chips"></div></div><div class="wait" hidden></div></section>
<aside hidden><h2></h2><svg class="graph"></svg></aside>
<section class="desk"><div class="say" aria-live="polite"><button class="sound" aria-pressed="false" title="Awaaz">Awaaz off</button><p></p></div><div class="hands"><div class="sliders"></div><button class="act" hidden></button></div><div class="tries"></div>
<form class="ask" hidden><input name="q" aria-label="Teacher se poochho" placeholder="Teacher se poochho: agar dhoop na ho toh?" maxlength="300" autocomplete="off"><button>Poochho</button></form></section></main><footer></footer>`;
const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector(q) as T;
const stage = $<SVGSVGElement>('.stage'), chips = $('.chips'), wait = $('.wait'), title = $('h1'), aside = $('aside'), sliders = $('.sliders'), act = $<HTMLButtonElement>('.act'), tries = $('.tries'), say = $('.say p'), foot = $('footer'), sound = $<HTMLButtonElement>('.sound'), askForm = $<HTMLFormElement>('.ask'), topicForm = $<HTMLFormElement>('header form');

let model = new Model(), view: View, graph: Graph | null = null, numbers = new Map<string, HTMLElement>(), inputs = new Map<string, HTMLInputElement>(), going = 0, stop: AbortController | null = null, voiceOn = false, clip: HTMLAudioElement | null = null, spoke = 0, line = 0;
const lang = 'hi';
async function speak(text: string) {
  say.textContent = text; spoke = performance.now();
  const mine = ++line; clip?.pause();
  if (!voiceOn) return;
  try {
    const r = await fetch('/api/speech', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, lang, teacher: '' }) });
    const blob = await r.blob(); if (!r.ok || mine !== line) return;
    clip = new Audio(URL.createObjectURL(blob)); await clip.play();
  } catch { /* the words are on the screen */ }
}
const shown = (r: Extract<Row, { k: 'var' }>) => `${Number(model.get(r.id).toFixed(3)).toLocaleString('en-IN')}${r.unit ? ` ${r.unit}` : ''}`;
function refresh() { for (const r of model.rows) if (r.k === 'var') { const i = inputs.get(r.id); if (!i) continue; const v = model.get(r.id); if (Number(i.value) !== v) i.value = String(v); i.style.setProperty('--at', `${((v - r.min) / (r.max - r.min)) * 100}%`); i.parentElement!.querySelector('output')!.textContent = shown(r); } }
/** The learner moves something. In a scene that waits, things go back to where they begin. */
function change(id: string, x: number) { going++; model.set(id, x); if (!model.live && !model.running) model.reset(); refresh(); }

function add(r: Row) {
  model.add(r); view.add(r);
  if (r.k === 'scene') { title.textContent = r.ask || r.title; wait.hidden = true; }
  if (r.k === 'var' && !inputs.has(r.id)) {
    const l = document.createElement('label'), i = document.createElement('input'), n = document.createElement('span'), o = document.createElement('output');
    n.textContent = r.label; i.type = 'range'; i.min = String(r.min); i.max = String(r.max); i.step = String(r.step || (r.max - r.min) / 100); i.value = String(r.value); i.setAttribute('aria-label', r.label);
    i.addEventListener('input', () => change(r.id, Number(i.value))); l.append(n, o, i); sliders.append(l); inputs.set(r.id, i); refresh();
  }
  if (r.k === 'number') { let c = numbers.get(r.id); if (!c) { c = document.createElement('div'); c.innerHTML = '<span></span><b></b>'; chips.append(c); numbers.set(r.id, c); } c.firstElementChild!.textContent = r.label; }
  if (r.k === 'graph') { graph = new Graph($<SVGSVGElement>('.graph'), model, r); aside.hidden = false; $('aside h2').textContent = r.title; root.querySelector('main')!.classList.add('with-graph'); }
  if (r.k === 'act') { act.hidden = model.live; act.textContent = r.label; act.onclick = () => { going++; model.go(r.set); refresh(); }; }
  if (r.k === 'try') { const old = [...tries.children].find((b) => b.textContent === r.label); const b = document.createElement('button'); b.textContent = r.label; b.onclick = () => void show(r); if (old) old.replaceWith(b); else tries.append(b); }
}
/** The teacher moves the sliders, seen by the learner, and then starts it. */
async function show(r: { say: string; set?: Record<string, string | number>; go?: boolean }) {
  const mine = ++going; void speak(r.say);
  const to = Object.entries(r.set ?? {}).map(([id, x]) => [id, model.get(id), model.value(x)] as const);
  if (!model.live) model.reset();
  for (let k = 0; k < 1; ) {
    const t0 = performance.now(); await new Promise(requestAnimationFrame); if (mine !== going) return;
    k = Math.min(1, k + (performance.now() - t0) / 900); const e = k * k * (3 - 2 * k);
    for (const [id, a, b] of to) model.set(id, a + (b - a) * e); if (!model.live && !model.running) { model.reset(); } refresh();
  }
  const a = model.rows.find((x) => x.k === 'act') as Extract<Row, { k: 'act' }> | undefined;
  if (!model.live && r.go !== false) { model.go(a?.set); for (const [id, , b] of to) model.set(id, b); refresh(); }
}
function fresh() {
  going++; line++; clip?.pause(); model = new Model(); graph = null; numbers = new Map(); inputs = new Map(); stage.replaceChildren(); view = new View(stage, model, change);
  for (const e of [chips, sliders, tries]) e.replaceChildren(); act.hidden = true; aside.hidden = true; askForm.hidden = true; say.textContent = ''; title.textContent = ''; foot.textContent = ''; root.querySelector('main')!.classList.remove('with-graph');
}
export async function make(topic: string, by = new URLSearchParams(location.search).get('by') ?? '') {
  stop?.abort(); stop = new AbortController(); fresh(); wait.hidden = false; wait.textContent = 'Duniya ban rahi hai…';
  const t0 = performance.now(), sec = () => ((performance.now() - t0) / 1000).toFixed(1), at: Record<string, string> = {};
  try {
    const r = await fetch('/api/play', { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic, lang, model: by }) });
    if (!r.ok) throw new Error((await r.json()).error);
    const from = r.body!.pipeThrough(new TextDecoderStream()).getReader(); let rest = '';
    for (;;) {
      const { value, done } = await from.read(); if (done) break;
      const lines = (rest + value).split('\n'); rest = lines.pop()!;
      for (const l of lines) {
        const x = JSON.parse(l);
        if (x.k === 'error') throw new Error(x.message);
        if (x.k === 'ready') { at.ready ??= sec(); askForm.hidden = false; continue; }
        if (x.k === 'sweep') { model.rows = model.rows.filter((r) => r.k !== 'when' && r.k !== 'tell'); continue; }
        if (x.k === 'done') { at.done = sec(); continue; }
        const row = readRow(l); if (!row) continue;
        add(row); if (row.k === 'scene') at.first ??= sec(); if (row.k === 'thing') at.thing ??= sec(); if (row.k === 'var') at.slider ??= sec();
      }
      foot.textContent = `Pehli jhalak ${at.first ?? '…'} s, pehli cheez ${at.thing ?? '…'} s, poora tayaar ${at.ready ?? '…'} s`;
    }
    (window as any).took = at;
  } catch (e) { if ((e as Error).name === 'AbortError') return; wait.hidden = false; wait.textContent = (e as Error).message; }
}
function load(rows: unknown[]) { fresh(); rows.forEach((x) => { const r = readRow(JSON.stringify(x)); if (r) add(r); }); askForm.hidden = false; }
(window as any).play = { load, get model() { return model; }, make };

let was = performance.now();
function tick(now: number) {
  const said = model.step((now - was) / 1000); was = now;
  // What the learner made happen matters more than the last words, but the teacher doesn't cut itself off at once.
  if (said.length && now - spoke > 2500) void speak(said[0]);
  view.frame(now); graph?.frame();
  for (const r of model.rows) if (r.k === 'number') { const b = numbers.get(r.id)?.lastElementChild, t = model.text(r.be); if (b && b.textContent !== t) b.textContent = t; }
  if (model.rows.some((r) => r.k === 'when')) refresh();
  requestAnimationFrame(tick);
}
topicForm.onsubmit = (e) => { e.preventDefault(); const t = String(new FormData(topicForm).get('topic')).trim(); if (t) void make(t); };
root.querySelectorAll<HTMLButtonElement>('nav button').forEach((b) => { b.onclick = async () => { stop?.abort(); const made = (await import('../../shared/play/made.json')).default as unknown as Record<string, unknown[]>; load(made[b.dataset.n!]); foot.textContent = 'Yeh AI ne pehle bana rakha hai. Upar kuch bhi likho aur naya banao.'; }; });
sound.onclick = () => { voiceOn = !voiceOn; sound.setAttribute('aria-pressed', String(voiceOn)); sound.textContent = voiceOn ? 'Awaaz on' : 'Awaaz off'; if (!voiceOn) clip?.pause(); else if (say.textContent) void speak(say.textContent); };
askForm.onsubmit = async (e) => {
  e.preventDefault(); const i = askForm.q as HTMLInputElement, heard = i.value.trim(); if (!heard) return;
  i.value = ''; say.textContent = '…'; const t0 = performance.now();
  try {
    const now = Object.fromEntries(model.rows.flatMap((r) => (r.k === 'var' ? [[r.id, model.get(r.id)]] : [])));
    const r = await fetch('/api/play/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rows: model.rows, now, heard, lang }) }), a = await r.json(); if (!r.ok) throw new Error(a.error);
    foot.textContent = `Jawab ${((performance.now() - t0) / 1000).toFixed(1)} s mein`; void show({ say: a.say, set: Object.fromEntries(a.set.map((s: any) => [s.id, s.to])), go: a.go });
  } catch (x) { say.textContent = /limit/.test((x as Error).message) ? (x as Error).message : 'Jawab nahi aa paya. Ek baar aur poochho.'; }
};
fresh(); title.textContent = 'Kya khel ke samajhna hai?'; requestAnimationFrame(tick);
