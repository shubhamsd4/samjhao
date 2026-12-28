/** A little robot on a tablet does what a stack of command blocks says. The block that runs right now shines, and then the robot makes that one step. Four programs: steps in a row, a loop, a choice, and one with a bug that is found and put right. */
import * as THREE from 'three';
import { card, ease, one, plate, soft, write } from './glyphs.ts';
import { record } from './record.ts';
import { ball, group, mesh, paint, stick, V } from './shapes.ts';

const TINY = 0.001, PI = Math.PI, S = 18, H = 0.74, STEP = 0.8;
type Act = 'F' | 'R' | 'L' | '';
interface Op { from: number; to: number; act: Act; /** The blocks that shine. */ lit: number[] }
export default () => {
  const scene = new THREE.Group(), moving: THREE.Object3D[] = [], films: ((s: number) => void)[] = [], big = (o: THREE.Object3D, k: number) => o.scale.setScalar(Math.max(TINY, k)), move = <T extends THREE.Object3D>(o: T) => { moving.push(o); return o; };
  const navy = paint('#263760', 0.5), white = paint('#ffffff', 0.45), ink = paint('#1c2947', 0.45), blue = paint('#1668cc', 0.45), violet = paint('#6a35d6', 0.45), teal = paint('#067a68', 0.45), rose = paint('#d81e5b', 0.45), green = paint('#178a3a', 0.45), grey = paint('#6d7486', 0.9, { flatShading: true }), glow = (c: string, k: number) => paint(c, 0.4, { emissive: c, emissiveIntensity: k }), shine = glow('#ffb800', 0.45), alarm = glow('#ff3b30', 0.7), gold = paint('#f5b912', 0.35), tile = [paint('#cfe3f7', 0.7), paint('#9cc3ea', 0.7)];
  const star = (name: string, r: number, deep: number) => plate(name, Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.5 : r; return [Math.cos(a) * q, Math.sin(a) * q]; }), deep, gold, V(0, 0, -deep / 2), 0.03);
  const rock = (name: string, x: number, y: number, z: number, s: number) => { const list = [[0, 0.2, 0, 0.3], [0.17, 0.13, 0.1, 0.2], [-0.18, 0.12, 0.06, 0.2]].map(([a, b, c, r]) => mesh('r', new THREE.DodecahedronGeometry(r * s, 0), grey, V(x + a * s, y + b * s, z + c * s))); return one(name, list, grey); };

  /** One program with its own tablet. `wide` is the width of the stack's panel, `rows` its height in blocks. */
  function program(id: string, wide: number, rows: number, cells: { start: [number, number]; star?: [number, number]; rocks?: [number, number][]; pond?: [number, number]; gems?: [number, number][] }) {
    const kind = group(id === 'bug' ? 'bug_kind' : id), all = wide + 0.35 + 5.5, PX = -all / 2 + wide / 2, BX = all / 2 - 2.75, high = rows * STEP + 0.34; scene.add(kind);
    const stack = group(`stack_${id}`); stack.rotation.x = -0.72; stack.position.set(PX, 0, 2.2); kind.add(stack); stack.add(group(`panel_${id}`, plate(`panel_p_${id}`, card(wide, high, 0.2), 0.16, navy, V(0, high / 2, -0.17), 0.05)));
    const at = (c: number, r: number, y = 0) => V(BX + c - 2, y, r - 1.5), checker = [0, 1].map((k) => one(`tiles${k}_${id}`, Array.from({ length: 20 }, (_, i) => i).filter((i) => ((i % 5) + Math.floor(i / 5)) % 2 === k).map((i) => soft('t', 0.95, 0.06, 0.95, tile[k], at(i % 5, Math.floor(i / 5), -0.03), 0.02, 2))));
    const frame = plate(`tablet_${id}`, card(5.5, 4.5, 0.3), 0.24, navy, V(BX, -0.28, 0), 0.07); frame.rotation.x = -PI / 2; kind.add(group(`screen_${id}`, frame, ...checker));
    if (cells.star) { const s = move(group(`goal_${id}`, star(`goal_s_${id}`, 0.5, 0.18))); s.position.copy(at(...cells.star, 0.55)); kind.add(s); }
    if (cells.rocks) kind.add(group(`rocks_${id}`, ...cells.rocks.map(([c, r], i) => rock(`rock${i}_${id}`, at(c, r).x, 0, at(c, r).z, 1.25))));
    if (cells.pond) { const p = at(...cells.pond, 0.012); kind.add(group(`pond_${id}`, one(`pond_p_${id}`, [[0, 0, 0.36], [0.2, 0.12, 0.24], [-0.2, -0.1, 0.25]].map(([x, z, r]) => mesh('p', new THREE.CylinderGeometry(r, r, 0.025, 28), paint('#2b8fd8', 0.15), V(p.x + x, p.y, p.z + z)))))); }
    // The robot looks away from the learner at the start, as the arrow on its head shows.
    const white2 = paint('#f3f6fb', 0.4), body = paint('#ef4f6b', 0.4), bot = move(group(`robot_${id}`, soft(`bot_body_${id}`, 0.5, 0.34, 0.5, body, V(0, 0.27, 0), 0.1), soft(`bot_head_${id}`, 0.44, 0.32, 0.4, white2, V(0, 0.6, 0), 0.11), soft(`bot_face_${id}`, 0.34, 0.18, 0.06, ink, V(0, 0.61, -0.19), 0.03), one(`bot_eyes_${id}`, [-1, 1].map((k) => ball('e', 0.04, glow('#4be3ff', 0.8), V(k * 0.08, 0.61, -0.225), 10))), one(`bot_wheels_${id}`, [-1, 1].map((k) => { const w = mesh('w', new THREE.CylinderGeometry(0.17, 0.17, 0.1, 24), ink, V(k * 0.28, 0.17, 0)); w.rotation.z = PI / 2; return w; })), one(`bot_horn_${id}`, [stick('h', V(0.13, 0.74, 0.1), V(0.13, 0.92, 0.1), 0.018, ink), ball('b', 0.05, ink, V(0.13, 0.94, 0.1), 10)])));
    const nose = write(`bot_arrow_${id}`, '↑', 0.32, blue, V(-0.03, 0.775, 0), false, 2.6); nose.rotation.x = -PI / 2; bot.add(nose); bot.position.copy(at(...cells.start)); bot.scale.setScalar(1.25); kind.add(bot);

    const blocks: { o: THREE.Object3D; halo: THREE.Object3D; z: number }[] = [];
    /** A command block at a row of the stack: its shape, its sign, and the light around it. */
    const block = (name: string, x: number, row: number, w: number, color: THREE.Material, sign: THREE.Object3D[], shape?: THREE.Shape, h = H, light: THREE.Material = shine) => {
      const g = move(group(name, plate(`${name}_b`, shape ?? card(w, h, 0.13), 0.22, color, V(0, 0, 0), 0.04), ...(shape ? [] : [soft(`${name}_tab`, 0.34, 0.12, 0.17, color, V(-w / 2 + 0.42, -h / 2 - 0.02, 0.1), 0.04)]), ...sign)), halo = move(group(`${name}_light`, plate(`${name}_ring`, card(w + 0.2, h + 0.18, 0.2), 0.14, light, V(0, 0, -0.03), 0.04)));
      g.position.set(x, high - 0.17 - STEP / 2 - row * STEP, 0); g.add(halo); big(halo, 0); stack.add(g); blocks.push({ o: g, halo, z: 0 }); return blocks.length - 1;
    };
    const sign = (n: string, c: string, x = 0, y = 0, size = 0.46) => write(n, c, size, white, V(x, y, 0.24), false, 1.9);
    const start = (x = 0, w = 1.45) => { const n = `start_${id}`; return block(n, x, 0, w, green, [plate(`${n}_play`, [[-0.15, -0.2], [0.21, 0], [-0.15, 0.2]], 0.05, white, V(0, 0, 0.2), 0.012)]); };
    /** Puts the robot, the lights and the traces where they are at a moment. */
    const play = (ops: Op[], resets: number[] = []) => {
      let c = cells.start[0], r = cells.start[1], d = 0; const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], poses = ops.map((o) => { if (o.act === '' && resets.includes(o.from)) { [c, r] = cells.start; d = 0; } const a = { c, r, d }; if (o.act === 'F') { c += D[((d % 4) + 4) % 4][0]; r += D[((d % 4) + 4) % 4][1]; } else if (o.act === 'R') d++; else if (o.act === 'L') d--; return { o, a, b: { c, r, d } }; });
      const until = (s: number) => resets.find((x) => x > s) ?? S - 0.6, dots = poses.filter((p) => p.o.act === 'F').map((p, i) => { const x = move(mesh(`step${i}_${id}`, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20), blue, at(p.b.c, p.b.r, 0.015))); big(x, 0); traces.add(x); return { x, from: p.o.to - 0.1, to: until(p.o.from) }; });
      films.push((s) => {
        const p = [...poses].reverse().find((p) => s >= p.o.from) ?? poses[0], k = s < p.o.from ? 0 : ease(s, p.o.from + (p.o.to - p.o.from) * 0.22, p.o.to - 0.06), done = s >= S - 0.45 ? 1 : 0, q = done ? { c: cells.start[0], r: cells.start[1], d: 0 } : null;
        bot.position.copy(q ? at(q.c, q.r) : at(p.a.c + (p.b.c - p.a.c) * k, p.a.r + (p.b.r - p.a.r) * k)); bot.position.y = p.o.act === 'F' ? 0.03 * Math.abs(Math.sin(k * PI * 2)) : 0; bot.rotation.set(0, q ? 0 : -(p.a.d + (p.b.d - p.a.d) * k) * (PI / 2), 0);
        // At the end, and before another try, it goes and comes back at the start.
        const fade = [...resets, S - 0.45].reduce((m, x) => Math.min(m, Math.abs(s - x) / 0.35), 1); big(bot, fade * 1.25); dots.forEach((x) => big(x.x, ease(s, x.from, x.from + 0.2) * (1 - ease(s, x.to - 0.3, x.to))));
        blocks.forEach((b, i) => { const on = ops.reduce((m, o) => (o.lit.includes(i) ? Math.max(m, Math.min(ease(s, o.from, o.from + 0.12), 1 - ease(s, o.to - 0.12, o.to))) : m), 0); big(b.halo, on); b.o.position.z = b.z + 0.16 * on; });
      });
      return poses;
    };
    const traces = group(`traces_${id}`); kind.add(traces);
    const cheer = (from: number, to: number) => { const g = kind.getObjectByName(`goal_${id}`)!, y = g.position.y; films.push((s) => { const k = s > from && s < to ? Math.sin(((s - from) / (to - from)) * PI) : 0, u = Math.min(1, Math.max(0, (s - from) / (to - from))); g.position.y = y + 0.75 * k; g.rotation.y = 2 * PI * 2 * ease(u, 0, 1); big(g, 1 + 0.45 * k); }); };
    return { kind, stack, at, bot, blocks, block, sign, start, play, cheer, high };
  }
  /** Ops one after another, each `long` seconds. */
  const chain = (from: number, long: number, list: [Act, number[]][]): Op[] => list.map(([act, lit], i) => ({ from: from + i * long, to: from + (i + 1) * long, act, lit }));

  // Steps in a row, twice in the time of the movement.
  {
    const p = program('steps', 2.2, 6, { start: [1, 3], star: [3, 1], rocks: [[2, 2], [0, 0]] }), n: Act[] = ['F', 'F', 'R', 'F', 'F'], a = p.start(), ids = n.map((x, i) => { const m = x === 'F' ? `forward_steps${i}` : `turn_steps${i}`; return p.block(m, 0, i + 1, 1.45, x === 'F' ? blue : violet, [p.sign(`${m}_s`, x === 'F' ? '↑' : '↱')]); });
    p.play(chain(0.5, 2.1, [['', [a]], ...n.map((x, i): [Act, number[]] => [x, [ids[i]]])])); p.cheer(13.2, 15.8);
  }
  // A loop: three commands, four times. A lamp for each round.
  {
    const p = program('loop', 2.55, 5.55, { start: [1, 3], gems: [] }), a = p.start(0.1), w = 2.2, top = H / 2, low = -(3 * STEP + H / 2 + 0.36), C = new THREE.Shape(); C.moveTo(-w / 2, low); C.lineTo(w / 2 - 0.1, low); C.quadraticCurveTo(w / 2, low, w / 2, low + 0.1); C.lineTo(w / 2, low + 0.24); C.quadraticCurveTo(w / 2, low + 0.32, w / 2 - 0.1, low + 0.32); C.lineTo(-w / 2 + 0.36, low + 0.32); C.lineTo(-w / 2 + 0.36, -top); C.lineTo(w / 2 - 0.12, -top); C.quadraticCurveTo(w / 2, -top, w / 2, -top + 0.12); C.lineTo(w / 2, top - 0.12); C.quadraticCurveTo(w / 2, top, w / 2 - 0.12, top); C.lineTo(-w / 2 + 0.12, top); C.quadraticCurveTo(-w / 2, top, -w / 2, top - 0.12);
    const l = p.block('loop_block', 0, 1, w, teal, [p.sign('loop_s', '↻', -0.68, 0, 0.5), p.sign('loop_n', '4', -0.2, 0, 0.46), ...[0, 1, 2, 3].map((i) => mesh(`socket${i}`, new THREE.CylinderGeometry(0.095, 0.095, 0.03, 20).rotateX(PI / 2), ink, V(0.2 + i * 0.235, 0, 0.23)))], C), lamps = [0, 1, 2, 3].map((i) => { const o = move(ball(`round${i}`, 0.095, shine, V(0.2 + i * 0.235, 0, 0.25), 14)); p.blocks[l].o.add(o); big(o, 0); return o; });
    const inner = (['F', 'F', 'R'] as Act[]).map((x, i) => { const m = x === 'F' ? `forward_loop${i}` : `turn_loop${i}`; return p.block(m, 0.18, i + 2, 1.4, x === 'F' ? blue : violet, [p.sign(`${m}_s`, x === 'F' ? '↑' : '↱')]); }), L = 0.98, one4: [Act, number[]][] = [['', [l]], ['F', [inner[0]]], ['F', [inner[1]]], ['R', [inner[2]]]];
    p.play(chain(0.4, L, [['', [a]], ...one4, ...one4, ...one4, ...one4])); lamps.forEach((o, i) => films.push((s) => big(o, ease(s, 0.4 + L * (1 + i * 4), 0.6 + L * (1 + i * 4)) * (1 - ease(s, S - 0.5, S - 0.2)))));
    const gem = paint('#e5396d', 0.25); p.kind.add(group('gems', ...([[1, 2], [2, 1], [3, 2], [2, 3]] as [number, number][]).map(([c, r], i) => { const o = move(mesh(`gem${i}`, new THREE.OctahedronGeometry(0.25), gem, p.at(c, r, 0.27))); o.geometry.scale(0.85, 1.15, 0.85); const t = 0.4 + L * (2 + i * 4) + L * 0.6; films.push((s) => { big(o, Math.max(1 - ease(s, t, t + 0.25), ease(s, S - 0.4, S - 0.05))); o.rotation.y = (s / S) * 2 * PI * 3; }); return o; })));
  }
  // A choice: is there a rock ahead? Yes: turn. No: go on. Again and again until the star.
  {
    const p = program('choice', 3.5, 5.6, { start: [0, 3], star: [3, 1], rocks: [[0, 0]] }), a = p.start(), X = 0.83, chip = (n: string, c: string, x: number, m: THREE.Material) => p.block(n, x, 2.02, 0.62, m, [p.sign(`${n}_s`, c, 0, 0, 0.32)], card(0.62, 0.5, 0.2), 0.5), q = p.block('if_block', 0, 1, 2.9, rose, [p.sign('if_s', '?', 0.62, 0, 0.5), rock('if_rock', -0.42, -0.24, 0.24, 0.95)]), yes = chip('yes_chip', '✓', -X, green), no = chip('no_chip', '✗', X, paint('#5b6d95', 0.5)), turn = p.block('turn_choice', -X, 3, 1.4, violet, [p.sign('turn_choice_s', '↱')]), go = p.block('forward_choice', X, 3, 1.4, blue, [p.sign('forward_choice_s', '↑')]);
    const again = p.block('loop_choice', 0, 4.05, 2.9, teal, [p.sign('loop_choice_s', '↻', -0.35, 0, 0.42), (() => { const s = star('loop_choice_star', 0.21, 0.07); s.position.set(0.4, 0, 0.24); return s; })()]), wire = paint('#9fb4dd', 0.5), y = (r: number) => p.high - 0.17 - STEP / 2 - r * STEP; p.stack.add(group('fork', one('fork_w', [-1, 1].flatMap((k) => [stick('w', V(k * X, y(1) - 0.3, 0.05), V(k * X, y(4) + 0.3, 0.05), 0.05, wire)]))));
    // The two halves of each round: the question, then the way that its answer opens.
    const rounds: Act[] = ['F', 'F', 'R', 'F', 'F', 'F'], ops: Op[] = [{ from: 0.4, to: 1.3, act: '', lit: [a] }]; let s = 1.3; rounds.forEach((x, i) => { ops.push({ from: s, to: s + 0.95, act: '', lit: [q] }, { from: s + 0.95, to: s + 2.05, act: x, lit: x === 'R' ? [yes, turn] : [no, go] }); s += 2.05; if (i < rounds.length - 1) { ops.push({ from: s, to: s + 0.4, act: '', lit: [again] }); s += 0.4; } }); p.play(ops); p.cheer(s, s + 1.6);
  }
  // A bug: the third block turns the wrong way. It is taken out, the right one put in, and the program runs again.
  {
    const p = program('bug', 2.2, 6, { start: [2, 3], star: [4, 1], pond: [0, 1], rocks: [[3, 3], [1, 0]] }), a = p.start(), ids = [0, 1, 2, 3, 4].map((i) => (i === 2 ? p.block('turn_wrong', 0, 3, 1.45, violet, [p.sign('turn_wrong_s', '↰')]) : p.block(`forward_bug${i}`, 0, i + 1, 1.45, blue, [p.sign(`forward_bug${i}_s`, '↑')]))), right = p.block('turn_right', 0, 3, 1.45, violet, [p.sign('turn_right_s', '↱')]);
    const red = paint('#d92b2b', 0.35), bug = group('bug', (() => { const m = mesh('bug_back', new THREE.SphereGeometry(0.17, 24, 12, 0, PI * 2, 0, PI / 2), red); m.rotation.x = PI / 2; m.scale.set(1, 0.8, 1.2); return m; })(), one('bug_dark', [ball('h', 0.09, ink, V(0, 0.2, 0.05), 14), ...[[-0.07, 0.05], [0.07, 0.05], [-0.075, -0.09], [0.075, -0.09]].map(([x, y]) => ball('d', 0.033, ink, V(x, y, 0.115), 10)), stick('l', V(0, 0.14, 0.137), V(0, -0.17, 0.05), 0.012, ink), ...[-1, 1].flatMap((k) => [stick('a', V(k * 0.03, 0.26, 0.06), V(k * 0.1, 0.36, 0.1), 0.012, ink), ...[-0.1, 0, 0.1].map((y) => stick('g', V(k * 0.12, y, 0.02), V(k * 0.24, y * 1.5, 0.01), 0.014, ink))])])); bug.position.set(0.5, 0.02, 0.23); bug.rotation.z = -0.5; bug.scale.setScalar(1.15);
    const wrong = p.blocks[ids[2]], good = p.blocks[right], red2 = move(group('alarm', plate('alarm_ring', card(1.7, H + 0.24, 0.22), 0.13, alarm, V(0, 0, -0.05), 0.04))); wrong.o.add(bug, red2); big(red2, 0);
    const oh = move(group('oh', write('oh_s', '!', 0.85, paint('#c40f0f', 0.6), V(), false, 2.4))); oh.position.copy(p.at(0, 1, 1.75)); oh.rotation.x = -0.6; big(oh, 0); p.kind.add(oh);
    const F: Act = 'F', T1 = 1.2, L1 = 1.0, crash = T1 + 5 * L1, back = crash + 1.6, swap = back + 0.5, T2 = swap + 2.4, L2 = 1.0, run = (from: number, long: number, act: Act, third: number) => chain(from, long, [[F, [ids[0]]], [F, [ids[1]]], [act, [third]], [F, [ids[3]]], [F, [ids[4]]]]);
    p.play([{ from: 0.4, to: T1, act: '', lit: [a] }, ...run(T1, L1, 'L', ids[2]), { from: back, to: T2 - 0.7, act: '', lit: [] }, { from: T2 - 0.7, to: T2, act: '', lit: [a] }, ...run(T2, L2, 'R', right)], [back]); p.cheer(T2 + 5 * L2, S - 0.8);
    const x0 = 0, y0 = wrong.o.position.y; films.push((s) => {
      const out = ease(s, swap, swap + 0.8), home = ease(s, S - 0.45, S - 0.05), in2 = ease(s, swap + 0.7, swap + 1.5) * (1 - ease(s, S - 0.5, S - 0.2)), shake = s > crash && s < swap ? Math.sin((s - crash) * 22) * 0.05 : 0, sad = ease(s, crash, crash + 0.2) * (1 - ease(s, back - 0.2, back));
      wrong.o.position.x = x0 + shake - 1.9 * out * (1 - home); wrong.o.position.z += 0.9 * Math.sin(PI * out) * (1 - home); big(wrong.o, Math.max(1 - ease(s, swap + 0.45, swap + 0.8), home)); big(red2, ease(s, crash, crash + 0.15) * (1 - ease(s, swap + 0.4, swap + 0.6)));
      good.o.position.x = 1.9 * (1 - in2) * (s < S - 1 ? 1 : 0); good.o.position.z += 0.9 * Math.sin(PI * in2); big(good.o, in2); big(oh, sad * (1 + 0.12 * Math.sin(s * 14))); if (s > crash && s < back - 0.35) p.bot.rotation.z = 0.12 * Math.sin((s - crash) * 13); wrong.o.position.y = y0;
    });
  }
  return { scene, animations: [record('Run', S, 216, moving, (t) => films.forEach((f) => f(t * S)))] };
};
