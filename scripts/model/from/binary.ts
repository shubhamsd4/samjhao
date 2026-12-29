/** Eight lamps in a row, each worth twice the one on its right. On is 1, off is 0. The lit ones add up to the number on the screen, and a number can stand for a letter. */
import * as THREE from 'three';
import { card, ease, one, plate, soft, write } from './glyphs.ts';
import { record } from './record.ts';
import { ball, group, mesh, paint, tube, V } from './shapes.ts';

const TINY = 0.001, PI = Math.PI;
interface State { t: number; byte: number; shown?: number; letter?: number; count?: number }
export default () => {
  const scene = new THREE.Group(), navy = paint('#263760', 0.5), ink = paint('#1c2947', 0.5), white = paint('#fbfaf5', 0.5), pink = paint('#e5396d', 0.45), slate = paint('#4a62a0', 0.5), pale = paint('#c9d5ee', 0.5), chrome = paint('#aeb9cc', 0.3, { metalness: 0.4 }), off = paint('#66779c', 0.25), glow = (c: string, k: number) => paint(c, 0.35, { emissive: c, emissiveIntensity: k }), lit = glow('#ffc928', 0.75), dark = paint('#0f1a33', 0.35), green = glow('#2fe08a', 0.5);
  const big = (o: THREE.Object3D, k: number) => o.scale.setScalar(Math.max(TINY, k)), X = (i: number) => 3.5 - i, on: THREE.Object3D[] = [], zero: THREE.Object3D[] = [], ones: THREE.Object3D[] = [], worth: THREE.Object3D[] = [], lamps = group('lamps'), digits = group('digits'), values = group('values');
  scene.add(group('board', plate('board_back', card(8.7, 3.55, 0.32), 0.3, navy, V(0, -0.02, -0.34), 0.08), ...[-1.05, 1.95].map((x, i) => soft(`post${i}`, 0.28, 0.7, 0.16, chrome, V(x, 1.95, -0.25), 0.05))));
  for (let i = 0; i < 8; i++) {
    const x = X(i), at = V(x, 1.02, 0.02); lamps.add(mesh(`ring${i}`, new THREE.TorusGeometry(0.36, 0.06, 10, 36), chrome, at.clone()));
    const glass = ball(`glass${i}`, 0.335, off, at.clone(), 24), shine = group(`shine${i}`, ball(`hot${i}`, 0.35, lit, V(), 24), mesh(`halo${i}`, new THREE.CircleGeometry(0.62, 40), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffc928', emissiveIntensity: 0.8, transparent: true, opacity: 0.3, depthWrite: false }), V(0, 0, -0.03))); shine.position.copy(at); lamps.add(glass, shine); on.push(shine);
    digits.add(plate(`tile${i}`, card(0.68, 0.86, 0.12), 0.1, white, V(x, -0.13, -0.05), 0.025)); const a = write(`zero${i}`, '0', 0.5, slate, V(x, -0.13, 0.07), false, 1.6), b = write(`one${i}`, '1', 0.5, pink, V(x, -0.13, 0.07), false, 1.9); digits.add(a, b); zero.push(a); ones.push(b);
    const n = String(2 ** i), h = 0.27, dim = group(`dim${i}`, plate(`dim_p${i}`, card(0.86, 0.48, 0.2), 0.08, slate, V(0, 0, -0.04), 0.02), write(`dim_n${i}`, n, h, pale, V(0, 0, 0.055))), bright = group(`bright${i}`, plate(`bright_p${i}`, card(0.9, 0.52, 0.22), 0.13, lit, V(0, 0, -0.04), 0.02), write(`bright_n${i}`, n, h, ink, V(0, 0, 0.105))); for (const g of [dim, bright]) g.position.set(x, -1.13, 0); values.add(dim, bright); worth.push(bright);
  }
  scene.add(lamps, digits, values);
  // One screen for the number, one for the letter it stands for.
  const SY = 2.95, screen = (name: string, w: number, x: number) => [plate(`${name}_case`, card(w, 1.35, 0.2), 0.26, chrome, V(x, SY, -0.36), 0.06), plate(`${name}_glass`, card(w - 0.24, 1.1, 0.12), 0.06, dark, V(x, SY, -0.12), 0.015)], NX = -1.05, LX = 1.95;
  const cells = [0, 1, 2].map((k) => Array.from({ length: 10 }, (_, d) => write(`cell${k}_${d}`, String(d), 0.72, green, V(NX + 0.68 - k * 0.68, SY, -0.03), false, 1.7))), abc = Array.from({ length: 26 }, (_, i) => write(`letter_${i}`, String.fromCharCode(65 + i), 0.76, lit, V(LX, SY, -0.03), false, 1.7)), arrow = write('arrow', '→', 0.7, pink, V(0.62, SY, -0.1), true, 1.8);
  scene.add(group('number', ...screen('number', 2.4, NX), ...cells.flat()), group('letter', ...screen('letter', 1.35, LX), ...abc), group('signs', arrow));
  // A bracket for one bit and one for all eight, the byte.
  const brace = (name: string, a: number, b: number, y: number, d: number, m: THREE.Material) => { const c = (a + b) / 2, r = Math.min(0.2, (b - a) * 0.22), h = d / 2; return tube(name, [V(a, y, 0), V(a + r * 0.3, y + h * 0.8, 0), V(a + r, y + h, 0), V(c - r, y + h, 0), V(c - r * 0.3, y + h * 1.2, 0), V(c, y + d, 0), V(c + r * 0.3, y + h * 1.2, 0), V(c + r, y + h, 0), V(b - r, y + h, 0), V(b - r * 0.3, y + h * 0.8, 0), V(b, y, 0)], 0.055, m, 80); };
  const eight = Array.from({ length: 8 }, (_, i) => write(`eight${i + 1}`, String(i + 1), 0.52, pink, V(4.05 - (i + 1) * 0.5, -2.72, 0), false, 1.8)), span = brace('byte_brace', -8.1, 0, 0, -0.36, pink); span.position.set(4.05, -1.95, 0); scene.add(group('byte', span, ...eight)); const teal = paint('#12927f', 0.45); scene.add(group('bit', mesh('bit_frame', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(card(0.96, 2.95, 0.2).getSpacedPoints(90).slice(0, -1).map((p) => V(p.x + X(7), p.y + 0.03, 0.1)), true), 120, 0.05, 10, true), teal), write('bit_1', '1', 0.52, teal, V(X(7), 2.12, 0), false, 1.8)));
  // What each thing is at one state: here (1) or not (0).
  const all: [THREE.Object3D, (s: State) => boolean][] = [];
  for (let i = 0; i < 8; i++) { const bit = (s: State) => !!((s.byte >> i) & 1); all.push([on[i], bit], [ones[i], bit], [zero[i], (s) => !bit(s)], [worth[i], bit], [eight[i], (s) => (s.count ?? 8) === i + 1]); }
  cells.forEach((list, k) => list.forEach((o, d) => all.push([o, (s) => { const n = String(s.shown ?? s.byte); return n[n.length - 1 - k] === String(d); }]))); abc.forEach((o, i) => all.push([o, (s) => s.letter === i])); all.push([arrow, (s) => s.letter !== undefined]);
  /** Jumps from state to state, each with a very short soft change. */
  const play = (name: string, seconds: number, states: State[], more: THREE.KeyframeTrack[] = []) => new THREE.AnimationClip(name, seconds, [...more, ...all.flatMap(([o, is]) => {
    const v = states.map((s) => (is(s) ? 1 : TINY)), times = [0], keys = [v[0]]; for (let i = 1; i < v.length; i++) if (v[i] !== v[i - 1]) { times.push(states[i].t, states[i].t + 0.1); keys.push(v[i - 1], v[i]); } times.push(seconds); keys.push(v.at(-1)!); return [new THREE.VectorKeyframeTrack(`${o.name}.scale`, times, keys.flatMap((k) => [k, k, k]))];
  })]);
  // The worth of a lit lamp goes up to the screen and is added there.
  const token = (i: number) => { const g = group(`token${i}`, write(`token_n${i}`, String(2 ** i), 0.42, pink, V(), false, 2)); g.position.set(X(i), -1.13, 0.5); big(g, 0); scene.add(g); return g; }, T = [6, 2, 0].map((i) => ({ i, o: token(i) })), send = (seconds: number, list: [number, number][]) => record('x', seconds, Math.round(seconds * 12), T.map((x) => x.o), (t) => T.forEach(({ i, o }) => { const go = list.find((l) => l[0] === i); if (!go) return; const u = (t * seconds - go[1]) / 1.1, k = ease(u, 0, 1); o.position.set(X(i) + (NX + 0.4 - X(i)) * k, -1.13 + (SY + 1.13) * k, 0.45 + 0.5 * Math.sin(PI * k)); big(o, u <= 0 || u >= 1 ? 0 : Math.min(1, u * 8, (1 - u) * 8) * (1 + 0.3 * Math.sin(PI * k))); })).tracks;
  const five = play('Five', 9, [{ t: 0, byte: 0 }, { t: 1.2, byte: 4, shown: 0 }, { t: 2.6, byte: 4 }, { t: 3.8, byte: 5, shown: 4 }, { t: 5.2, byte: 5 }], send(9, [[2, 1.5], [0, 4.1]]));
  const count = play('Count', 17.6, Array.from({ length: 16 }, (_, i) => ({ t: i * 1.1, byte: i })));
  const letterA = play('LetterA', 10, [{ t: 0, byte: 0 }, { t: 1.2, byte: 64, shown: 0 }, { t: 2.6, byte: 64 }, { t: 3.8, byte: 65, shown: 64 }, { t: 5.2, byte: 65 }, { t: 6.2, byte: 65, letter: 0 }], send(10, [[6, 1.5], [0, 4.1]]));
  const letters = play('Letters', 39, Array.from({ length: 26 }, (_, i) => ({ t: i * 1.5, byte: 65 + i, letter: i })));
  const byte = play('Byte', 10, [{ t: 0, byte: 1, count: 1 }, ...Array.from({ length: 7 }, (_, i) => ({ t: 0.9 * (i + 1), byte: 2 ** (i + 2) - 1, count: i + 2 }))], [new THREE.VectorKeyframeTrack('byte_brace.scale', [0, ...Array.from({ length: 7 }, (_, i) => [0.9 * (i + 1), 0.9 * (i + 1) + 0.3]).flat(), 10], [1, ...Array.from({ length: 7 }, (_, i) => [i + 1, i + 2]).flat(), 8].flatMap((n) => [n / 8, 1, 1]))]);
  for (const [o, is] of all) big(o, is({ t: 0, byte: 5 }) ? 1 : 0); T.forEach((x) => big(x.o, 0));
  return { scene, animations: [five, count, letterA, letters, byte] };
};
