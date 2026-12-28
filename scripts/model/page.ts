/** The browser's half of model.ts: three.js reads every format there, pictures on the model included. */
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { BODIES, rest, settle, type Move } from '../../shared/play/bodies.ts';
import { APART, OPEN, TURNS, ZOOM, type Body } from '../../shared/play/card.ts';
import { viewer, type Viewer } from '../../src/play/viewer.ts';
import { MeshoptEncoder } from 'meshoptimizer/encoder';
import { order, pack, round } from './pack.ts';

const send = async (name: string, body: BodyInit) => { const r = await fetch(`/save/${encodeURIComponent(name)}`, { method: 'POST', body }); if (!r.ok) throw new Error(`Could not save ${name}.`); };
const triangles = (g: THREE.BufferGeometry) => Math.round((g.index?.count ?? g.attributes.position.count) / 3);
const meshes = (o: THREE.Object3D) => { const all: THREE.Mesh[] = []; o.traverse((x) => { if ((x as THREE.Mesh).isMesh) all.push(x as THREE.Mesh); }); return all; };

async function open(url: string): Promise<{ scene: THREE.Object3D; animations: THREE.AnimationClip[] }> {
  const kind = url.split('.').at(-1)!.toLowerCase();
  if (kind === 'stl') { const g = await new STLLoader().loadAsync(url); return { scene: new THREE.Group().add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c9b89a', roughness: 0.7 }))), animations: [] }; }
  if (kind === 'obj') {
    const l = new OBJLoader(), lib = (await (await fetch(url)).text()).match(/^mtllib\s+(.+?)\s*$/m)?.[1];
    if (lib) try { const m = await new MTLLoader().setPath(url.slice(0, url.lastIndexOf('/') + 1)).loadAsync(lib); m.preload(); l.setMaterials(m); } catch { console.warn(`The colours are missing: ${lib} could not be read.`); }
    return { scene: await l.loadAsync(url), animations: [] };
  }
  // A model that is made by code: a small module in scripts/model/from builds it.
  if (kind === 'ts') return (await import(/* @vite-ignore */ url)).default();
  if (kind === 'fbx') { const scene = await new FBXLoader().loadAsync(url); return { scene, animations: scene.animations }; }
  const l = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(new DRACOLoader().setDecoderPath('/node_modules/three/examples/jsm/libs/draco/gltf/')), f = await l.loadAsync(url);
  return { scene: f.scene, animations: f.animations };
}

/** The material as the viewer draws it best. */
function standard(m: THREE.Material): THREE.Material {
  const x = m as THREE.MeshPhongMaterial; if (!(x.isMeshPhongMaterial || (m as any).isMeshLambertMaterial)) return m;
  return new THREE.MeshStandardMaterial({ name: m.name, color: x.color, map: x.map, normalMap: x.normalMap, emissive: x.emissive, opacity: x.opacity, transparent: x.transparent, alphaTest: x.alphaTest, vertexColors: x.vertexColors, side: x.side, roughness: 0.65, metalness: 0 });
}

async function make(url: string, id: string, o: { turn: number[]; triangles: number; texture: number }) {
  const f = await open(url), top = new THREE.Group(), turned = new THREE.Group(); await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
  turned.rotation.set(...(o.turn.map((d) => (d * Math.PI) / 180) as [number, number, number])); turned.name = 'turned'; top.name = id; top.add(turned.add(f.scene));
  const drop: THREE.Object3D[] = []; f.scene.traverse((x) => { if ((x as THREE.Light).isLight || (x as THREE.Camera).isCamera || (x as THREE.Line).isLine || (x as THREE.Points).isPoints) drop.push(x); }); drop.forEach((x) => x.removeFromParent());
  const all = meshes(f.scene), before = all.reduce((n, m) => n + triangles(m.geometry), 0), share = Math.min(1, o.triangles / before), done = new Map<string, THREE.BufferGeometry>(), taken = new Set<string>();
  if (!all.length) throw new Error('There is no shape in this file.');
  // The card finds parts by name, so every shape needs one that is only its own.
  for (const m of all) { const own = (m.name || m.parent?.name || 'piece').trim() || 'piece'; let n = own, i = 1; while (taken.has(n)) n = `${own}_${++i}`; taken.add(n); m.name = n; }
  for (const m of all) {
    m.material = Array.isArray(m.material) ? m.material.map(standard) : standard(m.material);
    const mats = [m.material].flat() as THREE.MeshStandardMaterial[], pictures = mats.some((x) => Object.values(x).some((v) => v instanceof THREE.Texture));
    // A photograph without see-through places is far smaller as a JPEG.
    for (const x of mats) if (!x.transparent && !x.alphaTest) for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.userData.mimeType = 'image/jpeg';
    const key = `${m.geometry.uuid} ${pictures}`; if (done.has(key)) { m.geometry = done.get(key)!; continue; }
    let g = m.geometry.clone(); g.deleteAttribute('tangent'); for (const n of ['uv1', 'uv2', 'uv3']) g.deleteAttribute(n); if (!pictures) g.deleteAttribute('uv');
    // A skin over a skeleton can be shrunk too: every point that stays keeps its own bones.
    const still = !Object.keys(g.morphAttributes).length && !g.groups.length && !(g.attributes.position as any).isInterleavedBufferAttribute;
    if (still) {
      if (!g.index) g = mergeVertices(g, 1e-5);
      if (share < 1 && triangles(g) > 200) {
        const p = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < p.length / 3; i++) { p[i * 3] = g.attributes.position.getX(i); p[i * 3 + 1] = g.attributes.position.getY(i); p[i * 3 + 2] = g.attributes.position.getZ(i); }
        const want = Math.max(300, Math.floor(triangles(g) * share) * 3); let [idx] = MeshoptSimplifier.simplify(new Uint32Array(g.index!.array), p, 3, want, 0.02);
        // Hard edges and loose crumbs hold it back: a second try may smooth over them.
        if (idx.length > want * 1.3 && idx.length > 9000) [idx] = MeshoptSimplifier.simplify(new Uint32Array(g.index!.array), p, 3, want, 0.01, ['Permissive', 'Prune']);
        const used = new Map<number, number>(), out = new Uint32Array(idx.length);
        idx.forEach((v: number, i: number) => { if (!used.has(v)) used.set(v, used.size); out[i] = used.get(v)!; });
        const small = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) { const b = new THREE.BufferAttribute(new (a.array.constructor as any)(used.size * a.itemSize), a.itemSize, a.normalized); for (const [from, to] of used) for (let c = 0; c < a.itemSize; c++) b.setComponent(to, c, (a as THREE.BufferAttribute).getComponent(from, c)); small.setAttribute(n, b); }
        small.setIndex(new THREE.BufferAttribute(used.size < 65536 ? new Uint16Array(out) : out, 1)); g = small;
      }
      if (!g.attributes.normal) g.computeVertexNormals();
    }
    g = order(g); done.set(key, g); m.geometry = g;
  }
  const after = all.reduce((n, m) => n + triangles(m.geometry), 0); round(all, new Set(f.animations.flatMap((c) => c.tracks.map((t) => THREE.PropertyBinding.parseTrackName(t.name).nodeName))));
  const glb = await pack((await new GLTFExporter().parseAsync(top, { binary: true, animations: f.animations, maxTextureSize: o.texture })) as ArrayBuffer);
  await send(`${id}.glb`, glb as BodyInit); return { before, after, bytes: glb.byteLength };
}

/** A card for a file that has none yet: every shape is a part. */
async function bare(url: string): Promise<Body> {
  const f = await open(url), names = meshes(f.scene).map((m) => m.name || m.parent?.name || '').filter((n, i, a) => n && a.indexOf(n) === i);
  return { id: 'new', words: [], stems: [], inside: [], name: '', ask: '', file: url, credit: '', source: '', licence: '', parts: names.map((n, i) => ({ id: `p${i}`, name: n, en: n, nodes: [n] })), names: {} as Body['names'], knobs: [OPEN, APART, ...TURNS, ZOOM], facts: '', tries: [] };
}
interface Shot { title: string; part: string; at: Record<string, number>; hide: string[] }
const W = 420, H = 330, COLUMNS = 4;
/** Lets the picture come to rest and takes it. */
function shoot(v: Viewer, s: Shot, seconds = 4) { v.set(s.at); v.hidden = new Set(s.hide); v.show(s.part, true, s.at); for (let t = 0; t < seconds; t += 0.1) v.frame(0.1); v.frame(0); const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d')!.drawImage(v.renderer.domElement, 0, 0, W, H); return c; }
async function sheets(name: string, shots: { title: string; note?: string; c: HTMLCanvasElement; dot?: { x: number; y: number } | null }[]) {
  const files: string[] = [];
  for (let at = 0; at < shots.length; at += 12) {
    const page = shots.slice(at, at + 12), c = document.createElement('canvas'); c.width = Math.min(COLUMNS, page.length) * W; c.height = Math.ceil(page.length / COLUMNS) * (H + 44); const g = c.getContext('2d')!; g.fillStyle = '#f3dc98'; g.fillRect(0, 0, c.width, c.height);
    page.forEach((s, i) => {
      const x = (i % COLUMNS) * W, y = Math.floor(i / COLUMNS) * (H + 44); g.drawImage(s.c, x, y + 44); g.fillStyle = '#17132e'; g.font = '600 17px sans-serif'; g.fillText(s.title.slice(0, 44), x + 12, y + 22);
      if (s.note) { g.fillStyle = '#b3261e'; g.font = '14px sans-serif'; g.fillText(s.note, x + 12, y + 40); }
      if (s.dot) { g.strokeStyle = '#17132e'; g.lineWidth = 2; g.beginPath(); g.arc(x + s.dot.x, y + 44 + s.dot.y, 6, 0, 7); g.stroke(); }
    });
    const file = `${name}-${files.length + 1}.png`; await send(file, await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/png'))); files.push(file);
  }
  return files;
}
const go = (part: string, set: Record<string, number> = {}, hide: string[] = []): Move => ({ part, set: Object.entries(set).map(([id, to]) => ({ id, to })), hide, back: ['all'] });

async function see(what: string, name: string) {
  const b = Object.hasOwn(BODIES, what) ? BODIES[what] : await bare(what), canvas = document.createElement('canvas'); canvas.style.cssText = `width:${W}px;height:${H}px;display:block`; document.body.append(canvas);
  const v = viewer(canvas, b); await v.load(); v.size(W, H);
  const has = (id: string) => b.knobs.some((k) => k.id === id), plain = { part: '', at: rest(b), hide: [] }, shots: Parameters<typeof sheets>[1] = [], unseen: string[] = [];
  const add = (title: string, m: Move) => { const s = settle(b, [m], plain)[0]; shots.push({ title, c: shoot(v, { title, ...s }) }); };
  add('front', go('', { turn: 0, tilt: 0 })); add('its left side (turn 90)', go('', { turn: 90, tilt: 0 })); add('back (turn 180)', go('', { turn: 180, tilt: 0 })); add('from above (tilt 80)', go('', { turn: 0, tilt: 80 }));
  if (has('open')) add('open 100', go('', { open: 100 })); if (has('apart')) add('apart 100', go('', { apart: 100 })); if (has('moment')) for (const m of [0, 25, 50, 75]) add(`moment ${m}`, go('', { moment: m }));
  if (has('move')) b.clips?.forEach((c, i) => [0, 50].forEach((moment) => add(`move ${i + 1} (${c.id}), moment ${moment}`, go('', { move: i + 1, moment }))));
  b.kinds?.forEach((k, i) => { add(`kind ${i + 1} (${k.id})`, go('', { kind: i + 1 })); if (has('open')) add(`kind ${i + 1}, open 100`, go('', { kind: i + 1, open: 100 })); if (has('moment') && !b.knobs.find((k) => k.id === 'moment')!.free) add(`kind ${i + 1}, moment 100`, go('', { kind: i + 1, moment: 100 })); });
  for (const p of b.parts) {
    const at = settle(b, [go(p.id)], plain)[0], s = { ...at, at: { moment: 0, ...at.at, ...(has('beat') ? { beat: 0 } : {}) } }, title = `${p.id}: ${p.en}`, lit = shoot(v, { title, ...s }), dot = v.spot(p.id);
    // The same view without the light. What differs is what the learner sees of this part.
    const aside = [...s.hide, ...(b.clears?.[p.id] ?? [])]; v.hidden = new Set(aside); v.show('', false); for (let i = 0; i < 25; i++) v.frame(0.1); const off = document.createElement('canvas'); off.width = W; off.height = H; off.getContext('2d')!.drawImage(v.renderer.domElement, 0, 0, W, H);
    v.hidden = new Set([...aside, p.id]); for (let i = 0; i < 25; i++) v.frame(0); v.frame(1.5); const gone = document.createElement('canvas'); gone.width = W; gone.height = H; gone.getContext('2d')!.drawImage(v.renderer.domElement, 0, 0, W, H);
    const A = off.getContext('2d')!.getImageData(0, 0, W, H).data, B = gone.getContext('2d')!.getImageData(0, 0, W, H).data; let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) > 40) n++;
    const part = (n / (W * H)) * 100, bad = part < 0.15; if (bad) unseen.push(p.id); shots.push({ title, c: lit, dot, note: bad ? 'CANNOT BE SEEN when lit' : undefined });
  }
  return { files: await sheets(name, shots), unseen, parts: b.parts.length };
}

/** What only shows after loading: sizes and triangles, for every format. */
async function look(url: string) {
  const f = await open(url), box = new THREE.Box3().setFromObject(f.scene, true), s = box.getSize(new THREE.Vector3());
  return { size: s.toArray(), animations: f.animations.map((a) => ({ name: a.name, seconds: a.duration, moves: a.tracks.length })), shapes: meshes(f.scene).map((m) => { const b = new THREE.Box3().setFromObject(m, true), way: string[] = []; for (let o = m.parent; o && o !== f.scene; o = o.parent) if (o.name) way.unshift(o.name); return { name: m.name, inside: way.join(' > '), triangles: triangles(m.geometry), material: ([m.material].flat() as THREE.Material[]).map((x) => x.name).join(', '), middle: b.getCenter(new THREE.Vector3()).toArray(), size: b.getSize(new THREE.Vector3()).toArray() }; }) };
}
Object.assign(window, { tool: { look, make, see } });
