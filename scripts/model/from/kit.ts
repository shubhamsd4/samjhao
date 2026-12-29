/** Tools that several of our own models share: plates with round edges, one picture for all signs, and movement with a beginning and an end. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V } from './shapes.ts';

export const TAU = Math.PI * 2, RAD = Math.PI / 180;
/** 0 before a, 1 after b, and a soft way between. */
export const soft = (t: number, a = 0, b = 1) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Up at a..b, down again at c..d. */
export const there = (t: number, a: number, b: number, c: number, d: number) => soft(t, a, b) * (1 - soft(t, c, d));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Nearly nothing, but never exactly: a size of 0 has no direction. */
export const size = (o: THREE.Object3D, s: number) => { o.scale.setScalar(Math.max(0.0001, s)); };

/** A rectangle with round corners, round its middle. */
export function round(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false); return s;
}
/** A flat shape made solid, with a round edge. Its front is at z = 0 and its back at -deep. */
export function plate(s: THREE.Shape | THREE.Shape[], deep: number, edge = 0.03, curve = 24, steps = 3) { const g = new THREE.ExtrudeGeometry(s, { depth: deep - 2 * edge, bevelEnabled: edge > 0, bevelSize: edge, bevelThickness: edge, bevelOffset: -edge, bevelSegments: steps, curveSegments: curve }); g.translate(0, 0, -deep + edge); return g; }
export const place = (g: THREE.BufferGeometry, at: THREE.Vector3, turn = new THREE.Euler(), scale = V(1, 1, 1)) => g.clone().applyMatrix4(new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(turn), scale));
/** Many shapes of one colour as one. */
export const one = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => { const x = g.index ? g.toNonIndexed() : g.clone(); for (const n of Object.keys(x.attributes)) if (!['position', 'normal'].includes(n)) x.deleteAttribute(n); return x; }))!;
/** A stick's shape from one point to another. */
export const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number, n = 12) => new THREE.CylinderGeometry(r, r, a.distanceTo(b), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);

/** Keeps this much room round the middle, for what flies about in a movement. It cannot be seen. */
export function room(name: string, r: number, at = V()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([V(-r), V(r), V(-r), V(0, -r), V(0, r), V(0, -r)].flatMap((p) => p.add(at).toArray()), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 0, 1]).flat(), 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ transparent: true, opacity: 0 })); m.name = name; return m; }

/** All signs of a model on one picture: digits, symbols and units that every language writes alike. "1/2" is written as a fraction. */
export function signs(texts: string[], colors: Record<string, string> = { dark: '#1f2a44' }, cell = 128, font = 'Inter, Arial, sans-serif') {
  const all = [...new Set(texts)], names = Object.keys(colors), n = all.length * names.length, wide = cell * 2, cols = Math.max(1, Math.min(8, Math.ceil(Math.sqrt(n / 2)))), rows = Math.ceil(n / cols), c = document.createElement('canvas'); c.width = cols * wide; c.height = rows * cell; const g = c.getContext('2d')!; g.textAlign = 'center'; g.textBaseline = 'middle';
  const spot = new Map<string, [number, number]>(); let i = 0;
  for (const k of names) for (const t of all) {
    const x = (i % cols) * wide + wide / 2, y = Math.floor(i / cols) * cell + cell / 2; spot.set(`${k} ${t}`, [i % cols, Math.floor(i / cols)]); i++; g.fillStyle = colors[k];
    const f = t.match(/^(\d+)\/(\d+)$/); if (f) { g.font = `800 ${cell * 0.47}px ${font}`; g.fillText(f[1], x, y - cell * 0.235); g.fillText(f[2], x, y + cell * 0.275); g.beginPath(); g.roundRect(x - cell * 0.22, y - cell * 0.028, cell * 0.44, cell * 0.056, 3); g.fill(); }
    else { let s = cell * 0.78; do { g.font = `800 ${s}px ${font}`; s -= 2; } while (g.measureText(t).width > wide * 0.94); g.fillText(t, x, y + cell * 0.04); }
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ name: 'signs', map, transparent: true, depthWrite: false, roughness: 0.7 });
  /** A sign as high as `high`, that looks along z. */
  return (name: string, text: string, high: number, at = V(), color = names[0]) => { const p = spot.get(`${color} ${text}`); if (!p) throw new Error(`No sign ${text}`); const w = text.length < 3 || text.includes('/') ? 0.5 : 1, q = new THREE.PlaneGeometry(high * 2 * w, high), uv = q.attributes.uv, e = 0.01; for (let k = 0; k < 4; k++) uv.setXY(k, (p[0] + 0.5 + (uv.getX(k) - 0.5) * w * (1 - 2 * e)) / cols, 1 - (p[1] + 1 - e - uv.getY(k) * (1 - 2 * e)) / rows); const o = new THREE.Mesh(q, m); o.name = name; o.position.copy(at); o.userData.sign = true; return o; };
}

/** Like `record`, but only at these moments, from 0 to 1, for things that are at rest when it is called: a thing that moves once and then waits needs few. Tracks of several films can go into one clip. */
export function film(seconds: number, times: number[], list: THREE.Object3D[], set: (t: number) => void): THREE.KeyframeTrack[] {
  const at = [...new Set([0, ...times, 1])].filter((t) => t >= 0 && t <= 1).sort((a, b) => a - b), all = list.map(() => ({ position: [] as number[], quaternion: [] as number[], scale: [] as number[] })), when = at.map((t) => t * seconds), was = list.map((o) => [o.position.toArray(), o.quaternion.toArray(), o.scale.toArray()] as number[][]);
  for (const t of at) { set(t); list.forEach((o, i) => { all[i].position.push(...o.position.toArray()); all[i].quaternion.push(...o.quaternion.toArray()); all[i].scale.push(...o.scale.toArray()); }); }
  // What stands still in this movement, but elsewhere than at rest, is kept too.
  const moves = (a: number[], b: number[]) => a.some((x, i) => Math.abs(x - b[i % b.length]) > 1e-5);
  return list.flatMap((o, i) => [moves(all[i].position, was[i][0]) && new THREE.VectorKeyframeTrack(`${o.name}.position`, when, all[i].position), moves(all[i].quaternion, was[i][1]) && new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, when, all[i].quaternion), moves(all[i].scale, was[i][2]) && new THREE.VectorKeyframeTrack(`${o.name}.scale`, when, all[i].scale)].filter((x) => !!x));
}
/** n moments from a to b. */
export const steps = (a: number, b: number, n = 8) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
