/** Draws any 3D model from its file and its card: turns it, comes closer, cuts it open, pulls it apart, lights parts up, hides them, and plays the file's own animation. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Body } from '../../shared/play/card.ts';
import type { Viewer } from './viewer.ts';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Every model is made to fit in a ball of this size around the middle. */
const R = 1.25, FOV = 32, RAD = Math.PI / 180;
/** The ball that holds these shapes as they are now, measured point by point: the ball round a box is far too big. */
function ball(list: THREE.Mesh[], box: THREE.Box3) {
  const c = box.getCenter(V()), p = V(); let r = 0; for (const m of list) { const n = m.geometry.attributes.position.count, skip = Math.max(1, Math.floor(n / 20000)); for (let i = 0; i < n; i += skip) r = Math.max(r, m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld).distanceTo(c)); }
  return { c, r };
}
interface Look { glow: { value: number }; dim: { value: number }; gone: { value: number }; shift: { value: THREE.Vector3 }; cut: { value: number } }
interface Piece { id: string; /** A piece of the file's own cutaway. */ cover: '' | 'goes' | 'comes'; look: Look; meshes: THREE.Mesh[]; middle: THREE.Vector3; r: number; away: THREE.Vector3 }

export class Model3D implements Viewer {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 80); readonly look: OrbitControls;
  part = ''; hidden = new Set<string>(); onPick: (part: string) => void = () => {};
  private pieces: Piece[] = []; private face: THREE.Vector3; readonly cut: THREE.Plane;
  private open = 0; private shownOpen = 0; private apart = 0; private shownApart = 0; private speed = 1; private shownSpeed = 1; private moment: number | undefined; private time = 0; private long = 0;
  private mixer: THREE.AnimationMixer | null = null; private goal: { eye: THREE.Vector3; to: THREE.Vector3 } | null = null;
  /** Where the lit part's name points: a place on it that can be seen. */
  private mark: { mesh: THREE.Mesh; at: THREE.Vector3 } | null = null; private since = 0;

  constructor(readonly canvas: HTMLCanvasElement, readonly body: Body) {
    this.face = V(...(body.cut ?? [0, 0, 1])).normalize(); this.cut = new THREE.Plane(this.face.clone().negate(), 9);
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.localClippingEnabled = true;
    const room = new THREE.PMREMGenerator(r); this.scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.6; room.dispose();
    const light = (c: string, n: number, p: THREE.Vector3) => { const l = new THREE.DirectionalLight(c, n); l.position.copy(p); this.scene.add(l); };
    light('#fff4e8', 2.2, V(3, 5, 5)); light('#9cc0ff', 1.3, V(-6, 1.5, -3)); light('#ffd2b8', 0.7, V(5, -2, -5));
    this.camera.position.set(1.4, 1.2, 5);
    const o = (this.look = new OrbitControls(this.camera, canvas)); o.enableDamping = true; o.enablePan = false; o.minDistance = 0.6; o.maxDistance = 16; o.addEventListener('start', () => { this.goal = null; });
    let down = { x: 0, y: 0 };
    canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', (e) => { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) this.onPick(this.under(e.clientX, e.clientY)); });
  }

  async load() {
    const file = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(this.body.file), all = file.scene, fit = new THREE.Group(); fit.add(all); this.scene.add(fit);
    const clips = file.animations.filter((c) => !this.body.clip || c.name === this.body.clip);
    if (this.body.clip && !clips.length) throw new Error(`The model has no animation called ${this.body.clip}. It has: ${file.animations.map((c) => c.name).join(', ') || 'none'}.`);
    if (clips.length) { this.mixer = new THREE.AnimationMixer(all); this.long = Math.max(...clips.map((c) => c.duration)); clips.forEach((c) => this.mixer!.clipAction(c).play()); }
    // It has to fit at every moment of its movement.
    const box = new THREE.Box3(), list: THREE.Mesh[] = [], times = this.mixer ? 8 : 1, at = (i: number) => { this.mixer?.setTime((this.long * i) / 8); fit.updateMatrixWorld(true); }; all.traverse((o) => { if ((o as THREE.Mesh).isMesh) list.push(o as THREE.Mesh); });
    for (let i = 0; i < times; i++) { at(i); box.expandByObject(all, true); }
    let r = 0; for (let i = 0; i < times; i++) { at(i); r = Math.max(r, ball(list, box).r); } at(0); const mid = box.getCenter(V());
    fit.scale.setScalar(R / r); fit.position.copy(mid).multiplyScalar(-R / r); fit.updateMatrixWorld(true);
    const named = (o: THREE.Object3D | null): string => { for (; o; o = o.parent) { const n = [o.name, o.userData.name]; const p = this.body.parts.find((p) => p.nodes.some((x) => n.includes(x))); if (p) return p.id; } return ''; };
    const has = (o: THREE.Object3D | null, names?: string[]) => { for (; o && names; o = o.parent) if (names.includes(o.name) || names.includes(o.userData.name)) return true; return false; };
    all.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) { if ((o as THREE.Light).isLight) o.visible = false; return; }
      const id = named(m), cover = has(m, this.body.cutaway?.goes) ? 'goes' : has(m, this.body.cutaway?.comes) ? 'comes' : ''; let p = this.pieces.find((x) => x.id === id && x.cover === cover);
      if (!p) this.pieces.push((p = { id, cover, meshes: [], middle: V(), r: 0, away: V(), look: { glow: { value: 0 }, dim: { value: 0 }, gone: { value: 0 }, shift: { value: V() }, cut: { value: 0 } } }));
      m.frustumCulled = false; m.material = Array.isArray(m.material) ? m.material.map((x) => this.skin(x, p.look)) : this.skin(m.material, p.look); p.meshes.push(m);
    });
    for (const p of this.body.parts) if (!this.pieces.some((x) => x.id === p.id)) throw new Error(`The model has no ${p.en}.`);
    for (const p of this.pieces) { const b = new THREE.Box3(); p.meshes.forEach((m) => b.expandByObject(m, true)); const s = ball(p.meshes, b); p.middle.copy(s.c); p.r = Math.min(s.r, R); }
    // The pieces of one part stay together.
    for (const p of this.pieces) { const whole = this.pieces.filter((x) => x.id === p.id).sort((a, b) => b.r - a.r)[0]; if (p.id) { p.middle.copy(whole.middle); p.r = whole.r; } }
    // Parts go straight out from the middle. Those that all have the same middle, one inside another, are laid out in a row by size.
    const same = this.pieces.filter((p) => p.middle.length() < 0.12 && p.cover === '').sort((a, b) => b.r - a.r); let x = 0;
    if (same.length > 1) { same.forEach((p, i) => { x += i ? p.r + 0.15 : 0; p.away.set(x, 0, 0); x += p.r; }); const half = (x - same[0].r) / 2; same.forEach((p) => { p.away.x -= half; }); }
    for (const p of this.pieces) if (!same.includes(p)) p.away.copy(p.middle).multiplyScalar(1.1);
    for (const p of this.pieces) { const to = this.body.away?.[p.id]; if (to) p.away.set(...to).multiplyScalar(R / r); }
  }

  /** The file's own material, which can also glow, fade, dissolve, move away and be cut. */
  private skin(from: THREE.Material, look: Look) {
    const m = from.clone(); m.side = THREE.DoubleSide; m.clippingPlanes = [this.cut];
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uGlow: look.glow, uDim: look.dim, uGone: look.gone, uShift: look.shift, uCut: look.cut });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uShift;').replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz += (viewMatrix * vec4(uShift, 0.0)).xyz; gl_Position = projectionMatrix * mvPosition;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow, uDim, uGone, uCut;')
        .replace('#include <opaque_fragment>', `
          if (uGone > 0.001 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) < uGone * 1.05) discard;
          // Behind a cut, the inner side of a hollow shape is shown as a flat face, so it looks solid.
          if (!gl_FrontFacing && uCut > 0.02) outgoingLight = diffuseColor.rgb * 0.95;
          outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(0.3, 0.6, 0.1))) * vec3(0.6, 0.65, 0.75), uDim * 0.7);
          // Something see-through steps back when another part is lit, and gets fuller when it is lit itself.
          #ifndef OPAQUE
            diffuseColor.a = mix(diffuseColor.a * (1.0 - 0.5 * uDim), min(1.0, diffuseColor.a + 0.3), uGlow);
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
  private away(p: Piece) { return this.hidden.has(p.id) || this.covered(p) || !!this.body.clears?.[this.part]?.includes(p.id); }
  /** What a ray from the learner's eye meets first. Pulled-apart parts are drawn moved, so the ray is moved the other way. */
  private meet(x: number, y: number): { id: string; mesh: THREE.Mesh; point: THREE.Vector3 } | null {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x, y), this.camera); let best: { id: string; mesh: THREE.Mesh; point: THREE.Vector3; d: number } | null = null;
    for (const p of this.pieces) {
      if (this.away(p)) continue; const s = p.look.shift.value, r = new THREE.Raycaster(ray.ray.origin.clone().sub(s), ray.ray.direction);
      const h = r.intersectObjects(p.meshes, false).find((h) => this.cut.distanceToPoint(h.point.clone().add(s)) > 0);
      if (h && (!best || h.distance < best.d)) best = { id: p.id, mesh: h.object as THREE.Mesh, point: h.point.clone(), d: h.distance };
    }
    return best;
  }
  private under(x: number, y: number) { const b = this.canvas.getBoundingClientRect(); return this.meet(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2)?.id ?? ''; }
  /** Looks for a place on the lit part that nothing else covers, from its middle outwards. */
  private aim() {
    const p = this.pieces.find((x) => x.id === this.part && !this.covered(x)); this.mark = null; if (!p) return;
    const c = p.middle.clone().add(p.look.shift.value), right = V(1, 0, 0).applyQuaternion(this.camera.quaternion), up = V(0, 1, 0).applyQuaternion(this.camera.quaternion);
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
    const p = this.pieces.find((x) => x.id === part); if (!p) return null;
    const at = this.mark && this.pieces.some((x) => x.id === part && x.meshes.includes(this.mark!.mesh)) ? this.mark.mesh.localToWorld(this.mark.at.clone()) : p.middle.clone(), q = at.add(p.look.shift.value).project(this.camera);
    return { x: ((q.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - q.y) / 2) * this.canvas.clientHeight };
  }

  set(at: Record<string, number>) { this.open = (at.open ?? 0) / 100; this.apart = (at.apart ?? 0) / 100; this.speed = (at.speed ?? 100) / 100; this.moment = at.moment === undefined ? undefined : at.moment / 100; }
  show(part: string, turn = true, at: Record<string, number> = {}) {
    this.part = part; this.since = 0; if (!turn) return;
    const p = part ? this.pieces.find((x) => x.id === part) : undefined, c = p ? p.middle.clone().addScaledVector(p.away, this.apart) : V();
    const whole = Math.max(R, ...this.pieces.map((x) => x.middle.clone().addScaledVector(x.away, this.apart).length() + x.r * Math.min(1, this.apart * 9))), fit = (r: number) => r / Math.sin(Math.min(FOV / 2, Math.atan(Math.tan((FOV / 2) * RAD) * this.camera.aspect) / RAD) * RAD);
    // A part is shown with some of what is around it, so the learner knows where it is.
    const far = (fit(p ? Math.min(whole, Math.max(p.r * 1.9, whole * (this.body.near ?? 0.45))) : whole) * 1.08) / ((at.zoom ?? 100) / 100), to = p ? c.clone().multiplyScalar(p.r > whole * 0.7 ? 0.3 : 0.9) : V();
    const cutting = this.open > 0.35, out = cutting ? this.face.clone().add(V(0.28, 0.22, 0.1)) : this.body.view ? V(...this.body.view) : c.length() > 0.2 && this.apart < 0.3 ? V(c.x, c.y * 0.6 + 0.15, c.z + R * 0.55) : V(0.35, 0.3, 1);
    // An angle that was asked for wins over the best view of the part.
    const s = new THREE.Spherical().setFromVector3(out); if (at.turn !== undefined) { s.theta = at.turn * RAD; if (at.tilt === undefined) s.phi = 78 * RAD; } if (at.tilt !== undefined) s.phi = (90 - at.tilt) * RAD;
    s.radius = far; this.goal = { to, eye: V().setFromSpherical(s).add(to) };
  }
  size(w: number, h: number) { if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  frame(dt: number) {
    const k = 1 - Math.exp(-dt * 5), slow = 1 - Math.exp(-dt * 4);
    this.shownOpen += (this.open - this.shownOpen) * slow; this.shownApart += (this.apart - this.shownApart) * slow; this.shownSpeed += (this.speed - this.shownSpeed) * slow;
    // At the end of the cut the plane goes through the middle.
    this.cut.constant = this.shownOpen < 0.005 || this.body.cutaway ? 99 : R * 1.02 * (1 - this.shownOpen) + 0.002;
    if (this.mixer) { if (this.moment === undefined) this.time = (this.time + dt * this.shownSpeed) % this.long; else this.time += (this.moment * this.long * 0.9999 - this.time) * slow; this.mixer.setTime(this.time); this.scene.updateMatrixWorld(true); }
    for (const p of this.pieces) {
      const mine = p.id === this.part && !!p.id, l = p.look; l.glow.value += ((mine ? 1 : 0) - l.glow.value) * k; l.dim.value += ((this.part && !mine ? 1 : 0) - l.dim.value) * k; l.gone.value += ((this.away(p) ? 1 : 0) - l.gone.value) * k;
      l.cut.value = this.body.cutaway ? 0 : this.shownOpen; l.shift.value.copy(p.away).multiplyScalar(this.shownApart); p.meshes.forEach((m) => { m.visible = l.gone.value < 0.95; });
    }
    if (this.goal) {
      // Round the model, never through it.
      const g = 1 - Math.exp(-dt * 2.6), a = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.look.target)), b = new THREE.Spherical().setFromVector3(this.goal.eye.clone().sub(this.goal.to)), way = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
      a.theta += way * g; a.phi += (b.phi - a.phi) * g; a.radius += (b.radius - a.radius) * g;
      this.look.target.lerp(this.goal.to, g); this.camera.position.setFromSpherical(a).add(this.look.target); if (this.camera.position.distanceTo(this.goal.eye) < 0.02) this.goal = null;
    }
    this.look.update(); this.camera.updateMatrixWorld(); this.since -= dt; if (this.part && this.since <= 0) { this.since = this.goal ? 0.35 : 1.2; this.aim(); }
    this.renderer.render(this.scene, this.camera);
  }
}
