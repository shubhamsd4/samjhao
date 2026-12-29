/** The moving muscles of https://github.com/robin38n/human-muscle-rig (release v1.2.0, male, CC BY 4.0). --source is the unpacked human-muscle-rig-male-1.2.0.zip.
 * It is one skin over one skeleton. Which muscle a point belongs to is only said by where it looks in one small colour picture, so the skin is taken apart by that. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** The muscles a school lesson names, by the groups of the file. What is in none of them is still drawn. */
const PARTS: Record<string, string[]> = {
  chest: ['chest'], shoulders: ['shoulders'], biceps: ['biceps'], triceps: ['triceps'], forearms: ['forearm_flexors', 'forearm_extensors'], abs: ['abs'], obliques: ['obliques'],
  trapezius: ['traps'], lats: ['lats'], glutes: ['glutes'], quads: ['quads'], hamstrings: ['hamstrings'], calves: ['calves'],
};
/** The movements to keep, and how many pictures a second they need. */
const MOVES: Record<string, number> = { squat: 15, push_up: 15, chin_up: 15, crunch: 15, jumping_jack: 30 };
const COLOURS: Record<string, string> = { muscle: '#b5483c', bones: '#ece2c8', tendons: '#e6ddd0', skin: '#cfa58c' };

export default async () => {
  const meta = await (await fetch('/given/human-muscle-rig.json')).json(), file = await new GLTFLoader().loadAsync('/given/human-muscle-rig.glb'), scene = file.scene, { cells, rows } = meta.palette;
  const part = new Map<string, string>(); for (const [id, groups] of Object.entries(PARTS)) for (const g of meta.groups) if (groups.includes(g.id)) for (const s of g.structures ?? g.members) if (!part.has(s)) part.set(s, id);
  // A cell belongs to a muscle, or to a patch of one that closes the gap over a deeper muscle.
  const owner = new Map<number, { name: string; part: string; kind: string }>(), own = (cell: number, id: string) => { const s = meta.structures.find((s: any) => s.id === id), kind = s.layer === 'muscles' ? 'muscle' : s.layer === 'bones' ? 'bones' : s.layer === 'connective' ? 'tendons' : 'skin'; owner.set(cell, { name: s.base ?? id, part: kind === 'muscle' ? (part.get(id) ?? 'others') : kind, kind }); };
  for (const s of meta.structures) own(s.cell, s.id); for (const p of meta.patches) own(p.cell, p.covering);

  const old: THREE.SkinnedMesh[] = []; scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) old.push(o as THREE.SkinnedMesh); });
  const made = new Map<string, { kind: string; at: Map<string, number>; from: [THREE.BufferGeometry, number, number][]; index: number[] }>();
  old.forEach((m, k) => {
    const g = m.geometry, uv = g.attributes.uv, index = g.index!;
    for (let i = 0; i < index.count; i += 3) {
      const v = [0, 1, 2].map((n) => index.getX(i + n)), cell = Math.floor(uv.getX(v[0]) * cells), o = owner.get(cell); if (!o) throw new Error(`Nothing in the file has colour ${cell}.`);
      let x = made.get(o.part); if (!x) made.set(o.part, (x = { kind: o.kind, at: new Map(), from: [], index: [] }));
      for (const n of v) { const key = `${k} ${n}`; if (!x.at.has(key)) { x.at.set(key, x.from.length); x.from.push([g, n, tint(o.name)]); } x.index.push(x.at.get(key)!); }
    }
  });
  const place = old[0].parent!, skeleton = old[0].skeleton, bind = old[0].bindMatrix.clone();
  for (const [id, x] of made) {
    const n = x.from.length, g = new THREE.BufferGeometry(), position = new Float32Array(n * 3), normal = new THREE.BufferAttribute(new Int8Array(n * 3), 3, true), color = new THREE.BufferAttribute(new Uint8Array(n * 3), 3, true), joint = new Uint8Array(n * 4), weight = new Uint8Array(n * 4);
    x.from.forEach(([a, v, t], i) => {
      const { position: p, normal: q, uv, skinIndex, skinWeight } = a.attributes; position.set([p.getX(v), p.getY(v), p.getZ(v)], i * 3); normal.setXYZ(i, q.getX(v), q.getY(v), q.getZ(v));
      // The picture is darker towards its top: that is the shadow in the folds between muscles.
      const shade = meta.palette.shadeMin + (1 - meta.palette.shadeMin) * Math.min(1, Math.max(0, (uv.getY(v) * rows - 0.5) / (rows - 1))), c = Math.pow(shade * t, 2.2); color.setXYZ(i, c, c, c);
      const w = [0, 1, 2, 3].map((k) => Math.round(skinWeight.getComponent(v, k) * 255)); w[w.indexOf(Math.max(...w))] += 255 - w.reduce((a, b) => a + b); weight.set(w, i * 4); joint.set([0, 1, 2, 3].map((k) => (w[k] ? skinIndex.getComponent(v, k) : 0)), i * 4);
    });
    g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', normal); g.setAttribute('color', color); g.setAttribute('skinIndex', new THREE.BufferAttribute(joint, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true)); g.setIndex(n < 65536 ? new THREE.Uint16BufferAttribute(x.index, 1) : new THREE.Uint32BufferAttribute(x.index, 1));
    const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ name: x.kind, color: COLOURS[x.kind], vertexColors: true, roughness: x.kind === 'muscle' ? 0.55 : 0.75, metalness: 0 })); m.name = `muscle_${id}`; place.add(m); m.bind(skeleton, bind);
  }
  old.forEach((m) => m.removeFromParent());

  // The bar for the pull-up. It is only there in that movement: in all others it has no size.
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.2, 20).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ name: 'steel', color: '#8b929a', metalness: 0.7, roughness: 0.35 })); bar.name = 'pull_up_bar'; bar.position.set(0, 1, 0); bar.scale.setScalar(0); scene.add(bar);
  const animations = Object.entries(MOVES).map(([name, fps]) => {
    const c = file.animations.find((c) => c.name === name)!, n = Math.round(c.duration * fps), times = Array.from({ length: n + 1 }, (_, i) => (i / n) * c.duration), tracks: THREE.KeyframeTrack[] = [];
    for (const t of c.tracks) {
      const size = t.getValueSize(), at = (t as any).createInterpolant(), values: number[] = []; for (const s of times) values.push(...Array.from(at.evaluate(s) as Float32Array).slice(0, size));
      const [bone, what] = t.name.split('.'), rest = (scene.getObjectByName(bone) as any)[what].toArray() as number[], still = values.every((x, i) => Math.abs(x - values[i % size]) < 1e-4);
      // What keeps its place, and is where it always is, needs no track.
      if (still && rest.slice(0, size).every((x, i) => Math.abs(x - values[i]) < 1e-4)) continue;
      tracks.push(new (t.constructor as any)(t.name, still ? [0, c.duration] : times, still ? [...values.slice(0, size), ...values.slice(0, size)] : values));
    }
    if (name === 'chin_up') tracks.push(new THREE.VectorKeyframeTrack('pull_up_bar.scale', [0, c.duration], [1, 1, 1, 1, 1, 1]), new THREE.VectorKeyframeTrack('pull_up_bar.position', [0, c.duration], [0, 2.3, 0, 0, 2.3, 0]));
    return new THREE.AnimationClip(name, c.duration, tracks);
  });
  return { scene, animations };
};
/** Neighbours in one group get slightly different shades, so that each muscle can be told apart. */
function tint(name: string) { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 0.88 + ((h % 1000) / 1000) * 0.12; }
