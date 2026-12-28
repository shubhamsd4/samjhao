/** Four graphs as solid boards seen from the front: a straight line, a curve, three slopes, and two cricket innings. One movement for all, "Trace": a ball runs along the line and two rods show its x and its y. */
import * as THREE from 'three';
import { bar, film, one, place, plate, round, signs, soft, steps } from './kit.ts';
import { group, mesh, paint, V } from './shapes.ts';

const W = 5, H = 4, S = 12;
type Run = { id: string; node: string; f: (x: number) => number; pts: number[]; color: string; ball?: string };
type Plot = { id: string; x: number[]; y: number[]; rest: number; end?: number; runs: Run[]; stairs?: boolean; out?: Record<string, number[]> };
/** Runs in each over of two made-up innings of 20 overs. */
const TEAM_A = [5, 6, 8, 11, 13, 10, 3, 2, 4, 3, 5, 7, 9, 11, 12, 14, 15, 16, 13, 17], TEAM_B = [9, 12, 14, 11, 13, 9, 10, 8, 11, 9, 8, 3, 2, 4, 3, 6, 5, 8, 7, 9];
const sums = (a: number[]) => a.reduce((l, n) => [...l, l[l.length - 1] + n], [0]), along = (a: number[]) => { const s = sums(a); return (x: number) => { const i = Math.min(a.length - 1, Math.floor(x)); return s[i] + (s[i + 1] - s[i]) * (x - i); }; };
const span = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

export default () => {
  const scene = new THREE.Group(), tracks: THREE.KeyframeTrack[] = [], XC = '#d9541e', YC = '#16805a';
  const plots: Plot[] = [
    { id: 'line', x: span(0, 5, 5), y: span(0, 10, 5), rest: 3, stairs: true, runs: [{ id: 'l', node: 'line_line', f: (x) => 2 * x, pts: [0, 5], color: '#2563c9' }] },
    { id: 'curve', x: span(0, 5, 5), y: span(0, 25, 5), rest: 3, stairs: true, runs: [{ id: 'l', node: 'curve_line', f: (x) => x * x, pts: span(0, 5, 40), color: '#2563c9' }] },
    { id: 'slopes', x: span(0, 5, 5), y: span(0, 10, 5), rest: 4, runs: [{ id: 'r', node: 'slopes_rising', f: (x) => 2 * x, pts: [0, 5], color: '#2563c9' }, { id: 'f', node: 'slopes_flat', f: () => 6, pts: [0, 5], color: '#7a4fc0' }, { id: 'd', node: 'slopes_falling', f: (x) => 8 - 1.5 * x, pts: [0, 5], color: '#c92f5c' }] },
    { id: 'cricket', x: span(0, 20, 4), y: span(0, 200, 4), rest: 10, runs: [{ id: 'a', node: 'cricket_teama', f: along(TEAM_A), pts: span(0, 20, 20), color: '#2563c9' }, { id: 'b', node: 'cricket_teamb', f: along(TEAM_B), pts: span(0, 20, 20), color: '#c92f5c' }], out: { a: [6, 8, 9, 19], b: [12, 13, 14, 15, 17, 19, 20] } },
  ];
  const digits = [...new Set(plots.flatMap((p) => [...p.x, ...p.y].map(String)))], sign = signs([...digits, 'x', 'y'], { x: XC, y: YC }, 128);
  const board = paint('#fffaf0', 0.8), back = paint('#31507f', 0.6), grid = paint('#a9bfd8', 0.8), xm = paint(XC, 0.4), ym = paint(YC, 0.4), stair = paint('#e0a100', 0.5), gold = paint('#ffb21c', 0.25), red = paint('#8f1220', 0.35);
  for (const p of plots) {
    const n = (s: string) => `${p.id}_${s}`, xs = W / p.x[p.x.length - 1], ys = H / p.y[p.y.length - 1], at = (x: number, y: number, z = 0) => V(x * xs, y * ys, z), g = group(p.id);
    g.position.set(-W / 2 + 0.05, -H / 2 + 0.05, 0);
    const plateAt = V(W / 2 - 0.05, H / 2 - 0.02), lines = one([...p.x.slice(1).map((x) => bar(at(x, 0, 0.008), at(x, p.y[p.y.length - 1], 0.008), 0.011, 8)), ...p.y.slice(1).map((y) => bar(at(0, y, 0.008), at(p.x[p.x.length - 1], y, 0.008), 0.011, 8))]);
    g.add(group(n('grid'), mesh(n('board'), plate(round(W + 1.55, H + 1.5, 0.3), 0.14, 0.05, 10), board, plateAt), mesh(n('back'), plate(round(W + 1.75, H + 1.7, 0.36), 0.16, 0.05, 10), back, plateAt.clone().setZ(-0.06)), mesh(n('lines'), lines, grid)));
    const arrow = (a: THREE.Vector3, d: THREE.Vector3) => place(new THREE.ConeGeometry(0.1, 0.24, 20), a, new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d))), z = 0.06;
    g.add(group(n('xaxis'), mesh(n('xrod'), one([bar(V(-0.02, 0, z), V(W + 0.28, 0, z), 0.045, 14), arrow(V(W + 0.36, 0, z), V(1)), ...p.x.slice(1).map((x) => bar(at(x, 0, z).add(V(0, -0.1)), at(x, 0, z).add(V(0, 0.1)), 0.025, 8))]), xm), ...p.x.map((x, i) => sign(n(`xd${i}`), String(x), 0.3, at(x, 0, 0.012).add(V(i ? 0 : 0.02, -0.29)), 'x')), sign(n('xx'), 'x', 0.42, V(W + 0.42, -0.33, 0.012), 'x')));
    g.add(group(n('yaxis'), mesh(n('yrod'), one([bar(V(0, -0.02, z), V(0, H + 0.28, z), 0.045, 14), arrow(V(0, H + 0.36, z), V(0, 1)), ...p.y.slice(1).map((y) => bar(at(0, y, z).add(V(-0.1)), at(0, y, z).add(V(0.1)), 0.025, 8))]), ym), ...p.y.slice(1).map((y, i) => sign(n(`yd${i}`), String(y), 0.3, at(0, y, 0.012).add(V(y > 99 ? -0.4 : -0.33)), 'y')), sign(n('yy'), 'y', 0.42, V(-0.34, H + 0.36, 0.012), 'y')));
    if (p.stairs) { const f = p.runs[0].f, tread: THREE.BufferGeometry[] = [], rise: THREE.BufferGeometry[] = []; for (let k = 0; k < 5; k++) { const a = at(k, f(k)), b = at(k + 1, f(k + 1)), h = b.y - a.y; tread.push(bar(at(k, f(k), 0.05), V(b.x, a.y, 0.05), 0.02, 8)); rise.push(place(new THREE.BoxGeometry(0.15, h, 0.08), V(b.x, a.y + h / 2, 0.045))); } g.add(group(n('steps'), mesh(n('tread'), one(tread), stair), mesh(n('rise'), one(rise), stair))); }
    for (const r of p.runs) {
      const q = r.pts.map((x) => at(x, r.f(x), 0.17)), smooth = p.id === 'curve', shape = smooth ? new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 80, 0.06, 12) : one(q.slice(1).map((b, i) => bar(q[i], b, 0.06, 14))), joints = one((smooth ? [q[0], q[q.length - 1]] : q).map((a) => place(new THREE.SphereGeometry(0.06, 14, 10), a)));
      g.add(group(r.node, mesh(`${r.node}_m`, one([shape, joints]), paint(r.color, 0.35))));
    }
    // A wicket is a small dark red ball on the line, at the end of that over.
    if (p.out) g.add(group(n('wickets'), ...p.runs.map((r) => mesh(n(`w_${r.id}`), one(p.out![r.id].map((x) => place(new THREE.SphereGeometry(0.115, 20, 14), at(x, r.f(x), 0.2)))), red))));
    const balls = p.runs.map((r) => mesh(n(`ball_${r.id}`), new THREE.SphereGeometry(0.21, 32, 22), gold)), feet = [mesh(n('foot'), new THREE.SphereGeometry(0.09, 20, 14), xm), ...p.runs.map((r) => mesh(n(`side_${r.id}`), new THREE.SphereGeometry(0.09, 20, 14), ym))];
    const down = mesh(n('down'), new THREE.CylinderGeometry(0.032, 0.032, 1, 12).translate(0, -0.5, 0), xm), left = p.runs.map((r) => mesh(n(`left_${r.id}`), new THREE.CylinderGeometry(0.032, 0.032, 1, 12).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), ym));
    g.add(group(n('point'), ...balls), group(n('drop'), down, ...left, ...feet));
    const last = p.x[p.x.length - 1], set = (t: number) => {
      const x = Math.max(last * 0.0004, t < 0.16 ? p.rest * (1 - soft(t, 0.03, 0.14)) : t < 0.84 ? last * Math.min(1, Math.max(0, (t - 0.18) / 0.62)) : last + (p.rest - last) * soft(t, 0.87, 0.98)), top = Math.max(...p.runs.map((r) => r.f(x)));
      p.runs.forEach((r, i) => { const a = at(x, r.f(x), 0.2); balls[i].position.copy(a); left[i].position.copy(a); left[i].scale.set(Math.max(0.0001, a.x), 1, 1); feet[i + 1].position.set(0, a.y, 0.1); });
      down.position.copy(at(x, top, 0.2)); down.scale.set(1, Math.max(0.0001, top * ys), 1); feet[0].position.set(x * xs, 0, 0.1);
    };
    set(0); tracks.push(...film(S, [...steps(0.03, 0.14, 8), ...steps(0.18, 0.8, p.id === 'line' || p.id === 'slopes' ? 10 : 40), ...steps(0.87, 0.98, 8)], [...balls, ...left, down, ...feet], set)); set(0);
    scene.add(g);
  }
  return { scene, animations: [new THREE.AnimationClip('Trace', S, tracks)] };
};
