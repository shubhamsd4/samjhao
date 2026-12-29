/** A page where the teacher and the learner move the same 3D model, by voice or by hand. */
import '@fontsource-variable/schibsted-grotesk';
import './play.css';
import './body.css';
import { BODIES, settle, type Beat, type View } from '../../shared/play/bodies.ts';
import { moment, sounds } from '../../shared/play/beat.ts';
import { Mic } from '../lib/mic.ts';
import { Heart3D, probe } from './heart3d.ts';

const root = document.getElementById('body')!, body = BODIES[root.dataset.body!], lang = 'hi';
root.innerHTML = `<header><b>Samjhao</b><a href="/play.html">Baaki scenes</a></header>
<main><section class="world"><canvas aria-label="${body.name} ka 3D model. Ghumane ke liye drag karo."></canvas><svg class="lines" aria-hidden="true"></svg><div class="names"></div><div class="top"><h1>${body.ask}</h1><div class="chips"><div><span>Dhadkan</span><b class="n-beat"></b></div><div><span>Khoon, lagbhag</span><b class="n-flow"></b></div></div></div><canvas class="ecg" aria-hidden="true"></canvas><div class="wait">Dil aa raha hai…</div></section>
<section class="desk"><div class="say" aria-live="polite"><button class="sound" aria-pressed="false">Awaaz off</button><p></p></div><div class="hands"><div class="sliders"></div></div><div class="tries">${body.tries.map((t) => `<button>${t}</button>`).join('')}</div>
<form class="ask"><button type="button" class="mic" aria-pressed="false">Bolo</button><input name="q" aria-label="Teacher se poochho" placeholder="Bolo ya likho: mitral valve dikhao" maxlength="300" autocomplete="off"><button>Poochho</button></form></section></main>
<footer>3D model: <a href="${body.source}" target="_blank" rel="noopener">${body.credit}</a> (${body.licence}, rang aur harkat humne jodi)</footer>`;
const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector(q) as T;
const world = $('.world'), say = $('.say p'), form = $<HTMLFormElement>('.ask'), sound = $<HTMLButtonElement>('.sound'), micButton = $<HTMLButtonElement>('.mic'), wait = $('.wait'), names = $('.names'), lines = $<SVGSVGElement>('.lines'), ecg = $<HTMLCanvasElement>('.ecg');
const view = new Heart3D($<HTMLCanvasElement>('canvas'), body), now: Record<string, number> = Object.fromEntries(body.knobs.filter((k) => !k.free).map((k) => [k.id, k.value])), inputs = new Map<string, HTMLInputElement>();

function put(id: string, x: number) {
  now[id] = x; const k = body.knobs.find((k) => k.id === id)!, i = inputs.get(id)!; i.value = String(x); i.style.setProperty('--at', `${((x - k.min) / (k.max - k.min)) * 100}%`); i.parentElement!.querySelector('output')!.textContent = `${Math.round(x)}${k.unit}`;
  view.bpm = now.beat; view.open = now.open / 100; view.speed = now.speed / 100; $('.n-beat').textContent = `${Math.round(now.beat)} /min`; $('.n-flow').textContent = `${((now.beat * 70) / 1000).toFixed(1)} L/min`;
}
for (const k of body.knobs.filter((k) => !k.free)) {
  const l = document.createElement('label'), n = document.createElement('span'), o = document.createElement('output'), i = document.createElement('input'); n.textContent = k.label; i.type = 'range'; i.min = String(k.min); i.max = String(k.max); i.step = '1'; i.setAttribute('aria-label', k.label);
  i.oninput = () => { moves++; put(k.id, Number(i.value)); }; l.append(n, o, i); $('.sliders').append(l); inputs.set(k.id, i);
}
/** Goes up when someone else takes over a knob or the lesson. */
let moves = 0, turn = 0, voiceOn = false, clip: HTMLAudioElement | null = null, ears: Mic | null = null, audio: AudioContext | null = null;
async function glide(set: Beat['set']) {
  const mine = ++moves, from = set.map((s) => now[s.id]), t0 = performance.now();
  for (let k = 0; k < 1; ) { await new Promise(requestAnimationFrame); if (mine !== moves) return; k = Math.min(1, (performance.now() - t0) / 1100); const e = k * k * (3 - 2 * k); set.forEach((s, n) => put(s.id, from[n] + (s.to - from[n]) * e)); }
}

const tags = new Map(body.parts.map((p) => { const b = document.createElement('button'), l = document.createElementNS('http://www.w3.org/2000/svg', 'path'); b.textContent = p.name; b.onclick = () => pick(view.part === p.id ? '' : p.id); names.append(b); lines.append(l); return [p.id, { b, l, y: NaN }] as [string, { b: HTMLButtonElement; l: SVGPathElement; y: number }]; }));
function pick(part: string) { view.show(part, !!part); }
view.onPick = pick;
/** Names stand at the sides, in the order of their parts, so they never lie on each other. */
function label() {
  const w = world.clientWidth, h = world.clientHeight, narrow = w < 700, side: Record<'l' | 'r', { id: string; x: number; y: number }[]> = { l: [], r: [] };
  for (const p of body.parts) { const s = view.spot(p.id)!, t = tags.get(p.id)!, on = p.id === view.part || (!narrow && !s.hidden && (!view.part || ['ra', 'rv', 'la', 'lv'].includes(p.id))); t.b.hidden = !on; t.l.style.display = on ? '' : 'none'; t.b.classList.toggle('lit', p.id === view.part); if (on) side[s.x < w * 0.5 ? 'l' : 'r'].push({ id: p.id, x: s.x, y: s.y }); else t.y = NaN; }
  for (const k of ['l', 'r'] as const) {
    const list = side[k].sort((a, b) => a.y - b.y), gap = 46, top = narrow ? 20 : 120, low = h - 110; let last = top - gap;
    const ys = list.map((a) => (last = Math.max(last + gap, Math.min(low, a.y)))); const over = Math.max(0, last - low);
    list.forEach((a, n) => {
      const t = tags.get(a.id)!, want = ys[n] - over; t.y = Number.isNaN(t.y) ? want : t.y + (want - t.y) * 0.12;
      const edge = Math.min(w * 0.31, 380), x = k === 'l' ? Math.max(12 + t.b.offsetWidth, w / 2 - edge) : Math.min(w - 12 - t.b.offsetWidth, w / 2 + edge); t.b.style.transform = `translate(${k === 'l' ? x - t.b.offsetWidth : x}px, ${t.y - 18}px)`;
      t.l.setAttribute('d', `M${x + (k === 'l' ? 6 : -6)} ${t.y} L${a.x} ${a.y}`); t.l.classList.toggle('lit', a.id === view.part);
    });
  }
}

/** A line that runs with the beat, as in a hospital. */
const trace: number[] = [];
function draw(dt: number) {
  const c = ecg.getContext('2d')!, r = Math.min(2, devicePixelRatio), w = (ecg.width = ecg.clientWidth * r), h = (ecg.height = ecg.clientHeight * r), most = 420, n = Math.max(1, Math.round(dt * view.speed * 120)); for (let i = n - 1; i >= 0; i--) { const at = view.phase - (i / 120) * (view.bpm / 60); trace.push(moment(at - Math.floor(at), view.bpm).ecg); } while (trace.length > most) trace.shift();
  c.lineWidth = 2 * r; c.lineJoin = 'round'; const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#6ee7a800'); g.addColorStop(0.5, '#6ee7a8aa'); g.addColorStop(1, '#a9ffd0'); c.strokeStyle = g; c.beginPath();
  trace.forEach((v, i) => c.lineTo((w * (most - trace.length + i)) / most, h * 0.78 - v * h * 0.62)); c.stroke();
}
/** The two sounds of a heart: its valves shutting. */
function thump(first: boolean) {
  if (!voiceOn || !audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(), loud = (clip && !clip.paused ? 0.05 : 0.22) * (first ? 1 : 0.7);
  o.frequency.setValueAtTime(first ? 62 : 84, t); o.frequency.exponentialRampToValueAtTime(first ? 36 : 50, t + 0.12); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + (first ? 0.16 : 0.11)); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.2);
}

const voice = async (text: string) => { const r = await fetch('/api/speech', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, lang, teacher: '' }) }); if (!r.ok) throw new Error('voice'); return URL.createObjectURL(await r.blob()); };
function hush() { turn++; clip?.pause(); clip = null; }
/** Says an answer step by step. Each step moves the model as its words begin. */
let seen: View = { part: '', at: { ...now }, hide: [] };
async function teach(steps: Beat[]) {
  hush(); const mine = turn, clips = voiceOn ? steps.map((s) => voice(s.say).catch(() => '')) : [];
  for (const [n, s] of steps.entries()) {
    const src = await clips[n]; if (mine !== turn) return;
    say.textContent = s.say; seen = settle(body, [s], { ...seen, at: { ...seen.at, ...now } })[0]; void glide(Object.entries(seen.at).filter(([id]) => inputs.has(id)).map(([id, to]) => ({ id, to }))); view.open = seen.at.open / 100; view.hidden = new Set(seen.hide); view.show(seen.part, true, seen.at);
    if (src) await new Promise<void>((done) => { const a = (clip = new Audio(src)); a.onended = a.onerror = a.onpause = () => done(); a.play().catch(() => done()); });
    else await new Promise((done) => setTimeout(done, 1400 + s.say.length * 62));
    if (mine !== turn) return;
  }
}
async function ask(heard: string) {
  hush(); const mine = turn; say.textContent = '…'; const t0 = performance.now();
  try {
    const r = await fetch('/api/play/body', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ body: body.id, now, part: view.part, heard, lang }) }), a = await r.json(); if (!r.ok) throw new Error(r.status === 402 ? a.error : '');
    if (mine !== turn) return; (window as any).took = Math.round(performance.now() - t0); if (!a.steps.length) throw new Error('');
    await teach(a.steps);
  } catch (e) { if (mine === turn) say.textContent = (e as Error).message || 'Jawab nahi aa paya. Ek baar aur poochho.'; }
}
root.querySelectorAll<HTMLButtonElement>('.tries button').forEach((b) => { b.onclick = () => void ask(b.textContent!); });
form.onsubmit = (e) => { e.preventDefault(); const i = form.q as HTMLInputElement, t = i.value.trim(); if (t) { i.value = ''; void ask(t); } };
function setVoice(on: boolean) { voiceOn = on; sound.setAttribute('aria-pressed', String(on)); sound.textContent = on ? 'Awaaz on' : 'Awaaz off'; if (on) { audio ??= new AudioContext(); void audio.resume(); } else clip?.pause(); }
sound.onclick = () => setVoice(!voiceOn);
function listening(on: boolean) { micButton.setAttribute('aria-pressed', String(on)); micButton.textContent = on ? 'Sun rahe hain' : 'Bolo'; if (!on) { ears?.close(); ears = null; } }
micButton.onclick = async () => {
  if (ears) return listening(false);
  setVoice(true); const box = form.q as HTMLInputElement;
  ears = new Mic(lang, {
    start() {}, level() {}, back() {},
    // A few words are enough for the teacher to stop and listen.
    partial(t) { box.value = t; if (t.split(/\s+/).length > 1 && clip && !clip.paused) hush(); },
    final(t) { box.value = ''; if (t) void ask(t); },
    lost(why) { say.textContent = why === 'blocked' ? 'Mic band hai. Browser mein mic allow karo, ya likh kar poochho.' : 'Internet dheema hai. Likh kar poochho.'; if (why === 'blocked') listening(false); },
  });
  const mine = ears; listening(true); ears = mine; mine.terms(body.parts.map((p) => p.en)); await mine.open();
};

let was = performance.now(), ready = false;
function tick(t: number) {
  const dt = Math.min(0.05, (t - was) / 1000), before = view.phase; was = t;
  if (ready) { view.frame(dt); label(); draw(dt); sounds(view.bpm).forEach((s, n) => { if (before < s && view.phase >= s) thump(n === 0); }); }
  requestAnimationFrame(tick);
}
new ResizeObserver(() => view.size(world.clientWidth, world.clientHeight)).observe(world);
body.knobs.filter((k) => !k.free).forEach((k) => put(k.id, k.value)); (window as any).heart = { view, ask, teach, put, pick, now, probe: () => probe(view) };
view.size(world.clientWidth, world.clientHeight);
view.load().then(() => { view.show(''); ready = true; wait.hidden = true; }, (e) => { console.error(e); wait.textContent = 'Model nahi khul paya. Page dobara kholo.'; });
requestAnimationFrame(tick);
