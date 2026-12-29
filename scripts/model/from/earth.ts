/** The Earth, tilted, with its layers true to size; only the crust is thicker than it is. A quarter comes off to show them. Pictures: Solar System Scope, from hyqzz/Solar-Wanderer, public/textures/medium. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { group, line, matt, mesh, picture, RAD, tint, turning } from './globe.ts';

/** Where the quarter is cut out, as SphereGeometry counts: 90 is towards the learner, 180 to the right. */
const FROM = 77 * RAD, TO = 173 * RAD, ROUND = Math.PI * 2;
/** India looks at the learner, left of the cut. In the picture it is at 0.72 of the width. */
const SHIFT = 62 / 360 - (180 + 80) / 360;
const lerp = THREE.MathUtils.lerp, color = (h: string) => new THREE.Color(h);
/** Soft clouds of light and dark, the same on every shape that meets at one place. */
const noise = (p: THREE.Vector3, k: number) => (Math.sin(p.x * k + 1.7 * Math.sin(p.y * k * 0.8)) + Math.sin(p.y * k * 1.3 + 1.9 * Math.sin(p.z * k)) + Math.sin(p.z * k * 0.9 + 2.1 * Math.sin(p.x * k * 1.1))) / 3;

/** The flat face of a layer at one side of the cut. */
function wall(inner: number, outer: number, phi: number): THREE.BufferGeometry {
  const rows = Math.max(3, Math.round((outer - inner) * 48)), n = 72, at: number[] = [], index: number[] = [], dir = new THREE.Vector3(-Math.cos(phi), 0, Math.sin(phi));
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= n; j++) { const r = lerp(inner, outer, i / rows), a = (j / n) * Math.PI; at.push(dir.x * Math.sin(a) * r, Math.cos(a) * r, dir.z * Math.sin(a) * r); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
const skin = (r: number, from: number, long: number) => { const g = new THREE.SphereGeometry(r, Math.round((long / ROUND) * 96), 60, from, long); g.deleteAttribute('uv'); return g; };
/** One layer: what stays, with its faces and its hollow inside, and the quarter that goes. `at` paints it by how deep a place is, from 0 inside to 1 outside. */
function layer(name: string, inner: number, outer: number, at: (deep: number, p: THREE.Vector3) => THREE.Color, m: THREE.MeshStandardMaterial, bare = false): THREE.Mesh[] {
  const dye = (g: THREE.BufferGeometry) => tint(g, (p) => { const c = at(THREE.MathUtils.clamp((p.length() - inner) / (outer - inner), 0, 1), p); return [c.r, c.g, c.b]; });
  const rest = mergeGeometries([wall(inner, outer, FROM), wall(inner, outer, TO), skin(inner, TO, ROUND - TO + FROM), ...(bare ? [] : [skin(outer, TO, ROUND - TO + FROM)])].map(dye))!, gone = mergeGeometries([skin(inner, FROM, TO - FROM), ...(bare ? [] : [skin(outer, FROM, TO - FROM)])].map(dye))!;
  return [mesh(`${name}_rest`, rest, m), mesh(`${name}_goes`, gone, m)];
}
export default async function () {
  const day = await picture('sw_earth_day.webp', 2048, 1024, { shift: SHIFT }), sky = await picture('sw_earth_clouds.webp', 1024, 512, { shift: SHIFT, edit: (d) => { for (let i = 0; i < d.length; i += 4) { d[i + 3] = Math.max(0, Math.min(255, (d[i] - 40) * 1.15)); d[i] = d[i + 1] = d[i + 2] = 255; } } });
  const land = matt({ map: day, roughness: 0.75, name: 'surface' }), air = matt({ map: sky, transparent: true, roughness: 1, name: 'clouds' }), dyed = (name: string, glow: string, much: number) => matt({ vertexColors: true, emissive: glow, emissiveIntensity: much, roughness: 0.8, name });
  const ball = (name: string, r: number, m: THREE.Material) => [mesh(`${name}_rest`, new THREE.SphereGeometry(r, 72, 60, TO, ROUND - TO + FROM), m), mesh(`${name}_goes`, new THREE.SphereGeometry(r, 26, 60, FROM, TO - FROM), m)];
  // The picture has to run on over the cut, so each piece takes its own share of it.
  const share = (list: THREE.Mesh[]) => { list.forEach((m, i) => { const uv = m.geometry.attributes.uv, [from, long] = i ? [FROM, TO - FROM] : [TO, ROUND - TO + FROM]; for (let n = 0; n < uv.count; n++) uv.setX(n, (from + uv.getX(n) * long) / ROUND); if (!i) wrap(m.geometry); }); return list; };
  const deep = (list: [number, string][]) => (d: number, p: THREE.Vector3, k: number, much: number) => { let i = 1; while (i < list.length - 1 && list[i][0] < d) i++; const [a, x] = list[i - 1], [b, y] = list[i], c = color(x).lerp(color(y), THREE.MathUtils.clamp((d - a) / (b - a), 0, 1)); return c.multiplyScalar(1 + noise(p, k) * much); };
  const rock = deep([[0, '#5b3a22'], [1, '#8a6238']]), mantle = deep([[0, '#c2402a'], [0.55, '#9d2c22'], [0.86, '#7a2220'], [0.88, '#5f1c1f'], [1, '#54191d']]), outer = deep([[0, '#ffc21f'], [1, '#e8930c']]), inner = deep([[0, '#fffbe0'], [1, '#fff0a8']]);
  const all = [
    group('crust', ...share(ball('land', 1, land)), ...layer('rock', 0.965, 0.9985, (d, p) => rock(d, p, 30, 0.2), dyed('rock', '#000000', 0), true)),
    group('mantle', ...layer('mantle', 0.546, 0.9645, (d, p) => mantle(d, p, 13, 0.16), dyed('mantle', '#5a0f08', 0.5))),
    group('outercore', ...layer('outercore', 0.1915, 0.5455, (d, p) => outer(d, p, 17, 0.16), dyed('outercore', '#a04a00', 0.6))),
    group('innercore', mesh('innercore_ball', tint((() => { const g = new THREE.SphereGeometry(0.191, 48, 32); g.deleteAttribute('uv'); return g; })(), (p) => { const c = inner(1, p, 26, 0.06); return [c.r, c.g, c.b]; }), dyed('innercore', '#8a7440', 0.6))),
    group('air', ...share(ball('clouds', 1.014, air))),
  ];
  const mark = (name: string, lat: number, hex: string, thick: number) => { const m = matt({ color: hex, emissive: hex, emissiveIntensity: 0.12, name }), r = 1.02 * Math.cos(lat * RAD), y = 1.02 * Math.sin(lat * RAD); return group(name, line(`${name}_rest`, r, thick, m, { y, from: TO, to: ROUND + FROM, steps: 120 }), line(`${name}_goes`, r, thick, m, { y, from: FROM, to: TO, steps: 44 })); };
  const steel = matt({ color: '#2b2f55', roughness: 0.45, name: 'axis' }), pole = (name: string, up: number) => { const m = mesh(name, new THREE.CylinderGeometry(0.014, 0.014, 0.3, 16), steel); m.position.y = up * 1.14; return m; };
  const axis = group('axis', pole('axis_north', 1), pole('axis_south', -1)), spin = group('spin', ...all, axis, mark('equator', 0, '#ffb400', 0.009), mark('cancer', 23.44, '#e8301c', 0.0075), mark('capricorn', -23.44, '#e8301c', 0.0075)), tilted = group('tilted', spin);
  tilted.rotation.z = -23.44 * RAD; return { scene: group('earth-model', tilted), animations: [turning(spin, 16)] };
}
/** Where the picture's right edge meets its left one: values over 1 come back from the start. The seam lies between two rows of points, so nothing has to be cut. */
function wrap(g: THREE.BufferGeometry) {
  const uv = g.attributes.uv, index = Array.from(g.index!.array), more: number[] = [], n = uv.count, at = g.attributes.position, no = g.attributes.normal, P = Array.from(at.array), N = Array.from(no.array), U = Array.from(uv.array), copy = new Map<number, number>();
  for (let i = 0; i < index.length; i += 3) { const t = [index[i], index[i + 1], index[i + 2]], low = t.some((v) => U[v * 2] < 1 - 1e-6), over = t.every((v) => U[v * 2] >= 1 - 1e-6); if (low && !over) continue; for (let c = 0; c < 3; c++) { const v = t[c]; if (!copy.has(v)) { copy.set(v, n + more.length); more.push(v); P.push(at.getX(v), at.getY(v), at.getZ(v)); N.push(no.getX(v), no.getY(v), no.getZ(v)); U.push(Math.max(0, uv.getX(v) - 1), uv.getY(v)); } index[i + c] = copy.get(v)!; } }
  for (let v = 0; v < n; v++) U[v * 2] = Math.min(1, U[v * 2]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(index);
}
