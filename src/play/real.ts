/** A cinematic picture that behaves like the real thing: pictures give the look, plain physics gives the movement. */
import './real.css';

const W = 1536, H = 1024;
const root = document.getElementById('real')!;
root.innerHTML = `<canvas width="${W}" height="${H}" role="img"></canvas><nav class="tabs"><button data-s="boat">Naav kyun doobti hai</button><button data-s="flood">Baadh kaise aati hai</button></nav><section class="panel"><p class="say" aria-live="polite"></p><div class="rows"></div></section>`;
const canvas = root.querySelector('canvas')!, g = canvas.getContext('2d')!, say = root.querySelector<HTMLElement>('.say')!, rows = root.querySelector<HTMLElement>('.rows')!;
const load = (name: string) => { const i = new Image(); i.src = '/real/' + name; return i; };
const pic = { tank: load('tank.jpg'), hull: load('hull.png'), stone: load('stone.png'), dry: load('flood-0.jpg'), wet: load('flood-1.jpg') };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

interface Slider { name: string; min: number; max: number; at: number; show: (v: number) => string }
interface Scene { alt: string; /** Which part stays in view when the screen crops the picture. */ keep: string; needs: HTMLImageElement[]; sliders: Slider[]; draw: (v: number[], t: number, dt: number) => string; tap?: (v: number[]) => void }

// ---- The boat. Sizes in kilograms and litres; the hull is full to the rim at HOLDS litres.
const LINE = 522, FLOOR = 905, EMPTY = 150, HOLDS = 1300, STONE = 60, S = 0.62, HX = W / 2;
const RIM = 452, KEEL = 641, DEEP = (KEEL - RIM) * S;
const rimAt = (x: number) => RIM - 78 * ((x - 768) / 690) ** 2;
const SPOTS = [[10, 0], [8, 1], [5, 2], [2, 3]].flatMap(([n, row]) => Array.from({ length: n }, (_, i) => ({ x: 768 + (i - (n - 1) / 2) * 108 + (row % 2) * 9, up: row * 56, turn: Math.sin(i * 7 + row * 3) * 0.3, size: 0.36 + 0.05 * Math.sin(i * 5 + row) })).sort((a, b) => Math.abs(a.x - 768) - Math.abs(b.x - 768)));
let keel = LINE + 20, speed = 0, tilt = 0, sunk = false; const drop: number[] = SPOTS.map(() => 0);
const wave = (x: number, t: number) => calm ? 0 : Math.sin(x / 90 + t * 1.6) * 2.4 + Math.sin(x / 37 - t * 2.3) * 1.2;

function arrow(x: number, y: number, len: number, colour: string, text: string) {
  if (Math.abs(len) < 14) return;
  g.save(); g.shadowColor = '#0007'; g.shadowBlur = 10; g.strokeStyle = g.fillStyle = colour; g.lineWidth = 12; g.lineCap = 'round';
  const d = Math.sign(len); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len - d * 20); g.stroke();
  g.beginPath(); g.moveTo(x - 20, y + len - d * 24); g.lineTo(x + 20, y + len - d * 24); g.lineTo(x, y + len); g.fill();
  const px = Math.max(27, 14 / Math.max(canvas.clientWidth / W, canvas.clientHeight / H)); g.font = `650 ${px}px system-ui`; g.lineWidth = 7; g.strokeStyle = '#0b1a26cc'; g.lineJoin = 'round'; g.strokeText(text, x + 30, y + len / 2 + 9); g.fillStyle = '#fff'; g.fillText(text, x + 30, y + len / 2 + 9); g.restore();
}

const boat: Scene = {
  keep: '50% 75%', needs: [pic.tank, pic.hull, pic.stone],
  alt: 'Paani ke tank mein lakdi ki naav, jisme patthar rakhe ja sakte hain',
  sliders: [
    { name: 'Patthar', min: 0, max: 22, at: 5, show: (v) => `${v} (${v * STONE} kg)` },
    { name: 'Paani mein namak', min: 0, max: 100, at: 0, show: (v) => v < 5 ? 'meetha paani' : v < 25 ? 'samundar jaisa' : 'bahut khaara' },
  ],
  tap: (v) => { v[0] = v[0] >= 22 ? 0 : v[0] + 1; },
  draw([stones, salt], t, dt) {
    const mass = EMPTY + stones * STONE, thick = 1 + 0.24 * salt / 100, holds = HOLDS * thick;
    if (mass > holds) sunk = true; else if (sunk && mass < holds * 0.97) sunk = false;
    const goal = sunk ? FLOOR : LINE + DEEP * mass / holds;
    const pull = sunk ? 7 : 26, slow = sunk ? 5 : 3.4;
    speed += ((goal - keel) * pull - speed * slow) * dt; keel += speed * dt;
    if (keel > FLOOR) { keel = FLOOR; speed = 0; }
    tilt += ((sunk ? 0.07 : calm ? 0 : Math.sin(t * 1.1) * 0.008) - tilt) * Math.min(1, dt * 2);
    g.drawImage(pic.tank, 0, 0, W, H);
    g.save(); g.translate(HX, keel); g.rotate(tilt); g.scale(S, S); g.translate(-768, -KEEL);
    g.drawImage(pic.hull, 0, 0, W, H);
    SPOTS.forEach((p, i) => {
      drop[i] = clamp(drop[i] + (i < stones ? dt * 2.6 : -dt * 5)); if (!drop[i]) return;
      const fall = (1 - drop[i]) ** 2 * 420, w = 384 * p.size;
      g.save(); g.globalAlpha = clamp(drop[i] * 3); g.translate(p.x, rimAt(p.x) - p.up - fall - 14); g.rotate(p.turn); g.drawImage(pic.stone, -w / 2, -w / 3, w, w * 2 / 3); g.restore();
    });
    // The near side of the hull goes over the stones, so they sit in the boat and not on it.
    g.beginPath(); g.moveTo(40, rimAt(40)); for (let x = 40; x <= 1500; x += 20) g.lineTo(x, rimAt(x)); g.lineTo(1500, 700); g.lineTo(40, 700); g.clip(); g.drawImage(pic.hull, 0, 0, W, H); g.restore();
    // The water in front of whatever is under the surface.
    const surface = () => { g.beginPath(); for (let x = 0; x <= W; x += 16) x ? g.lineTo(x, LINE + wave(x, t)) : g.moveTo(0, LINE + wave(0, t)); };
    g.save(); surface(); g.lineTo(W, H); g.lineTo(0, H); g.clip(); g.globalAlpha = 0.5; g.drawImage(pic.tank, 0, 0, W, H); g.restore();
    g.save(); g.beginPath(); g.rect(30, 0, W - 62, H); g.clip(); surface(); g.strokeStyle = '#dff8ffb0'; g.lineWidth = 3; g.stroke(); g.restore();
    const now = clamp((keel - LINE) / DEEP) * holds, push = Math.abs(now - mass) < 30 ? mass : now, k = 0.13;
    if (!sunk) { arrow(HX - 210, LINE + 6, -push * k - 10, '#4fd6ff', `Paani ka dhakka ${Math.round(push)} kg`); arrow(HX + 90, LINE + DEEP * 0.4, mass * k + 10, '#ff7a59', `Wazan ${mass} kg`); }
    return sunk ? `Doob gayi! ${mass} kg uthane ke liye itna paani hatana padta, jitna yeh naav hata hi nahi sakti.` : mass / holds > 0.85 ? `Bas kinara bacha hai. ${Math.floor((holds - mass) / STONE)} patthar aur, phir paani andar aa jayega.` : `Naav ne ${Math.round(mass)} kg paani hataya, theek apne wazan jitna. Isliye tair rahi hai.`;
  },
};

// ---- The flood: the same place, before and after, with rain that is really falling in between.
const rain = Array.from({ length: 420 }, () => ({ x: Math.random() * W * 1.2, y: Math.random() * H, z: 0.4 + Math.random() * 0.6 }));
let level = 0;
const flood: Scene = {
  keep: '50% 30%', needs: [pic.dry, pic.wet],
  alt: 'Nadi ke paas ek gaon aur uske neeche ki mitti',
  sliders: [
    { name: 'Baarish', min: 0, max: 100, at: 30, show: (v) => v < 5 ? 'bilkul nahi' : v < 40 ? 'halki' : v < 75 ? 'tez' : 'bahut tez' },
    { name: 'Ped aur khuli mitti', min: 0, max: 100, at: 60, show: (v) => v < 35 ? 'kam' : v < 70 ? 'theek' : 'bahut' },
  ],
  draw([fall, soak], t, dt) {
    const over = clamp((fall - soak * 0.55) / 62); level += (over - level) * Math.min(1, dt * 1.3);
    g.drawImage(pic.dry, 0, 0, W, H); g.globalAlpha = level * level * (3 - 2 * level); g.drawImage(pic.wet, 0, 0, W, H);
    g.globalAlpha = clamp(fall / 100 - level) * 0.4; g.fillStyle = '#22303f'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    g.lineCap = 'round';
    for (const d of rain.slice(0, Math.round(fall * 4.2))) { d.y += dt * 1500 * d.z; d.x -= dt * 190 * d.z; if (d.y > 560 + d.z * 40) { d.y = -40; d.x = Math.random() * W * 1.2; } g.strokeStyle = `rgba(225,240,255,${0.5 * d.z})`; g.lineWidth = 2.4 * d.z; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + 5 * d.z, d.y - 38 * d.z); g.stroke(); }
    return over > 0.75 ? 'Mitti bhar chuki hai. Ab baarish ka paani zameen ke upar hi rukta hai: yahi baadh hai.' : over > 0.15 ? 'Paani jitni tezi se gir raha hai, mitti utni tezi se pee nahi pa rahi.' : fall < 5 ? 'Baarish badhao aur dekho paani kahan jaata hai.' : 'Mitti saara paani pee rahi hai. Neeche patthar ke beech paani jama ho raha hai.';
  },
};

const scenes: Record<string, Scene> = { boat, flood };
let now = boat, values: number[] = [], last = 0, said = '';
const labels = () => rows.querySelectorAll('label').forEach((l, i) => { const v = values[i], s = now.sliders[i]; l.querySelector('b')!.textContent = s.show(v); const r = l.querySelector('input')!; if (+r.value !== v) r.value = String(v); r.setAttribute('aria-valuetext', s.show(v)); });
function open(name: string) {
  now = scenes[name]; values = now.sliders.map((s) => s.at); canvas.setAttribute('aria-label', now.alt); canvas.style.objectPosition = now.keep;
  root.querySelectorAll<HTMLButtonElement>('.tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === name)));
  rows.innerHTML = now.sliders.map((s) => `<label><span>${s.name}</span><b></b><input type="range" min="${s.min}" max="${s.max}" value="${s.at}"></label>`).join('');
  rows.querySelectorAll('input').forEach((r, i) => { r.oninput = () => { values[i] = +r.value; labels(); }; }); labels();
}
root.querySelectorAll<HTMLButtonElement>('.tabs button').forEach((b) => { b.onclick = () => open(b.dataset.s!); });
canvas.onclick = () => { now.tap?.(values); labels(); };
/** The voice teacher moves the same sliders: window.samjhao.set(0, 12). */
(window as any).samjhao = { open, set: (i: number, v: number) => { values[i] = clamp(v, now.sliders[i].min, now.sliders[i].max); labels(); }, get: () => ({ values, said }) };
function frame(ms: number) {
  const dt = Math.min(0.033, (ms - last) / 1000 || 0); last = ms;
  if (now.needs.every((i) => i.complete && i.naturalWidth)) { const words = now.draw(values, ms / 1000, dt); if (words !== said) say.textContent = said = words; }
  requestAnimationFrame(frame);
}
open('boat');
requestAnimationFrame(frame);
