/** Draws any 3D model from its file and its card: turns it, comes closer, cuts it open, pulls it apart, lights parts up, hides them, and plays the file's own animation. */
import { again } from '../lib/again.ts';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Body, Clip } from '../../shared/play/card.ts';
import type { Viewer } from './viewer.ts';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Every model is made to fit in a ball of this size around the middle. */
const R = 1.25, FOV = 32, RAD = Math.PI / 180;
/** The ball that holds these shapes as they are now, measured point by point: the ball round a box is far too big. */
function ball(list: THREE.Mesh[], box: THREE.Box3, c = box.getCenter(V())) {
  const p = V(); let r = 0; for (const m of list) { const n = m.geometry.attributes.position.count, skip = Math.max(1, Math.floor(n / 20000)); for (let i = 0; i < n; i += skip) r = Math.max(r, m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld).distanceTo(c)); }
  return { c, r };
}
/** A movement and how much of it is shown now: one runs over into the next. */
interface Move { clip?: Clip; actions: THREE.AnimationAction[]; long: number; time: number; share: number }
/** Where everything is during one movement of a skin over a skeleton, where a shape's own place says nothing. */
interface Posed { whole: THREE.Box3; parts: Map<string, THREE.Box3>; /** Points of every piece, halfway. */ dots: Dot[] }
interface Dot { p: Piece; mesh: THREE.Mesh; i: number; at: THREE.Vector3 }
interface Look { glow: { value: number }; dim: { value: number }; gone: { value: number }; shift: { value: THREE.Vector3 }; cut: { value: number } }
interface Piece { id: string; /** Which of the things in the file it belongs to, from 1. 0 is all of them. */ kind: number; /** A piece of the file's own cutaway. */ cover: '' | 'goes' | 'comes'; look: Look; meshes: THREE.Mesh[]; middle: THREE.Vector3; r: number; away: THREE.Vector3; /** With `follow` in the card: where its middle is on its largest shape. */ home?: { mesh: THREE.Mesh; at: THREE.Vector3 }; /** Without it, for a part that is found to travel, such as a planet: a shape of it and that shape's own middle. */ rides?: { mesh: THREE.Mesh; at: THREE.Vector3; /** It goes round the middle of the model. */ round: boolean } }

export class Model3D implements Viewer {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 80); readonly look: OrbitControls;
  part = ''; hidden = new Set<string>(); onPick: (part: string) => void = () => {};
  private pieces: Piece[] = []; private face: THREE.Vector3; readonly cut: THREE.Plane;
  private open = 0; private shownOpen = 0; private apart = 0; private shownApart = 0; private speed = 1; private shownSpeed = 1; private moment: number | undefined; private moves: Move[] = []; private move = 0;
  private kind = 1; /** The ball round each of the things in the file, or round the only one. */ private homes: { c: THREE.Vector3; r: number; /** With what only shows when it is open. */ all: number }[] = [{ c: V(), r: R, all: R }];
  /** Only for a model with a skeleton: what is where in each movement. */
  private posed: Posed[] = []; private soft = false;
  private mixer: THREE.AnimationMixer | null = null; private goal: { eye: THREE.Vector3; to: THREE.Vector3 } | null = null;
  /** Where the lit part's name points: a place on it that can be seen. */
  private mark: { mesh: THREE.Mesh; at: THREE.Vector3; /** The point of a skin that it stays on. */ i?: number } | null = null; private since = 0; private lamp: THREE.SpotLight | null = null;
  /** The travelling part the view goes along with, and where that was last. */
  private along: { p: Piece; was: THREE.Vector3 } | null = null;

  constructor(readonly canvas: HTMLCanvasElement, readonly body: Body) {
    this.face = V(...(body.cut ?? [0, 0, 1])).normalize(); this.cut = new THREE.Plane(this.face.clone().negate(), 9);
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.localClippingEnabled = true;
    const room = new THREE.PMREMGenerator(r); this.scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.6; room.dispose();
    const light = (c: string, n: number, p: THREE.Vector3) => { const l = new THREE.DirectionalLight(c, n); l.position.copy(p); this.scene.add(l); };
    if (body.lamp) { this.scene.environmentIntensity = 0.09; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; const l = (this.lamp = new THREE.SpotLight('#fff6e6', 3.6, 0, 26 * RAD, 0.1, 0)); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = 0.2; l.shadow.camera.far = 6; l.shadow.bias = -0.0015; l.shadow.normalBias = 0.004; this.scene.add(l, l.target); }
    else { light('#fff4e8', 2.2, V(3, 5, 5)); light('#9cc0ff', 1.3, V(-6, 1.5, -3)); light('#ffd2b8', 0.7, V(5, -2, -5)); }
    this.camera.position.set(1.4, 1.2, 5);
    const o = (this.look = new OrbitControls(this.camera, canvas)); o.enableDamping = true; o.enablePan = false; o.minDistance = body.follow ? 0.12 : 0.6; o.maxDistance = 16; o.addEventListener('start', () => { this.goal = null; this.gaze = 0; });
    let down = { x: 0, y: 0 };
    canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', (e) => { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) this.onPick(this.under(e.clientX, e.clientY)); });
  }

  async load() {
    const file = await again(() => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(this.body.file)), all = file.scene, fit = new THREE.Group(); fit.add(all); this.scene.add(fit);
    const wanted = this.body.clips?.map((c) => c.file) ?? (this.body.clip ? [this.body.clip] : null), clips = file.animations.filter((c) => !wanted || wanted.includes(c.name));
    for (const w of wanted ?? []) if (!clips.some((c) => c.name === w)) throw new Error(`The model has no animation called ${w}. It has: ${file.animations.map((c) => c.name).join(', ') || 'none'}.`);
    if (clips.length) {
      const mixer = (this.mixer = new THREE.AnimationMixer(all)), run = (list: THREE.AnimationClip[], clip?: Clip): Move => ({ clip, actions: list.map((c) => mixer.clipAction(c).play()), long: Math.max(...list.map((c) => c.duration), 0.001), time: 0, share: 0 });
      // With movements to choose from, the first is to stand still.
      this.moves = this.body.clips ? [{ actions: [], long: 1, time: 0, share: 0 }, ...this.body.clips.map((c) => run([clips.find((x) => x.name === c.file)!], c))] : [run(clips)]; this.moves[0].share = 1;
    }
    // It has to fit at every moment of its movement.
    // A skin is measured again for each movement; anything else once, for all of them.
    const box = new THREE.Box3(), list: THREE.Mesh[] = []; all.traverse((o) => { if ((o as THREE.Mesh).isMesh) list.push(o as THREE.Mesh); }); this.soft = list.some((m) => (m as THREE.SkinnedMesh).isSkinnedMesh);
    const times = !this.mixer || (this.soft && this.body.clips) ? 1 : 8 * this.moves.length, at = (i: number) => this.pose(Math.floor(i / 8), (i % 8) / 8);
    for (let i = 0; i < times; i++) { at(i); box.expandByObject(all, true); }
    let r = 0; for (let i = 0; i < times; i++) { at(i); r = Math.max(r, ball(list, box).r); } at(0); const mid = box.getCenter(V());
    fit.scale.setScalar(R / r); fit.position.copy(mid).multiplyScalar(-R / r); fit.updateMatrixWorld(true);
    const named = (o: THREE.Object3D | null): string => { for (; o; o = o.parent) { const n = [o.name, o.userData.name]; const p = this.body.parts.find((p) => p.nodes.some((x) => n.includes(x))); if (p) return p.id; } return ''; };
    const has = (o: THREE.Object3D | null, names?: string[]) => { for (; o && names; o = o.parent) if (names.includes(o.name) || names.includes(o.userData.name)) return true; return false; };
    all.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) { if ((o as THREE.Light).isLight) o.visible = false; return; }
      const id = named(m), cover = has(m, this.body.cutaway?.goes) ? 'goes' : has(m, this.body.cutaway?.comes) ? 'comes' : '', kind = (this.body.kinds?.findIndex((k) => has(m, k.nodes)) ?? -1) + 1; let p = this.pieces.find((x) => x.id === id && x.cover === cover && x.kind === kind);
      if (!p) this.pieces.push((p = { id, cover, kind, meshes: [], middle: V(), r: 0, away: V(), look: { glow: { value: 0 }, dim: { value: 0 }, gone: { value: 0 }, shift: { value: V() }, cut: { value: 0 } } }));
      if (m.userData.sign) m.raycast = () => {}; // Words in the air: a name's line must not run through them.
      m.frustumCulled = false; if ((m as THREE.SkinnedMesh).isSkinnedMesh) (m as THREE.SkinnedMesh).boundingSphere = new THREE.Sphere(V(), Infinity); // It would be measured once, and the skin moves on.
      m.material = Array.isArray(m.material) ? m.material.map((x) => this.skin(x, p.look)) : this.skin(m.material, p.look); p.meshes.push(m);
    });
    if (this.body.lamp) for (const p of this.pieces) for (const m of p.meshes) { m.castShadow = p.id !== this.body.lamp.from; m.receiveShadow = true; }
    for (const p of this.body.parts) if (!this.pieces.some((x) => x.id === p.id)) throw new Error(`The model has no ${p.en}.`);
    for (const p of this.pieces) { const b = new THREE.Box3(); p.meshes.forEach((m) => b.expandByObject(m, true)); const s = ball(p.meshes, b); p.middle.copy(s.c); p.r = Math.min(s.r, R); }
    this.body.kinds?.forEach((k, i) => { const mine = this.pieces.filter((p) => p.kind === i + 1), list = mine.filter((p) => p.cover !== 'comes').flatMap((p) => p.meshes), b = new THREE.Box3(); if (!list.length) throw new Error(`The model has no ${k.en}.`); list.forEach((m) => b.expandByObject(m, true)); const { c, r } = ball(list, b); this.homes[i + 1] = { c, r, all: ball(mine.flatMap((p) => p.meshes), b, c).r }; });
    this.travellers();
    // The pieces of one part stay together.
    for (const p of this.pieces) { const whole = this.pieces.filter((x) => x.id === p.id && x.kind === p.kind).sort((a, b) => b.r - a.r)[0]; if (p.id) { p.middle.copy(whole.middle); p.r = whole.r; } }
    if (this.body.follow) for (const p of this.pieces) { const size = (m: THREE.Mesh) => m.geometry.attributes.position.count, mesh = p.meshes.reduce((a, b) => (size(b) > size(a) ? b : a)); p.home = { mesh, at: mesh.worldToLocal(p.middle.clone()) }; }
    // Parts go straight out from the middle. Those that all have the same middle, one inside another, are laid out in a row by size.
    const same = this.pieces.filter((p) => p.middle.length() < 0.12 && p.cover === '').sort((a, b) => b.r - a.r); let x = 0;
    if (same.length > 1) { same.forEach((p, i) => { x += i ? p.r + 0.15 : 0; p.away.set(x, 0, 0); x += p.r; }); const half = (x - same[0].r) / 2; same.forEach((p) => { p.away.x -= half; }); }
    for (const p of this.pieces) if (!same.includes(p)) p.away.copy(p.middle).multiplyScalar(1.1);
    for (const p of this.pieces) { const to = this.body.away?.[p.id]; if (to) p.away.set(...to).multiplyScalar(R / r); }
  }

  /** Finds the parts that go further than they are big. A wheel that turns and a piston that goes up and down stay where they are; a planet does not. */
  private travellers() {
    if (this.soft || this.body.kinds || this.body.follow || !this.mixer) return; const list = this.pieces.filter((p) => p.id).map((p) => { let mesh = p.meshes[0], most = 0; const at = V(); for (const m of p.meshes) { const b = new THREE.Box3().setFromObject(m), s = b.getSize(V()).length(); if (s > most) { most = s; mesh = m; b.getCenter(at); } } const rest = p.meshes.filter((m) => m !== mesh).map((m) => { const c = new THREE.Box3().setFromObject(m).getCenter(V()); return { mesh: m, at: m.worldToLocal(c.clone()), was: c.distanceTo(at) }; }); return { p, mesh, rest, apart: 0, at: mesh.worldToLocal(at.clone()), was: at, far: 0, in: at.length(), out: at.length() }; });
    this.moves.forEach((_, i) => { for (let t = 0; t < 8; t++) { this.pose(i, t / 8); for (const x of list) { const q = x.mesh.localToWorld(x.at.clone()); x.far = Math.max(x.far, q.distanceTo(x.was)); x.in = Math.min(x.in, q.length()); x.out = Math.max(x.out, q.length()); for (const m of x.rest) x.apart = Math.max(x.apart, Math.abs(m.mesh.localToWorld(m.at.clone()).distanceTo(q) - m.was)); } } });
    this.pose(0, 0); for (const x of list) if (x.far > x.p.r && x.apart < x.p.r * 0.2) { x.p.rides = { mesh: x.mesh, at: x.at, round: x.in > x.out / 2 }; x.p.middle.copy(x.was); }
  }
  /** Where the middle of a piece is now. */
  private now(p: Piece) { return p.rides ? p.rides.mesh.localToWorld(p.rides.at.clone()) : p.middle.clone(); }

  /** Puts the model at one moment, from 0 to 1, of one movement. */
  private pose(move: number, t: number) { this.moves.forEach((m, i) => { m.actions.forEach((a) => { a.setEffectiveWeight(i === move ? 1 : 0); a.time = (t * m.long) % a.getClip().duration; }); }); this.mixer?.update(0); this.scene.updateMatrixWorld(true); }
  /** Measures one movement, the first time it is needed. */
  private measure(): Posed {
    if (this.posed[this.move]) return this.posed[this.move];
    const all = this.pieces.reduce((n, p) => n + p.meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0), 0), step = Math.max(1, Math.floor(all / 9000)), dots: Dot[] = [];
    for (const p of this.pieces) for (const mesh of p.meshes) { const n = mesh.geometry.attributes.position.count, s = Math.max(1, Math.min(step, Math.floor(n / 150))); for (let i = 0; i < n; i += s) dots.push({ p, mesh, i, at: V() }); }
    const boxes = new Map<string, THREE.Box3>(), whole = new THREE.Box3(), times = this.moves[this.move]?.actions.length ? [0, 0.17, 0.33, 0.67, 0.83, 0.5] : [0];
    for (const t of times) { this.pose(this.move, t); this.place(dots); for (const d of dots) { whole.expandByPoint(d.at); let b = boxes.get(d.p.id); if (!b) boxes.set(d.p.id, (b = new THREE.Box3())); b.expandByPoint(d.at); } }
    // The last moment is halfway, and there the points stay.
    return (this.posed[this.move] = { whole, parts: boxes, dots });
  }
  private place(dots: Dot[]) { for (const d of dots) d.mesh.getVertexPosition(d.i, d.at).applyMatrix4(d.mesh.matrixWorld); }
  /** The points of a part that somebody who looks along `from` can see. Far quicker than rays, which would have to bend the whole skin for each one. */
  private seen(id: string, dots: Dot[], from: THREE.Vector3): { d: Dot; u: number; v: number }[] {
    const z = from.clone().normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), size = R * 0.045, near = new Map<number, number>(), key = (u: number, v: number) => u * 4096 + v, flat: { d: Dot; u: number; v: number; far: number }[] = [];
    for (const d of dots) { if (this.away(d.p)) continue; const f = { d, u: Math.round(d.at.dot(x) / size), v: Math.round(d.at.dot(y) / size), far: d.at.dot(z) }; flat.push(f); const k = key(f.u, f.v); if (f.far > (near.get(k) ?? -Infinity)) near.set(k, f.far); }
    return flat.filter((f) => f.d.p.id === id && f.far > near.get(key(f.u, f.v))! - R * 0.012);
  }
  /** The side from which most of a part can be seen, near the side that suits the movement. */
  private side(id: string, m: Posed): THREE.Vector3 {
    const clip = this.moves[this.move]?.clip, first = clip?.turn ?? 20, at = (turn: number) => V().setFromSphericalCoords(1, (90 - (clip?.tilt ?? 12)) * RAD, turn * RAD); let best = at(first), most = 0;
    for (let i = 0; i < 12; i++) { const turn = first + i * 30, d = at(turn), n = this.seen(id, m.dots, d).length * (1 + 0.25 * Math.cos((turn - first) * RAD)); if (n > most) { most = n; best = d; } }
    return best;
  }

  /** The file's own material, which can also glow, fade, dissolve, move away and be cut. A plate behind a model, named 'one side', is not there for whoever looks from its other side. */
  private skin(from: THREE.Material, look: Look) {
    const m = from.clone(); if (from.name !== 'one side') m.side = THREE.DoubleSide; m.clippingPlanes = [this.cut];
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uGlow: look.glow, uDim: look.dim, uGone: look.gone, uShift: look.shift, uCut: look.cut });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uShift;').replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz += (viewMatrix * vec4(uShift, 0.0)).xyz; gl_Position = projectionMatrix * mvPosition;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow, uDim, uGone, uCut;')
        .replace('#include <opaque_fragment>', `
          if (uGone > 0.001 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) < uGone * 1.05) discard;
          // Behind a cut, the inner side of a hollow shape is shown as a flat face, so it looks solid.
          if (!gl_FrontFacing && uCut > 0.02) outgoingLight = diffuseColor.rgb * 0.95;
          // What shines by itself, such as the Sun, goes on shining when another part is lit.
          float own = 0.0;
          #ifdef STANDARD
            own = smoothstep(0.5, 1.0, max(totalEmissiveRadiance.r, totalEmissiveRadiance.g));
          #endif
          outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(0.3, 0.6, 0.1))) * vec3(0.6, 0.65, 0.75), uDim * 0.7 * (1.0 - own));
          // Something see-through steps back when another part is lit, and gets fuller when it is lit itself.
          #ifndef OPAQUE
            diffuseColor.a = mix(diffuseColor.a * (1.0 - 0.5 * uDim), min(1.0, diffuseColor.a + 0.3 * min(1.0, diffuseColor.a * 8.0)), uGlow);
          #endif
          float edge = 0.4;
          #ifdef STANDARD
            edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
          #endif
          // The same orange on every colour: a pale part would only turn cream.
          outgoingLight = mix(outgoingLight, vec3(1.0, 0.27, 0.01) * (0.3 + 0.85 * min(1.0, dot(outgoingLight, vec3(0.3, 0.6, 0.1)))), uGlow * 0.88) + uGlow * vec3(1.0, 0.45, 0.05) * 0.25 * edge;
          #include <opaque_fragment>`);
    };
    return m;
  }

  /** Whether this piece of the file's own cutaway is away now. */
  private covered(p: Piece) { return p.cover === 'goes' ? this.open > 0.35 : p.cover === 'comes' && this.open <= 0.35; }
  /** Whether it is out of the learner's sight now: hidden, cut away, or stepped aside for the lit part. */
  private away(p: Piece) { return (!!p.kind && p.kind !== this.kind) || this.hidden.has(p.id) || this.covered(p) || !!this.body.clears?.[this.part]?.includes(p.id); }
  /** The pieces of a part in what is shown now. */
  private of(id: string) { return this.pieces.filter((x) => x.id === id && (!x.kind || x.kind === this.kind)); }
  /** What a ray from the learner's eye meets first. Pulled-apart parts are drawn moved, so the ray is moved the other way. */
  private meet(x: number, y: number): { id: string; mesh: THREE.Mesh; point: THREE.Vector3 } | null {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x, y), this.camera); let best: { id: string; mesh: THREE.Mesh; point: THREE.Vector3; d: number } | null = null;
    for (const p of this.pieces) {
      // Something see-through that has no name, such as the shadow of night, is not in the way.
      if (this.away(p) || (!p.id && p.meshes.every((m) => [m.material].flat().every((x) => x.transparent)))) continue; const s = p.look.shift.value, r = new THREE.Raycaster(ray.ray.origin.clone().sub(s), ray.ray.direction);
      const h = r.intersectObjects(p.meshes, false).find((h) => this.cut.distanceToPoint(h.point.clone().add(s)) > 0);
      if (h && (!best || h.distance < best.d)) best = { id: p.id, mesh: h.object as THREE.Mesh, point: h.point.clone(), d: h.distance };
    }
    return best;
  }
  private under(x: number, y: number) { const b = this.canvas.getBoundingClientRect(); return this.meet(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2)?.id ?? ''; }
  /** Looks for a place on the lit part that nothing else covers, from its middle outwards. */
  private aim() {
    const p = this.of(this.part).find((x) => !this.covered(x)); this.mark = null; if (!p) return;
    if (this.soft) {
      // In the middle of the largest patch of it that shows.
      const { dots } = this.measure(); this.apply(); this.scene.updateMatrixWorld(true); this.place(dots); const cells = new Map(this.seen(p.id, dots, this.camera.position.clone().sub(this.look.target)).map((x) => [`${x.u} ${x.v}`, x])); let most = 0;
      for (const a of cells.values()) { let n = 0; for (const b of cells.values()) { const d = Math.hypot(a.u - b.u, a.v - b.v); if (d < 5) n += 5 - d; } const q = a.d.at.clone().project(this.camera); if (Math.max(Math.abs(q.x), Math.abs(q.y)) < 0.95 && n > most) { most = n; this.mark = { mesh: a.d.mesh, at: V(), i: a.d.i }; } }
      return;
    }
    const c = this.now(p).add(p.look.shift.value), right = V(1, 0, 0).applyQuaternion(this.camera.quaternion), up = V(0, 1, 0).applyQuaternion(this.camera.quaternion);
    for (const [r, n] of [[0, 1], [0.35, 6], [0.7, 8], [0.92, 10]]) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.6, q = c.clone().addScaledVector(right, Math.cos(a) * r * p.r).addScaledVector(up, Math.sin(a) * r * p.r).project(this.camera), h = this.meet(q.x, q.y);
      if (h?.id === p.id) { this.mark = { mesh: h.mesh, at: h.mesh.worldToLocal(h.point) }; return; }
    }
    // A part of many pieces far from each other has nothing in its middle: then the pieces themselves are tried.
    const big = p.meshes.filter((m) => m.visible); for (let i = 0; i < 48 && big.length; i++) {
      const m = big[i % big.length], n = m.geometry.attributes.position.count, q = m.getVertexPosition(Math.floor(((i * 0.618) % 1) * n), V()).applyMatrix4(m.matrixWorld).add(p.look.shift.value).project(this.camera), h = Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.95 ? this.meet(q.x, q.y) : null;
      if (h?.id === p.id) { this.mark = { mesh: h.mesh, at: h.mesh.worldToLocal(h.point) }; return; }
    }
  }
  spot(part: string) {
    const p = this.of(part)[0]; if (!p) return null;
    const at = this.mark && this.of(part).some((x) => x.meshes.includes(this.mark!.mesh)) ? this.mark.mesh.localToWorld(this.mark.i === undefined ? this.mark.at.clone() : this.mark.mesh.getVertexPosition(this.mark.i, V())) : (this.posed[this.move]?.parts.get(part)?.getCenter(V()) ?? this.now(p)), q = at.add(p.look.shift.value).project(this.camera);
    return { x: ((q.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - q.y) / 2) * this.canvas.clientHeight };
  }

  set(at: Record<string, number>) { const kind = this.body.kinds ? Math.round(at.kind ?? 1) : 1; if (kind !== this.kind) { this.kind = kind; this.mark = null; } this.open = (at.open ?? 0) / 100; this.apart = (at.apart ?? 0) / 100; this.speed = (at.speed ?? 100) / 100; this.moment = at.moment === undefined ? undefined : at.moment / 100;
    const move = this.body.clips ? Math.min(this.moves.length - 1, Math.round(at.move ?? 0)) : 0; if (move !== this.move) { this.move = move; this.moves[move].time = 0; this.mark = null; }
  }
  show(part: string, turn = true, at: Record<string, number> = {}) {
    this.part = part; this.since = 0; if (!turn) return;
    const p = part ? this.of(part)[0] : undefined, fit = (r: number) => r / Math.sin(Math.min(FOV / 2, Math.atan(Math.tan((FOV / 2) * RAD) * this.camera.aspect) / RAD) * RAD); let far: number, to: THREE.Vector3, out: THREE.Vector3, box: THREE.Box3 | null = null;
    if (this.soft) {
      const m = this.measure(), q = part ? m.parts.get(part) : undefined, clip = this.moves[this.move]?.clip, mid = m.whole.getCenter(V()), high = m.whole.getSize(V()).length(); this.apply();
      box = q ? q.clone().expandByScalar(q.getSize(V()).length() < high * 0.6 ? R * 0.14 : 0) : m.whole; far = 0; to = q ? mid.lerp(q.getCenter(V()), 0.95) : mid;
      out = q ? this.side(part, m) : !clip && this.body.view ? V(...this.body.view) : V().setFromSphericalCoords(1, (90 - (clip?.tilt ?? 8)) * RAD, (clip?.turn ?? 20) * RAD);
    } else {
      const home = this.homes[this.body.kinds ? this.kind : 0], near = this.body.near ?? 0.45, c = p ? this.now(p).addScaledVector(p.away, this.apart) : home.c.clone(), whole = Math.max(this.open > 0.35 ? home.all : home.r, ...(this.apart ? this.pieces : []).map((x) => x.middle.clone().addScaledVector(x.away, this.apart).length() + x.r * Math.min(1, this.apart * 9)));
      // A part is shown with some of what is around it, so the learner knows where it is.
      far = fit(p ? Math.min(whole, Math.max(p.r * 1.9, whole * near)) : whole) * 1.08; to = home.c.clone().lerp(c, p?.rides ? 1 : near >= 1 ? 0 : p && p.r > whole * 0.7 ? 0.3 : this.body.follow ? 1 : 0.9); c.sub(home.c);
      // What goes round the middle is seen from the side, a little from the middle: a planet shows its day, and the Sun is never in front of it.
      const round = p?.rides?.round ? Math.atan2(c.x, c.z) + 115 * RAD : 0, high = this.body.view ? V(...this.body.view).normalize().y : 0.35;
      out = round ? V(Math.sin(round), Math.tan(Math.asin(high)) * 0.7, Math.cos(round)) : this.open > 0.35 ? this.face.clone().add(V(0.28, 0.22, 0.1)) : this.body.view ? V(...this.body.view) : c.length() > 0.2 && this.apart < 0.3 ? V(c.x, c.y * 0.6 + 0.15, c.z + R * 0.55) : V(0.35, 0.3, 1);
    }
    // An angle that was asked for wins over the best view of the part.
    const s = new THREE.Spherical().setFromVector3(out); if (at.turn !== undefined) { s.theta = at.turn * RAD; if (at.tilt === undefined) s.phi = 78 * RAD; } if (at.tilt !== undefined) s.phi = (90 - at.tilt) * RAD;
    // A body is long and thin, so it is its box as seen from there that has to fit, not the ball around it.
    if (box) { const z = V().setFromSpherical(s).normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), t = Math.tan((FOV / 2) * RAD); for (let i = 0; i < 8; i++) { const c = V(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(to); far = Math.max(far, c.dot(z) + (Math.max(Math.abs(c.dot(y)), Math.abs(c.dot(x)) / this.camera.aspect) * 1.1) / t); } }
    const clip = this.moves[this.move]?.clip, about = this.body.follow && !p && clip?.about ? this.pieces.find((x) => x.id === clip.about) : undefined;
    if (about) { to = about.middle.clone(); far = fit(about.r * (clip!.wide ?? 2)); if (at.turn === undefined && clip!.turn !== undefined) s.theta = clip!.turn * RAD; if (at.tilt === undefined && clip!.tilt !== undefined) s.phi = (90 - clip!.tilt) * RAD; }
    // Something flat that goes round, seen as a whole: its outer circle has to fit, not the ball around it, which would leave it small.
    else if (this.body.follow && !p) { const z = V().setFromSpherical(s).normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), t = Math.tan((FOV / 2) * RAD); far = 0; for (let i = 0; i < 24; i++) { const c = V(Math.cos((i * Math.PI) / 12), 0, Math.sin((i * Math.PI) / 12)).multiplyScalar(R); far = Math.max(far, c.dot(z) + (Math.max(Math.abs(c.dot(y)), Math.abs(c.dot(x)) / this.camera.aspect) * 1.04) / t); } }
    far /= (at.zoom ?? 100) / 100;
    this.gaze = this.body.seenFrom?.[part] && at.turn === undefined && at.tilt === undefined ? far : 0;
    this.along = p?.rides ? { p, was: this.now(p) } : null; this.look.minDistance = this.body.follow ? 0.12 : Math.min(0.6, far * 0.4);
    s.radius = far; this.goal = { to, eye: V().setFromSpherical(s).add(to) };
  }
  size(w: number, h: number) { if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  /** Puts every movement at its own time, as much of it as is shown. */
  private apply() { for (const m of this.moves) for (const a of m.actions) { a.setEffectiveWeight(m.share); a.time = m.time % a.getClip().duration; } this.mixer?.update(0); }
  /** Keeps up with parts that travel, and takes the camera along with the lit one. */
  private gaze = 0;
  private travel() {
    for (const p of this.pieces) {
      if (!p.home) continue; const now = p.home.mesh.localToWorld(p.home.at.clone()), way = now.clone().sub(p.middle); p.middle.copy(now);
      if (p.id && p.id === (this.part || this.moves[this.move]?.clip?.about)) for (const v of [this.look.target, this.camera.position, this.goal?.to, this.goal?.eye]) v?.add(way);
    }
    const l = this.body.lamp, of = (id: string) => this.pieces.find((p) => p.id === id)!.middle; if (l && this.lamp) { this.lamp.position.copy(of(l.from)); this.lamp.target.position.copy(of(l.to)); this.lamp.target.updateMatrixWorld(); this.lamp.shadow.intensity = this.moves[this.move]?.clip?.shadows ? 1 : 0; }
    // Looked at from another part, the learner stays on the line between the two as they move.
    const eye = this.body.seenFrom?.[this.part]; if (eye && this.gaze) { const to = of(this.part), out = of(eye).clone().sub(to).normalize(); this.goal = { to: to.clone(), eye: to.clone().addScaledVector(out, this.gaze) }; }
  }
  frame(dt: number) {
    const k = 1 - Math.exp(-dt * 5), slow = 1 - Math.exp(-dt * 4);
    this.shownOpen += (this.open - this.shownOpen) * slow; this.shownApart += (this.apart - this.shownApart) * slow; this.shownSpeed += (this.speed - this.shownSpeed) * slow;
    // At the end of the cut the plane goes through the middle.
    this.cut.constant = this.shownOpen < 0.005 || this.body.cutaway ? 99 : R * 1.02 * (1 - this.shownOpen) + 0.002;
    if (this.mixer) {
      let sum = 0; this.moves.forEach((m, i) => { m.share += ((i === this.move ? 1 : 0) - m.share) * k; if (m.share < 0.002) m.share = 0; sum += m.share; });
      this.moves.forEach((m, i) => { m.share /= sum; if (i !== this.move) return; if (this.moment === undefined) m.time = (m.time + dt * this.shownSpeed) % m.long; else m.time += (this.moment * m.long * 0.9999 - m.time) * slow; });
      this.apply(); this.scene.updateMatrixWorld(true); this.travel();
      // The view goes along with a lit part that travels, so it stays big and in the middle.
      if (this.along) { const at = this.now(this.along.p), step = at.clone().sub(this.along.was);
        if (this.along.p.rides!.round) { const a = this.along.was, by = Math.atan2(at.x, at.z) - Math.atan2(a.x, a.z), up = V(0, 1, 0); this.camera.position.sub(a).applyAxisAngle(up, by).add(a); this.look.target.sub(a).applyAxisAngle(up, by).add(a); this.goal?.eye.sub(a).applyAxisAngle(up, by).add(a); this.goal?.to.sub(a).applyAxisAngle(up, by).add(a); }
        this.along.was = at; this.camera.position.add(step); this.look.target.add(step); this.goal?.eye.add(step); this.goal?.to.add(step); }
    }
    const clip = this.part ? undefined : this.moves[this.move]?.clip, busy = !!clip?.uses?.length;
    for (const p of this.pieces) {
      const mine = !p.id ? 0 : p.id === this.part || clip?.uses?.includes(p.id) ? 1 : clip?.helps?.includes(p.id) ? 0.35 : 0, l = p.look; l.glow.value += (mine * (typeof this.body.glow === 'object' ? this.body.glow[p.id] ?? 1 : this.body.glow ?? 1) - l.glow.value) * k; l.dim.value += (((this.part || busy) && !mine ? 1 : 0) - l.dim.value) * k; l.gone.value += ((this.away(p) ? 1 : 0) - l.gone.value) * k;
      l.cut.value = this.body.cutaway ? 0 : this.shownOpen; l.shift.value.copy(p.away).multiplyScalar(this.shownApart); p.meshes.forEach((m) => { m.visible = l.gone.value < 0.95; });
    }
    if (this.goal) {
      // Round the model, never through it.
      const g = 1 - Math.exp(-dt * 2.6), a = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.look.target)), b = new THREE.Spherical().setFromVector3(this.goal.eye.clone().sub(this.goal.to)), way = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
      a.theta += way * g; a.phi += (b.phi - a.phi) * g; a.radius += (b.radius - a.radius) * g;
      this.look.target.lerp(this.goal.to, g); this.camera.position.setFromSpherical(a).add(this.look.target); const near = Math.min(0.02, b.radius * 0.01); if (this.camera.position.distanceTo(this.goal.eye) < near && this.look.target.distanceTo(this.goal.to) < near) this.goal = null;
    }
    this.look.update(); this.camera.updateMatrixWorld(); this.since -= dt; if (this.part && this.since <= 0) { this.since = this.goal ? 0.35 : 1.2; this.aim(); }
    this.renderer.render(this.scene, this.camera);
  }
}
