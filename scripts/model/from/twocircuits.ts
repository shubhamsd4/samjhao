/** Two bulbs in one loop (series, left) beside two bulbs with a loop each (parallel, right). At rest both switches are open. "On" shuts them; in "Bulb out" one bulb of each has been taken out. */
import * as THREE from 'three';
import { record } from './record.ts';
import { ball, group, hold, mesh, paint, stick, V } from './shapes.ts';

const W = 1, CX = 1.28, GAP = [-0.76, -0.3], TINY = 0.001;
export default () => {
  const scene = new THREE.Group(), copper = paint('#c77b3b', 0.4), metal = paint('#b9c0c7', 0.3, { metalness: 0.5 }), black = paint('#2b2e33', 0.6), white = paint('#ffffff'), blue = paint('#1f6fe0', 0.3), glass = new THREE.MeshStandardMaterial({ color: '#dff1f7', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }), light = paint('#fff3b0', 0.4, { emissive: '#ffe27a', emissiveIntensity: 1 }), dark = paint('#7a4b1c', 0.4);
  const wires: THREE.Object3D[] = [], cells: THREE.Object3D[] = [], switches: THREE.Object3D[] = [], electrons: THREE.Mesh[] = [], levers: THREE.Object3D[] = [];
  const wire = (...p: number[][]) => p.forEach((q, i) => { wires.push(ball(`joint${wires.length}`, 0.026, copper, V(...q), 12)); if (i) wires.push(stick(`wire${wires.length}`, V(...p[i - 1]), V(...q), 0.026, copper)); });
  /** A bulb that stands on the wire. Its light is a ball of its own, so that it can be switched on. */
  const bulb = (name: string, x: number, y: number, bright: number) => {
    const shine = ball(`${name}_shine`, 0.46, new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffc21a', emissiveIntensity: bright, transparent: true, opacity: 0.16 + 0.26 * bright, roughness: 1, depthWrite: false }), V(0, 0.48, 0), 24), arc = [[-0.09, 0.26], [-0.1, 0.45], [-0.05, 0.53], [0, 0.45], [0.05, 0.53], [0.1, 0.45], [0.09, 0.26]].map(([a, b]) => V(a, b, 0)), line = (n: string, r: number, m: THREE.Material) => mesh(n, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 40, r, 8), m), hot = line(`${name}_hot`, 0.02, light);
    const o = group(name, mesh(`${name}_glass`, new THREE.LatheGeometry([[0.1, 0.16], [0.13, 0.24], [0.25, 0.37], [0.285, 0.51], [0.25, 0.66], [0.135, 0.765], [0.001, 0.795]].map(([a, b]) => new THREE.Vector2(a, b)), 36), glass), mesh(`${name}_base`, new THREE.CylinderGeometry(0.11, 0.095, 0.2, 24), metal, V(0, 0.09, 0)), line(`${name}_wire`, 0.012, dark), hot, shine);
    o.position.set(x, y, 0); shine.scale.setScalar(TINY); hot.scale.setScalar(TINY); return { o, lights: [shine, hot], size: 0.55 + 0.45 * bright };
  };
  const loop = (cx: number, top: number) => { const c = new THREE.CurvePath<THREE.Vector3>(), p = [[-0.4, -1], [-W, -1], [-W, top], [W, top], [W, -1], [0.44, -1]]; p.slice(1).forEach((q, i) => c.add(new THREE.LineCurve3(V(cx + p[i][0], p[i][1]), V(cx + q[0], q[1])))); return c; };
  for (const cx of [-CX, CX]) {
    const k = cx < 0 ? 's' : 'p', lying = (o: THREE.Mesh) => { o.rotation.z = Math.PI / 2; return o; };
    cells.push(lying(mesh(`${k}_black`, new THREE.CylinderGeometry(0.17, 0.17, 0.54, 32), black, V(cx - 0.13, -1))), lying(mesh(`${k}_gold`, new THREE.CylinderGeometry(0.17, 0.17, 0.26, 32), paint('#d98e2b', 0.35), V(cx + 0.27, -1))), lying(mesh(`${k}_cap`, new THREE.CylinderGeometry(0.065, 0.065, 0.08, 20), metal, V(cx + 0.43, -1))), mesh(`${k}_minus`, new THREE.BoxGeometry(0.12, 0.03, 0.02), white, V(cx - 0.27, -1, 0.17)), mesh(`${k}_plus1`, new THREE.BoxGeometry(0.12, 0.03, 0.02), white, V(cx + 0.27, -1, 0.17)), mesh(`${k}_plus2`, new THREE.BoxGeometry(0.03, 0.12, 0.02), white, V(cx + 0.27, -1, 0.17)));
    const lever = group(`${k}_lever`, stick(`${k}_blade`, V(), V(0, 0.48), 0.032, metal), ball(`${k}_knob`, 0.065, paint('#d2342c', 0.4), V(0, 0.48))); lever.position.set(cx + W, GAP[0], 0); lever.rotation.z = -0.65; levers.push(lever);
    switches.push(mesh(`${k}_board`, new THREE.BoxGeometry(0.3, 0.66, 0.05), paint('#8a5a34', 0.8), V(cx + W, -0.53, -0.08)), ball(`${k}_post1`, 0.05, metal, V(cx + W, GAP[0]), 16), ball(`${k}_post2`, 0.05, metal, V(cx + W, GAP[1]), 16), lever);
    wire([cx - 0.4, -1], [cx - W, -1], [cx - W, 1]); wire([cx + W, 1], [cx + W, GAP[1]]); wire([cx + W, GAP[0]], [cx + W, -1], [cx + 0.44, -1]);
  }
  // The wire has a gap where the bulb that comes out stands.
  wire([-CX - W, 1], [-CX + 0.35, 1]); wire([-CX + 0.55, 1], [-CX + W, 1]); wire([CX - W, 1], [CX - 0.1, 1]); wire([CX + 0.1, 1], [CX + W, 1]); wire([CX - W, 0], [CX + W, 0]);
  const s1 = bulb('s_bulb1', -CX - 0.45, 1, 0.3), s2 = bulb('s_bulb2', -CX + 0.45, 1, 0.3), p1 = bulb('p_bulb1', CX, 0, 1), p2 = bulb('p_bulb2', CX, 1, 1);
  // One path for the series circuit; for the parallel one a path through each bulb, which share the wires next to the cell.
  const paths = [{ c: loop(-CX, 1), n: 24, off: 0.5, steps: 3 }, { c: loop(CX, 0), n: 17, off: 0, steps: 6 }, { c: loop(CX, 1), n: 24, off: 0.5, steps: 6 }].map((p) => ({ ...p, e: Array.from({ length: p.n }, () => { const o = ball(`e${electrons.length}`, 0.045, blue, V(), 14); electrons.push(o); return o; }), at: p.c.getCurveLengths(), long: p.c.getLength() }));
  scene.add(group('wires', ...wires), group('cells', ...cells), group('switches', ...switches), group('seriesbulbs', s1.o, s2.o), group('parallelbulbs', p1.o, p2.o), group('electrons', ...electrons));
  type P = (typeof paths)[0]; const run = (p: P, t: number) => p.e.forEach((o, i) => o.position.copy(p.c.getPointAt((((i + p.off + t * p.steps) / p.n) % 1 + 1) % 1)));
  /** They wait in the wires, spread evenly over what is left when the gaps are taken out. */
  const wait = (p: P, gaps: number[][]) => { const free = p.long - gaps.reduce((s, [a, b]) => s + b - a, 0); p.e.forEach((o, i) => { let d = ((i + 0.5) / p.n) * free; for (const [a, b] of gaps) if (d >= a) d += b - a; o.position.copy(p.c.getPointAt(Math.min(1, d / p.long))); }); };
  const open = (p: P): number[] => { const y = p.c.curves[2].getPoint(0).y; return [p.at[2] + (y - GAP[1]) - 0.0 + 0.05, p.at[2] + (y - GAP[0]) - 0.05]; };
  const rest = () => { paths.forEach((p) => wait(p, [open(p)])); for (const o of electrons) o.scale.setScalar(1); };
  const S = 6, shut = () => levers.flatMap((l) => { const z = l.rotation.z; l.rotation.z = 0; const k = hold(l, 'quaternion', S); l.rotation.z = z; return [k]; }), lit = (...b: { lights: THREE.Object3D[]; size: number }[]) => b.flatMap((x) => x.lights.map((l, i) => { l.scale.setScalar(i ? 1 : x.size); const k = hold(l, 'scale', S); l.scale.setScalar(TINY); return k; }));
  const on = record('On', S, 96, electrons, (t) => paths.forEach((p) => run(p, t))); on.tracks.push(...shut(), ...lit(s1, s2, p1, p2));
  const out = record('Bulb out', S, 96, paths[1].e, (t) => run(paths[1], t)); out.tracks.push(...shut(), ...lit(p1));
  // Series: everything stands still. Parallel: only the loop of the missing bulb does, and nobody waits in the wires that both loops share.
  const a = paths[0], b = paths[2], hole = a.at[1] + W + 0.45; wait(a, [[hole - 0.1, hole + 0.1]]);
  const from = b.at[0] + 1.05, mid = b.at[1] + W, to = b.at[2] + 0.95, room = to - from - 0.2, m = Math.floor(room / 0.3); b.e.forEach((o, i) => { let d = from + ((Math.min(i, m - 1) + 0.5) / m) * room; if (d > mid - 0.1) d += 0.2; o.position.copy(b.c.getPointAt(d / b.long)); o.scale.setScalar(i < m ? 1 : TINY); });
  out.tracks.push(...a.e.map((o) => hold(o, 'position', S)), ...b.e.flatMap((o) => [hold(o, 'position', S), hold(o, 'scale', S)]));
  for (const x of [s2, p2]) { const p = x.o.position.clone(); x.o.position.add(V(0.2, 0.42, 0)); x.o.rotation.z = -0.5; out.tracks.push(hold(x.o, 'position', S), hold(x.o, 'quaternion', S)); x.o.position.copy(p); x.o.rotation.z = 0; }
  rest(); return { scene, animations: [on, out] };
};
