/** For models of light, forces and sound: things cut in half, straight lines that move, a small child, and filming several things of one file into one movement. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { gather } from './record.ts';
import { ball, group, mesh, paint, V } from './shapes.ts';

export type P2 = [number, number];
export const TINY = 0.001, PI = Math.PI;
export const ease = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);
/** Something that shines by itself: it stays bright when another part is lit. */
export const bright = (color: string, much = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: much, roughness: 1, metalness: 0 });
export const clear = (color: string, opacity: number, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false, ...more });

/** Turns a line of [x, distance from the x axis] round the x axis. `half` leaves the half towards the learner out, so that the inside can be seen. */
export function turned(name: string, line: P2[], m: THREE.Material, half = true, at = V(), n = 48): THREE.Mesh {
  const p: number[] = [], idx: number[] = [], k = half ? n + 1 : n; for (const [x, r] of line) for (let j = 0; j < k; j++) { const a = (j / n) * (half ? PI : PI * 2); p.push(x, r * Math.cos(a), -r * Math.sin(a)); }
  for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * k + j, b = i * k + ((j + 1) % k), c = a + k, d = b + k; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return mesh(name, g, m, at);
}
/** A flat piece in the plane of the picture. */
export const flat = (name: string, outline: P2[], m: THREE.Material, at = V()) => mesh(name, new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))), m, at);
/** A box with round corners and edges. */
export function slab(name: string, w: number, h: number, d: number, r: number, m: THREE.Material, at = V(), edge = 0.02) {
  const s = new THREE.Shape(), x = w / 2 - edge, y = h / 2 - edge, q = Math.max(0.001, r - edge); s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.absarc(x - q, -y + q, q, -PI / 2, 0, false); s.lineTo(x, y - q); s.absarc(x - q, y - q, q, 0, PI / 2, false); s.lineTo(-x + q, y); s.absarc(-x + q, y - q, q, PI / 2, PI, false); s.lineTo(-x, -y + q); s.absarc(-x + q, -y + q, q, PI, PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * edge), bevelEnabled: true, bevelSize: edge, bevelThickness: edge, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -d / 2 + edge); return mesh(name, g, m, at);
}
/** A dark plate behind the model, and one in front of it that is only seen from behind. Each has one side: whoever looks from the other side looks through it. The viewer knows such a side by the material's name. */
export function backdrop(w: number, h: number, r: number, color: string, at: THREE.Vector3, front: number, name = 'wall'): THREE.Group {
  const m = new THREE.MeshStandardMaterial({ name: 'one side', color, roughness: 0.9, metalness: 0, side: THREE.FrontSide }), s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0, false); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI, false); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5, false);
  const g = new THREE.ShapeGeometry(s, 14), back = mesh(name, g, m, at), fore = mesh(`${name}_front`, g, m, at.clone().setZ(front)); fore.rotation.y = PI; return group(`${name}s`, back, fore);
}

const ROD = new THREE.CylinderGeometry(1, 1, 1, 10), DROP = new THREE.SphereGeometry(1, 10, 8);
/** Six short pieces of a line of length 1. */
const DASH = (() => { const m = Array.from({ length: 7 }, (_, i) => mesh(`d${i}`, new THREE.CylinderGeometry(1, 1, 0.08, 8), undefined as unknown as THREE.Material, V(0, -0.5 + 0.04 + (i * 0.92) / 6, 0))); const all = new THREE.Group(); const one = paint('#fff'); m.forEach((x) => { x.material = one; all.add(x); }); all.updateMatrixWorld(true); return gather([all])[0].geometry; })();
/** A straight line whose ends can be moved. */
export const rod = (name: string, r: number, m: THREE.Material, dashed = false) => { const o = mesh(name, dashed ? DASH : ROD, m); o.scale.set(r, 1, r); return o; };
export function lay(o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) { const d = b.clone().sub(a), l = d.length(); o.position.copy(a).lerp(b, 0.5); o.scale.y = Math.max(TINY, l); if (l > 1e-4) o.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)); return o; }
/** An arrow of length 1 that points along +y from its foot. Its length is set by moving the shaft and the head. */
export function arrow(name: string, r: number, m: THREE.Material) {
  const shaft = rod(`${name}_shaft`, r, m), head = mesh(`${name}_head`, new THREE.ConeGeometry(r * 2.9, r * 6, 20), m), o = group(name, shaft, head);
  const set = (from: THREE.Vector3, to: THREE.Vector3) => { const d = to.clone().sub(from), l = d.length(), u = d.divideScalar(l), neck = Math.max(0.001, l - r * 6); lay(shaft, from, from.clone().addScaledVector(u, neck + r)); head.position.copy(from).addScaledVector(u, neck + r * 3); head.quaternion.setFromUnitVectors(V(0, 1, 0), u); return o; };
  return { o, set, moving: [shaft, head] };
}

/** Lines of light: each goes through the same number of points. When it runs, small drops of light go along them. */
export function light(name: string, count: number, bends: number, o: { color: (i: number, j: number) => THREE.Material; r?: number; drops?: number; dropR?: number; drop?: (i: number) => THREE.Material }) {
  const r = o.r ?? 0.014, k = o.drops ?? 4, lines = Array.from({ length: count }, (_, i) => Array.from({ length: bends }, (_, j) => rod(`${name}_${i}_${j}`, r, o.color(i, j)))), drops = Array.from({ length: count }, (_, i) => Array.from({ length: k }, (_, j) => mesh(`${name}_drop${i}_${j}`, DROP, (o.drop ?? ((i) => o.color(i, 0)))(i))));
  /** `t` runs from 0 to 1; left out, no drops are there. `rounds` must make every drop end where the next began. `step` is one frame. */
  const set = (paths: THREE.Vector3[][], t?: number, steps = 2, step = 0) => paths.forEach((p, i) => {
    lines[i].forEach((l, j) => lay(l, p[j], p[j + 1])); const long = p.slice(1).map((q, j) => q.distanceTo(p[j])), all = long.reduce((a, b) => a + b, 0), du = (steps / k) * step;
    drops[i].forEach((d, j) => { const u = t === undefined ? 0 : (((j + t * steps) / k) + 1e-9) % 1; let s = u * all, n = 0; while (n < long.length - 1 && s > long[n]) s -= long[n++]; d.position.copy(p[n]).lerp(p[n + 1], long[n] ? Math.min(1, s / long[n]) : 0); d.scale.setScalar(t === undefined || u < du * 0.5 || u > 1 - du * 1.5 ? TINY : (o.dropR ?? r * 2.3)); });
  });
  return { o: group(name, ...lines.flat(), ...drops.flat()), set, moving: [...lines.flat(), ...drops.flat()] };
}

/** Films one thing of a file. Everything that is ever elsewhere than at rest gets a track, also when it stands still in the movement. */
export function film(seconds: number, frames: number, list: THREE.Object3D[], rest: () => void, set: (t: number) => void): THREE.KeyframeTrack[] {
  const keys = ['position', 'quaternion', 'scale'] as const, now = (o: THREE.Object3D) => keys.map((k) => o[k].toArray() as number[]); rest(); const still = list.map(now), all = list.map(() => keys.map(() => [] as number[])), times = Array.from({ length: frames + 1 }, (_, i) => (i / frames) * seconds);
  for (let i = 0; i <= frames; i++) { set(i / frames); list.forEach((o, n) => now(o).forEach((v, k) => all[n][k].push(...v))); }
  rest(); const names = new Set(list.map((o) => o.name)); if (names.size !== list.length) throw new Error('Two moving things have the same name.');
  return list.flatMap((o, n) => keys.flatMap((k, i) => { const v = all[n][i], w = still[n][i], size = w.length, moves = v.some((x, j) => Math.abs(x - v[j % size]) > 1e-5), other = w.some((x, j) => Math.abs(x - v[j]) > 1e-5); if (!moves && !other) return []; const T = k === 'quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack; return [new T(`${o.name}.${k}`, moves ? times : [0, seconds], moves ? v : [...v.slice(0, size), ...v.slice(0, size)])]; }));
}

const SKIN = '#b9783f', capsule = (name: string, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => { const x = mesh(name, new THREE.CapsuleGeometry(r, a.distanceTo(b), 6, 14), m, a.clone().lerp(b, 0.5)); x.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return x; };
export { capsule };
/** A child, 1 high, who stands at 0 and looks to +z. `left` and `right` are where the child's own hands are; the elbow is found by itself. */
export function child(name: string, o: { shirt?: string; legs?: string; girl?: boolean; left?: THREE.Vector3 | null; right?: THREE.Vector3 | null } = {}): THREE.Group {
  const skin = paint(SKIN, 0.6), hair = paint('#2a1d18', 0.7), shirt = paint(o.shirt ?? '#e2574c', 0.7), legs = paint(o.legs ?? '#31527a', 0.8), white = paint('#ffffff', 0.4), black = paint('#1c1512', 0.4), shoe = paint('#4a3a33', 0.7), all: THREE.Object3D[] = [];
  const head = V(0, 0.82, 0); all.push(ball('head', 0.165, skin, head, 24)); const cap = mesh('cap', new THREE.SphereGeometry(0.178, 24, 12, 0, PI * 2, 0, PI * 0.5), hair, head.clone().add(V(0, 0.018, -0.012))); cap.rotation.x = -0.42; all.push(cap);
  for (const x of [-1, 1]) { all.push(ball('ear', 0.034, skin, head.clone().add(V(x * 0.163, -0.01, 0)), 12), ball('eye', 0.026, white, head.clone().add(V(x * 0.058, 0.012, 0.146)), 12), ball('dot', 0.015, black, head.clone().add(V(x * 0.058, 0.012, 0.165)), 10)); }
  all.push(ball('nose', 0.016, skin, head.clone().add(V(0, -0.028, 0.167)), 10)); const smile = mesh('smile', new THREE.TorusGeometry(0.048, 0.007, 6, 16, PI * 0.8), paint('#7a2f26', 0.6), head.clone().add(V(0, -0.045, 0.143))); smile.rotation.set(0.25, 0, PI * 1.1); all.push(smile);
  if (o.girl) for (const x of [-1, 1]) { all.push(ball('bun', 0.06, hair, head.clone().add(V(x * 0.165, 0.09, -0.05)), 16)); all.push(ball('band', 0.028, paint('#f2c230', 0.6), head.clone().add(V(x * 0.135, 0.075, -0.045)), 12)); }
  const coat = mesh('coat', new THREE.LatheGeometry(([[0.001, 0.655], [0.06, 0.65], [0.105, 0.61], [0.12, 0.5], [o.girl ? 0.15 : 0.125, 0.36], [o.girl ? 0.2 : 0.13, o.girl ? 0.27 : 0.31], [0.001, o.girl ? 0.28 : 0.3]] as P2[]).map(([x, y]) => new THREE.Vector2(x, y)), 28), shirt); coat.scale.z = 0.8; all.push(coat);
  for (const x of [-1, 1]) all.push(capsule('leg', V(x * 0.062, 0.34, 0), V(x * 0.066, 0.07, 0), 0.047, o.girl ? skin : legs), mesh('shoe', new THREE.SphereGeometry(0.056, 16, 10).scale(0.9, 0.62, 1.35), shoe, V(x * 0.068, 0.035, 0.022)));
  for (const [x, to] of [[1, o.left], [-1, o.right]] as const) { if (to === null) continue; const [s, e, h] = arm(V(x * 0.115, 0.59, 0), to ?? V(x * 0.21, 0.35, 0.03)); all.push(capsule('sleeve', s, s.clone().lerp(e, 0.75), 0.043, shirt), capsule('upper', s, e, 0.034, skin), capsule('lower', e, h, 0.031, skin), ball('hand', 0.042, skin, h, 14)); }
  const g = new THREE.Group(); g.add(...all); g.updateMatrixWorld(true); return group(name, ...gather([g]).map((m, i) => { m.name = `${name}_${i}`; return m; }));
}
/** Shoulder, elbow and hand of an arm whose two halves are each 0.145 long. A hand that is too far is brought nearer. The elbow hangs down, or goes `way`. */
export function arm(s: THREE.Vector3, to: THREE.Vector3, half = 0.145, way = V(0, -1, -0.3)): [THREE.Vector3, THREE.Vector3, THREE.Vector3] {
  const d = to.clone().sub(s), l = Math.min(d.length(), half * 1.999), u = d.normalize(), h = s.clone().addScaledVector(u, l), out = way.clone().addScaledVector(u, -way.dot(u)).normalize(); return [s, s.clone().addScaledVector(u, l / 2).addScaledVector(out, Math.sqrt(half * half - (l * l) / 4)), h];
}
/** A picture that is drawn here. */
export function drawn(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
/** Short signs that are the same in every language, such as 42°. They can be read from behind too. No name line points at them. */
export function sign(name: string, text: string, high: number, color: string, at: THREE.Vector3) {
  const t = drawn(64 * Math.max(1, text.length) * 0.62 + 24, 80, (g) => { g.font = '700 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, g.canvas.width / 2, 44); }), c = t.image as HTMLCanvasElement;
  const face = new THREE.PlaneGeometry((high * c.width) / c.height, high), both = mergeGeometries([face, face.clone().rotateY(PI)]), m = mesh(name, both, new THREE.MeshStandardMaterial({ name: 'one side', map: t, transparent: true, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.6, roughness: 1, metalness: 0, side: THREE.FrontSide, depthWrite: false }), at); m.userData.sign = true; return m;
}
