/** Draws a 3D heart that beats, opens and shows its blood. Everything that moves goes through one bend of space, so the parts never come apart. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Body } from '../../shared/play/bodies.ts';
import type { Viewer } from './viewer.ts';
import { moment, type Moment } from '../../shared/play/beat.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** The file is in metres, placed as in a body. Here the heart is about 2 units high, around the middle. */
const MID = V(0.037, 0.445, -0.056), SIZE = 21;
const at = (x: number, y: number, z: number) => V(x, y, z).sub(MID).multiplyScalar(SIZE);
/** The flat ring that holds the valves, and the tip. */
const BASE = at(0.017, 0.455, -0.05), TIP = at(0.094, 0.402, -0.034), AXIS = TIP.clone().sub(BASE), LONG = AXIS.length(); AXIS.normalize();
/** The cut goes through all four rooms at once, as doctors look at a heart. This way faces the learner. */
const FACE = V(0.45, 0.8, 0.4).normalize(), SEE = V(0.3, 0.72, 0.62).normalize();
const COLOURS: Record<string, string> = { ra: '#8f3a44', rv: '#a5383a', la: '#a8433f', lv: '#b23a34', septum: '#a93f3b', tricuspid: '#e8c9ae', pulmonary: '#e8c9ae', mitral: '#ecd0b4', aortic: '#ecd0b4', papillary: '#d0776a' };
const BLUE = new THREE.Color('#4d8dff'), RED = new THREE.Color('#ff3b30');

const BEND = /* glsl */ `
uniform vec3 uBase, uAxis; uniform float uLong, uA, uV;
vec3 bend(vec3 p) {
  vec3 d = p - uBase; float s = dot(d, uAxis) / uLong; vec3 r = d - uAxis * s * uLong;
  float v = uV * smoothstep(-0.12, 0.35, s), a = uA * smoothstep(0.06, -0.35, s), pull = clamp(s, 0.0, 1.0);
  r *= 1.0 - 0.17 * v - 0.11 * a + 0.05 * uV * smoothstep(0.0, -0.4, s);
  float t = 0.2 * v * pull, c = cos(t), n = sin(t); r = r * c + cross(uAxis, r) * n;
  return uBase + uAxis * (s * uLong + 0.11 * uLong * uV * (1.0 - smoothstep(0.0, 1.0, s))) + r;
}`;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The same bend for labels and blood. */
function bend(p: THREE.Vector3, m: Moment, out = new THREE.Vector3()) {
  const d = p.clone().sub(BASE), s = d.dot(AXIS) / LONG, r = d.addScaledVector(AXIS, -s * LONG), v = m.ventricles * smooth(-0.12, 0.35, s), a = m.atria * (1 - smooth(-0.35, 0.06, s));
  r.multiplyScalar(1 - 0.17 * v - 0.11 * a + 0.05 * m.ventricles * (1 - smooth(-0.4, 0, s))).applyAxisAngle(AXIS, 0.2 * v * Math.min(1, Math.max(0, s)));
  return out.copy(BASE).addScaledVector(AXIS, s * LONG + 0.11 * LONG * m.ventricles * (1 - smooth(0, 1, s))).add(r);
}

const NOISE = /* glsl */ `
float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { return 0.55 * vn(p) + 0.28 * vn(p * 2.1) + 0.17 * vn(p * 4.3); }`;

interface Shape { mesh: THREE.Mesh; part: string; glow: { value: number }; dim: { value: number }; gone: { value: number } }

/** The way of the blood: through where it enters, the room, the valve, the next room, the other valve, and out. */
const WAYS = [
  { colour: BLUE, points: [at(-0.02, 0.512, -0.052), at(-0.014, 0.478, -0.056), at(-0.0065, 0.4495, -0.0548), at(0.012, 0.43, -0.044), at(0.036, 0.42, -0.03), at(0.05, 0.43, -0.024), at(0.032, 0.458, -0.024), at(0.02, 0.481, -0.031), at(0.014, 0.5, -0.045), at(0.024, 0.515, -0.066)], inlet: 3 / 9, outlet: 7 / 9 },
  { colour: RED, points: [at(-0.03, 0.478, -0.112), at(-0.012, 0.47, -0.094), at(0.008, 0.462, -0.078), at(0.027, 0.446, -0.067), at(0.058, 0.43, -0.06), at(0.07, 0.424, -0.054), at(0.044, 0.442, -0.056), at(0.014, 0.463, -0.051), at(0.002, 0.49, -0.044), at(-0.004, 0.52, -0.05)], inlet: 3 / 9, outlet: 7 / 9 },
].map((w) => ({ ...w, curve: new THREE.CatmullRomCurve3(w.points, false, 'centripetal') }));
/** Where the hollow of each room is, once the heart is open. */
const ROOMS: Record<string, [number, number]> = { ra: [0, 2], rv: [0, 4], la: [1, 2], lv: [1, 4] };
const DOTS = 260;

export class Heart3D implements Viewer {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60); readonly look: OrbitControls;
  bpm = 72; open = 0; speed = 1; phase = 0; now: Moment = moment(0, 72); part = '';
  /** Parts that are taken away. They dissolve, and come back the same way. */
  hidden = new Set<string>();
  /** Called with a part when the learner presses on it, or '' beside the heart. */
  onPick: (part: string) => void = () => {};
  private shapes: Shape[] = []; private anchors = new Map<string, THREE.Vector3>();
  private bent = { uBase: { value: BASE }, uAxis: { value: AXIS }, uLong: { value: LONG }, uA: { value: 0 }, uV: { value: 0 } };
  /** Everything in front of this is cut away. */
  readonly cut = new THREE.Plane(FACE.clone().negate(), 9);
  private dots!: THREE.Points; private flow = WAYS.flatMap((_, w) => Array.from({ length: DOTS }, (_x, i) => ({ w, u: i / DOTS, off: V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.3), pace: 0.8 + Math.random() * 0.4 })));
  private goal: { eye: THREE.Vector3; to: THREE.Vector3 } | null = null; private shownOpen = 0;

  private to: Record<string, number> | null = null;
  /** Goes to these settings little by little. */
  set(at: Record<string, number>) { this.to = at; this.open = at.open / 100; }

  constructor(readonly canvas: HTMLCanvasElement, readonly body: Body) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.localClippingEnabled = true;
    const room = new THREE.PMREMGenerator(r); this.scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.42; room.dispose();
    const light = (c: string, n: number, p: THREE.Vector3) => { const l = new THREE.DirectionalLight(c, n); l.position.copy(p); this.scene.add(l); };
    light('#fff1e2', 2.5, V(3, 5, 5)); light('#6fa8ff', 2.4, V(-6, 1.5, -3)); light('#ff8a5c', 1.5, V(5, -2, -5));
    this.camera.position.copy(V(-0.6, 0.6, 6.6));
    const o = (this.look = new OrbitControls(this.camera, canvas)); o.enableDamping = true; o.enablePan = false; o.minDistance = 2.6; o.maxDistance = 10; o.addEventListener('start', () => { this.goal = null; });
    let down = { x: 0, y: 0 };
    canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', (e) => { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) this.onPick(this.under(e.clientX, e.clientY)); });
  }

  async load() {
    const file = await new GLTFLoader().loadAsync(this.body.file);
    file.scene.updateMatrixWorld(true);
    for (const p of this.body.parts) {
      const box = new THREE.Box3();
      file.scene.traverse((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh || !(p.nodes.includes(m.name) || p.nodes.includes(m.parent?.name ?? ''))) return;
        const g = m.geometry.clone().applyMatrix4(m.matrixWorld).translate(-MID.x, -MID.y, -MID.z).scale(SIZE, SIZE, SIZE); g.computeBoundingBox(); box.union(g.boundingBox!);
        const glow = { value: 0 }, dim = { value: 0 }, gone = { value: 0 }, mesh = new THREE.Mesh(g, this.skin(p.id, glow, dim, gone)); mesh.frustumCulled = false; this.scene.add(mesh); this.shapes.push({ mesh, part: p.id, glow, dim, gone });
      });
      if (box.isEmpty()) throw new Error(`The model has no ${p.en}.`);
      this.anchors.set(p.id, box.getCenter(V(0, 0, 0)));
    }
    const g = new THREE.BufferGeometry(), n = this.flow.length; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seen', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(this.flow.flatMap((f) => WAYS[f.w].colour.toArray())), 3));
    this.dots = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uSize: { value: 1 } },
      vertexShader: 'attribute float seen; attribute vec3 tint; uniform float uSize; varying float vSeen; varying vec3 vTint; void main() { vSeen = seen; vTint = tint; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = uSize / -p.z; }',
      fragmentShader: 'varying float vSeen; varying vec3 vTint; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float hi = smoothstep(0.5, 0.0, length(q - vec2(-0.35, -0.35))); gl_FragColor = vec4(vTint * (0.55 + 0.6 * sqrt(1.0 - r)) + hi * 0.45, vSeen * smoothstep(1.0, 0.75, r)); }',
    }));
    this.dots.frustumCulled = false; this.dots.renderOrder = 2; this.scene.add(this.dots);
  }

  /** Wet muscle: fibres, small differences in colour, a little fat in the groove. The inside of a wall that was cut is shown as cut flesh. */
  private skin(part: string, glow: { value: number }, dim: { value: number }, gone: { value: number }) {
    const valve = ['tricuspid', 'pulmonary', 'mitral', 'aortic'].includes(part);
    const m = new THREE.MeshPhysicalMaterial({ color: COLOURS[part] ?? '#a63c3a', roughness: valve ? 0.45 : 0.5, clearcoat: 0.55, clearcoatRoughness: 0.28, sheen: 0.4, sheenColor: new THREE.Color('#ff8a7a'), sheenRoughness: 0.5, side: THREE.DoubleSide, clippingPlanes: [this.cut] });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.bent, { uGlow: glow, uDim: dim, uGone: gone });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEND}\nvarying vec3 vAt;`).replace('#include <begin_vertex>', 'vAt = position; vec3 transformed = bend(position);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uBase, uAxis; uniform float uLong, uGlow, uDim, uGone; varying vec3 vAt;\n${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          if (uGone > 0.001 && fbm(vAt * 5.0) < uGone * 1.05) discard;
          vec3 dd = vAt - uBase; float along = dot(dd, uAxis) / uLong; vec3 swirl = vAt + cross(uAxis, dd) * 0.35;
          float fibre = fbm(vec3(swirl.x * 9.0, swirl.y * 26.0, swirl.z * 9.0)), blotch = fbm(vAt * 2.6 + 4.0);
          diffuseColor.rgb *= 0.72 + 0.42 * blotch + 0.22 * (fibre - 0.5);
          ${valve ? '' : 'float fat = smoothstep(0.42, 0.8, fbm(vAt * 3.4 + 9.0) + 0.26 * exp(-pow((along - 0.03) / 0.13, 2.0)) - 0.2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.45, 0.26), fat * 0.42);'}
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))) * vec3(0.5, 0.6, 0.75), uDim * 0.62);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float f0 = fbm(vec3(swirl.x * 9.0, swirl.y * 26.0, swirl.z * 9.0)) * 0.03; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 g = sign(det) * (dFdx(f0) * r1 + dFdy(f0) * r2); normal = normalize(abs(det) * normal - g); }`)
        .replace('#include <opaque_fragment>', `
          float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2);
          outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.0, 0.72, 0.42) + vec3(0.32, 0.12, 0.0), uGlow * 0.7) + uGlow * vec3(1.0, 0.55, 0.15) * 0.5 * edge;
          if (!gl_FrontFacing) { float g = fbm(vAt * 7.0); vec3 flesh = mix(vec3(0.46, 0.1, 0.09), vec3(0.62, 0.19, 0.15), g); flesh = mix(flesh, vec3(0.22, 0.15, 0.17), uDim * 0.6); outgoingLight = flesh * 0.85 + uGlow * vec3(0.3, 0.16, 0.05); }
          #include <opaque_fragment>`);
    };
    return m;
  }

  private under(x: number, y: number) {
    const b = this.canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), this.camera);
    const hit = ray.intersectObjects(this.shapes.filter((s) => !this.hidden.has(s.part)).map((s) => s.mesh), false).find((h) => this.cut.distanceToPoint(h.point) > 0);
    return hit ? this.shapes.find((s) => s.mesh === hit.object)!.part : '';
  }
  /** Where a part is on the screen, and whether it is on the side that is seen. */
  spot(part: string): { x: number; y: number; hidden: boolean } | null {
    const a = this.anchors.get(part); if (!a) return null;
    const room = ROOMS[part], p = bend(room && this.shownOpen > 0.5 ? WAYS[room[0]].points[room[1]] : a, this.now), q = p.clone().project(this.camera);
    return { x: ((q.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - q.y) / 2) * this.canvas.clientHeight, hidden: this.shownOpen < 0.35 && !['ra', 'rv', 'la', 'lv'].includes(part) };
  }
  /** Lights a part up and turns it towards the learner. '' is the whole heart. */
  show(part: string, turn = true, at: Record<string, number> = {}) {
    this.part = part; if (!turn) return;
    const a = part ? this.anchors.get(part) : V(0, 0, 0); if (!a) return;
    const out = this.open > 0.35 ? SEE.clone() : V(a.x * 0.9, a.y * 0.7 + 0.12, part ? a.z * 1.6 + 0.55 : 1), small = ['tricuspid', 'pulmonary', 'mitral', 'aortic', 'papillary'].includes(part);
    const wide = this.open > 0.35, far = (small ? (wide ? 5.4 : 3.7) : part ? (wide ? 6 : 4.9) : wide ? 6.5 : 5.7) * Math.max(1, 1.25 / this.camera.aspect);
    const to = a.clone().multiplyScalar(small ? 0.75 : 0.35); if (this.open > 0.35) to.addScaledVector(FACE, -Math.max(0, to.dot(FACE))); 
    // An angle that was asked for wins over the best view of the part. Half of it given, the other half stays as it would be.
    const s = new THREE.Spherical().setFromVector3(out), rad = Math.PI / 180;
    if (at.turn !== undefined) { s.theta = at.turn * rad; if (at.tilt === undefined) s.phi = (this.open > 0.35 ? 50 : 84) * rad; }
    if (at.tilt !== undefined) s.phi = (90 - at.tilt) * rad;
    s.radius = far; this.goal = { to, eye: V(0, 0, 0).setFromSpherical(s).add(to) };
  }
  size(w: number, h: number) { this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  frame(dt: number) {
    if (this.to) { const e = 1 - Math.exp(-dt * 3); this.bpm += (this.to.beat - this.bpm) * e; this.speed += (this.to.speed / 100 - this.speed) * e; }
    const step = (dt * this.speed * this.bpm) / 60; this.phase = (this.phase + step) % 1; const m = (this.now = moment(this.phase, this.bpm)); this.bent.uA.value = m.atria; this.bent.uV.value = m.ventricles;
    this.shownOpen += (this.open - this.shownOpen) * (1 - Math.exp(-dt * 4)); this.cut.constant = 1.45 - this.shownOpen * 1.45;
    const k = 1 - Math.exp(-dt * 5);
    for (const s of this.shapes) { const mine = s.part === this.part; s.glow.value += ((mine ? 1 : 0) - s.glow.value) * k; s.dim.value += ((this.part && !mine ? 1 : 0) - s.dim.value) * k; s.gone.value += ((this.hidden.has(s.part) ? 1 : 0) - s.gone.value) * k; s.mesh.visible = s.gone.value < 0.95; }
    if (this.goal) { const g = 1 - Math.exp(-dt * 2.6); 
      // Round the model, never through it.
      const a = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.look.target)), b = new THREE.Spherical().setFromVector3(this.goal.eye.clone().sub(this.goal.to)), way = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
      a.theta += way * g; a.phi += (b.phi - a.phi) * g; a.radius += (b.radius - a.radius) * g;
      this.look.target.lerp(this.goal.to, g); this.camera.position.setFromSpherical(a).add(this.look.target); if (this.camera.position.distanceTo(this.goal.eye) < 0.02) this.goal = null; }
    this.look.update(); this.blood(dt, m);
    this.renderer.render(this.scene, this.camera);
  }
  private blood(dt: number, m: Moment) {
    const pos = this.dots.geometry.getAttribute('position') as THREE.BufferAttribute, seen = this.dots.geometry.getAttribute('seen') as THREE.BufferAttribute, show = Math.max(smooth(0.25, 0.7, this.shownOpen), ...this.shapes.filter((s) => s.part in ROOMS).map((s) => s.gone.value)), beat = (this.bpm / 60) * this.speed * dt, p = V(0, 0, 0);
    this.flow.forEach((f, i) => {
      const w = WAYS[f.w], next = f.u < w.inlet ? w.inlet : f.u < w.outlet ? w.outlet : 2;
      // Blood waits at a shut valve. It can never go back.
      const pace = f.u < w.inlet ? (m.inlet ? 0.3 + 0.8 * m.atria : 0.12) : f.u < w.outlet ? (m.outlet ? 1.5 * m.ventricles : m.inlet ? 0.34 : 0.05) : 0.3 + 0.9 * m.ventricles;
      const to = f.u + pace * f.pace * beat, shut = next === w.inlet ? !m.inlet : next === w.outlet ? !m.outlet : false;
      f.u = shut ? Math.max(f.u, Math.min(to, next - 0.012 - 0.05 * (f.pace - 0.8))) : to; if (f.u >= 1) f.u -= 1;
      w.curve.getPoint(f.u, p); const room = Math.min(Math.abs(f.u - w.inlet), Math.abs(f.u - w.outlet)); p.addScaledVector(f.off, 0.35 + 0.65 * smooth(0, 0.14, room)); bend(p, m, p);
      pos.setXYZ(i, p.x, p.y, p.z); // What is in front of the cut belongs to the half that was taken away, so it is only a hint.
      seen.setX(i, show * smooth(0, 0.05, f.u) * (1 - smooth(0.9, 1, f.u)) * (1 - 0.8 * smooth(0.12, 0.4, p.dot(FACE) - this.cut.constant)));
    });
    pos.needsUpdate = seen.needsUpdate = true; (this.dots.material as THREE.ShaderMaterial).uniforms.uSize.value = this.canvas.height * 0.095;
  }
}

/** For checks: each point of the blood's way, how far it is in front of the cut, and what lies between it and the learner. */
export function probe(h: Heart3D) {
  const meshes = (h as any).shapes as Shape[];
  return WAYS.map((w, n) => w.points.map((p, i) => {
    const eye = SEE.clone().multiplyScalar(8), hits = (d: THREE.Vector3) => new THREE.Raycaster(p.clone(), d).intersectObjects(meshes.map((s) => s.mesh), false), toEye = hits(eye.clone().sub(p).normalize()).filter((x) => x.point.dot(FACE) < h.cut.constant).map((x) => meshes.find((s) => s.mesh === x.object)!.part);
    const flesh = meshes.filter((s) => new THREE.Raycaster(p.clone(), V(0.31, 0.77, 0.55).normalize()).intersectObject(s.mesh, false).length % 2).map((s) => s.part);
    return `${n}.${i} front ${(p.dot(FACE) - h.cut.constant).toFixed(2)} covered by [${toEye}] in flesh of [${flesh}]`;
  })).flat();
}
