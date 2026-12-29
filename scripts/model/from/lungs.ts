/** The lungs close up: whole and see-through with the tubes in them, one air sac much enlarged, and the lungs of a smoker.
 * Lungs, windpipe and large tubes are the female body of Human-Atlas, the diaphragm is the male one; see human-atlas.ts. The fine tubes, the air sac and all that moves are ours. */
import * as THREE from 'three';
import { atlas, clay, halve, part, split } from './human-atlas.ts';
import { join, record } from './record.ts';
import { ball, dice, group, hold, mesh, paint, V } from './shapes.ts';
import { ease, hose, melt, mix, orb, pipe, solid, both } from './soft.ts';

type P = THREE.Vector3;
const glass = (color: string, opacity: number, roughness = 0.35) => Object.assign(clay(color, roughness), { transparent: true, opacity, depthWrite: false });
const middle = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!.getCenter(V()); };
const points = (g: THREE.BufferGeometry) => { const a = g.attributes.position; return Array.from({ length: a.count }, (_, i) => V().fromBufferAttribute(a, i)); };

/** The outside of several shapes that touch, as one smooth skin: `inside` says how deep a point is in it, from 0 to 1. */
function lobe(g: THREE.BufferGeometry, step = 0.003) {
  const P = points(g), I = g.index!.array, b = new THREE.Box3().setFromPoints(P).expandByScalar(step * 5), n = b.getSize(V()).divideScalar(step).ceil(), [X, Y, Z] = n.toArray(), at = (i: number, j: number, k: number) => i + X * (j + Y * k); let v = new Float32Array(X * Y * Z);
  // Along lines in all three directions: every wall that is crossed. A shape with a small hole is misjudged from one side, so two of the three have to agree.
  const N = [X, Y, Z], jump = [1, X, X * Y], lo3 = b.min.toArray(), T = P.map((p) => p.toArray());
  for (let c = 0; c < 3; c++) {
    const e = (c + 1) % 3, f = (c + 2) % 3, hits = new Map<number, number[]>();
    for (let t = 0; t < I.length; t += 3) { const p = T[I[t]], q = T[I[t + 1]], r = T[I[t + 2]], lo = (k: number) => Math.max(0, Math.ceil((Math.min(p[k], q[k], r[k]) - lo3[k]) / step)), hi = (k: number) => Math.floor((Math.max(p[k], q[k], r[k]) - lo3[k]) / step), d = (q[e] - p[e]) * (r[f] - p[f]) - (r[e] - p[e]) * (q[f] - p[f]); if (Math.abs(d) < 1e-14) continue;
      for (let k = lo(f); k <= hi(f); k++) for (let j = lo(e); j <= hi(e); j++) { const y = lo3[e] + j * step + 1e-7 - p[e], z = lo3[f] + k * step + 1e-7 - p[f], u = (y * (r[f] - p[f]) - (r[e] - p[e]) * z) / d, w = ((q[e] - p[e]) * z - y * (q[f] - p[f])) / d; if (u < 0 || w < 0 || u + w > 1) continue; const key = j * jump[e] + k * jump[f]; if (!hits.has(key)) hits.set(key, []); hits.get(key)!.push(p[c] + u * (q[c] - p[c]) + w * (r[c] - p[c])); } }
    for (const [key, xs] of hits) for (let i = 0; i < N[c]; i++) { const x = lo3[c] + i * step; let n = 0; for (const h of xs) if (h < x) n++; if (n % 2) v[key + i * jump[c]]++; }
  }
  v = v.map((x) => (x >= 2 ? 1 : 0));
  for (let turn = 0; turn < 3; turn++) for (const d of [1, X, X * Y]) { const w = v.slice(); for (let i = d; i < v.length - d; i++) w[i] = v[i] * 0.4 + (v[i - d] + v[i + d]) * 0.3; v = w; }
  const inside = (x: number, y: number, z: number) => { const a = (x - b.min.x) / step, c = (y - b.min.y) / step, d = (z - b.min.z) / step, i = Math.floor(a), j = Math.floor(c), k = Math.floor(d); if (i < 0 || j < 0 || k < 0 || i > X - 2 || j > Y - 2 || k > Z - 2) return 0; const f = a - i, g = c - j, h = d - k, l = (p: number, q: number, t: number) => p + (q - p) * t; return l(l(l(v[at(i, j, k)], v[at(i + 1, j, k)], f), l(v[at(i, j + 1, k)], v[at(i + 1, j + 1, k)], f), g), l(l(v[at(i, j, k + 1)], v[at(i + 1, j, k + 1)], f), l(v[at(i, j + 1, k + 1)], v[at(i + 1, j + 1, k + 1)], f), g), h); };
  return { box: b, inside, skin: solid((x, y, z) => (0.5 - inside(x, y, z)) * step * 4, b.min.toArray(), b.max.toArray(), step * 1.35) };
}

interface Twig { at: P; from: number; kids: number; r: number }
/** Fine tubes that grow from the ends of the large ones to every place in the lung. */
function grow(roots: P[], places: P[], step = 0.0045) {
  const tree: Twig[] = roots.map((at) => ({ at, from: -1, kids: 0, r: 0 })); let left = places.map((p) => ({ p, far: 9, near: 0 })), seen = 0;
  for (let turn = 0; turn < 90 && left.length; turn++) {
    for (; seen < tree.length; seen++) for (const l of left) { const d = l.p.distanceTo(tree[seen].at); if (d < l.far) { l.far = d; l.near = seen; } } left = left.filter((l) => l.far > step * 1.3);
    const pull = new Map<number, P>(); for (const l of left) { const v = l.p.clone().sub(tree[l.near].at).normalize(); pull.set(l.near, (pull.get(l.near) ?? V()).add(v)); }
    for (const [i, v] of pull) { if (tree[i].kids > 3) continue; const at = tree[i].at.clone().addScaledVector(v.normalize(), step); if (tree.some((t) => t.from === i && t.at.distanceTo(at) < step * 0.3)) continue; tree[i].kids++; tree.push({ at, from: i, kids: 0, r: 0 }); }
  }
  for (let i = tree.length - 1; i >= 0; i--) { const t = tree[i]; t.r = Math.max(t.r, 0.00055 ** 2.6); if (t.from >= 0) tree[t.from].r += t.r; } for (const t of tree) t.r = Math.min(0.0021, t.r ** (1 / 2.6));
  const tubes: THREE.Mesh[] = [], m = clay('#fff'); tree.forEach((t, i) => { if (t.from < 0 || (t.kids === 1)) return; const way = [t]; let k = t; while (k.from >= 0) { k = tree[k.from]; way.push(k); if (k.kids !== 1) break; } way.reverse(); if (way.length < 2) return; void i; tubes.push(new THREE.Mesh(hose(way.map((w) => w.at), (u) => way[Math.min(way.length - 1, Math.max(1, Math.round(u * (way.length - 1))))].r, m, undefined, Math.max(2, Math.ceil(way.length * 0.8)), 5), m)); });
  return { tree, tubes };
}
const front = (g: THREE.BufferGeometry, lift = 0) => { const to = new THREE.Matrix4().makeRotationY(Math.PI / 2), back = to.clone().invert(), h = halve(g.applyMatrix4(to), lift); for (const x of [h.stays, h.goes, h.face]) x?.applyMatrix4(back); return h; };

export default async () => {
  const her = await atlas('female'), his = await atlas(), scene = new THREE.Group(), random = dice(11), clips: THREE.AnimationClip[] = [];
  const tube = '#e2bd86', cream = clay(tube, 0.45);

  // ---------- the lungs, twice: healthy and of a smoker ----------
  const seg = (names: string) => her.shape(new RegExp(`^(${names}) bronchopulmonary segment$`)), LOBES: [string, 'l' | 'r', string][] = [
    ['r_upper', 'r', 'Right (anterior|apical|posterior)'], ['r_middle', 'r', 'Right (medial|lateral)'], ['r_lower', 'r', 'Right (superior|medial basal|posterior basal|anterior basal|lateral basal)'],
    ['l_upper', 'l', 'Left (anterior|apical|posterior)|Lingula superior|Lingula inferior'], ['l_lower', 'l', 'Left (superior|medial basal|posterior basal|anterior basal|lateral basal)']];
  const lobes = await Promise.all(LOBES.map(async ([name, side, names]) => ({ name, side, ...lobe(await seg(names)) })));
  const mains = { l: await her.shape(/^Left main bronchus$/), r: await her.shape(/^Right main bronchus$/) }, trachea = await her.shape(/^Trachea$/), top = points(trachea).reduce((a, p) => (p.y > a.y ? p : a)).clone(), low = middle(trachea); top.x = low.x; top.z += 0;
  const end = (g: THREE.BufferGeometry, from: P) => { const a = points(g).sort((p, q) => q.distanceTo(from) - p.distanceTo(from)).slice(0, 8); return a.reduce((s, p) => s.add(p), V()).divideScalar(a.length); };
  const fork = V(middle(trachea).x, points(trachea).reduce((y, p) => Math.min(y, p.y), 9) + 0.004, middle(trachea).z - 0.008), hub = { l: end(mains.l, fork), r: end(mains.r, fork) };
  const third: { side: 'l' | 'r'; g: THREE.BufferGeometry; tip: P; way: P[] }[] = [];
  for (const [side, S] of [['l', 'Left'], ['r', 'Right']] as const) for (const [big, names] of [['superior', side === 'l' ? 'anterior|apical|posterior|lingula superior|lingula inferior' : 'anterior|apical|posterior'], ...(side === 'r' ? [['middle', 'medial|lateral']] : []), ['inferior', 'superior|medial basal|posterior basal|anterior basal|lateral basal']]) {
    const l = await her.shape(new RegExp(`^${S} ${big} lobar bronchus$`)), mid = middle(l);
    for (const n of names.split('|')) { const g = await her.shape(new RegExp(`^${S} ${n} bronch(us|i)$`)), tip = end(g, mid); third.push({ side, g, tip, way: [middle(mains[side]), mid, middle(g), tip] }); }
  }
  const lobar = { l: await her.shape(/^Left (superior|inferior) lobar bronchus$/), r: await her.shape(/^Right (superior|middle|inferior) lobar bronchus$/) }, rings = { l: await her.shape(/^Cartilage of (main|lobar) bronchus \(left\)$/, 3500), r: await her.shape(/^Cartilage of (main|lobar) bronchus \(right\)$/, 3500), t: await her.shape(/^Tracheal cartilage$/, 4000) };
  const trees = Object.fromEntries((['l', 'r'] as const).map((side) => {
    const mine = lobes.filter((l) => l.side === side), places: P[] = []; for (const l of mine) { const s = l.box.getSize(V()), n = Math.round(s.x * s.y * s.z * 4.6e5); for (let i = 0; i < n * 1; i++) { const p = V(random(), random(), random()).multiply(s).add(l.box.min); if (l.inside(p.x, p.y, p.z) > 0.93) places.push(p); } }
    return [side, grow(third.filter((t) => t.side === side).map((t) => t.tip), places)];
  })) as Record<'l' | 'r', ReturnType<typeof grow>>;
  const fine = (side: 'l' | 'r') => join(trees[side].tubes, () => cream)[0].geometry, twigs = { l: fine('l'), r: fine('r') }, large = { l: join(third.filter((t) => t.side === 'l').map((t) => new THREE.Mesh(t.g, cream)), () => cream)[0].geometry, r: join(third.filter((t) => t.side === 'r').map((t) => new THREE.Mesh(t.g, cream)), () => cream)[0].geometry };
  const halves = lobes.map((l) => split(l.skin, (p) => p.z - (low.z + 0.005))), larynx = await her.shape(/^(Thyroid|Cricoid) cartilage$/, 3000), lid = await her.shape(/^Epiglottic cartilage$|^Epiglotic cartilage$/, 500);
  const [dome] = split((await his.shape(/^Diaphragm$/, 9000)).applyMatrix4(new THREE.Matrix4().makeTranslation(-0.00066, 0.121, -0.08587).multiply(new THREE.Matrix4().makeScale(0.8751, 0.8751, 0.8751))), (p) => p.y - 1.14);
  const box = new THREE.Box3().setFromPoints(points(dome)), rim = box.min.y;

  function chest(k: string, colors: [string, string, string], tubes: string, see: number) {
    const all = group(k), n = (s: string) => (k === 'chest' ? s : `${k}_${s}`), c = clay(tubes, 0.5), o = clay(mix('#e9e4d2', tubes, 0.4), 0.4), swell: THREE.Group[] = [];
    part(all, n('windpipe'), [trachea, c], [rings.t, o]); part(all, n('voicebox'), [larynx, clay('#b9cfd3', 0.4)], [lid, clay('#d99a78', 0.5)]);
    const bronchi = group(n('bronchi')), small = group(n('smalltubes')), skins = group(n('lungs')); all.add(bronchi, small, skins);
    for (const side of ['l', 'r'] as const) {
      part(bronchi, n(`main_${side}`), [mains[side], c], [rings[side], o]);
      // Each lung swells from the place where its tube goes in, so that nothing comes apart.
      const at = (to: THREE.Group, name: string) => { const g = group(n(`${name}_${side}`)), i = group(n(`${name}_${side}_in`)); g.position.copy(hub[side]); i.position.copy(hub[side]).negate(); to.add(g.add(i)); swell.push(g); return i; };
      const big = at(bronchi, 'big'); part(big, n(`lobar_${side}`), [lobar[side], c]); part(at(small, 'small'), n(`twigs_${side}`), [large[side], c], [twigs[side], c]);
      const skin = at(skins, 'skin'); lobes.forEach((l, i) => { if (l.side !== side) return; const m = glass(colors[i % 3], see); part(skin, n(`${l.name}_back`), [halves[i][1], m]); part(skin, n(`${l.name}_front`), [halves[i][0], m]); });
    }
    const d = group(n('diaphragm')), i = group(n('diaphragm_in')); d.position.y = rim; i.position.y = -rim; i.add(mesh(n('dome'), dome, clay('#b9564b', 0.55))); all.add(d.add(i)); scene.add(all); return { all, swell, d, n };
  }
  const well = chest('chest', ['#d4574f', '#e0705f', '#c94a50'], tube, 0.4), ill = chest('smoker', ['#5b4a42', '#6b574c', '#4f403b'], '#a98a58', 0.5);

  // ---------- breathing: the round begins while air is on its way in ----------
  // A way for a bit of air: down the windpipe, along the tubes, to the end of one of the finest.
  const deep = (side: 'l' | 'r', i: number): P[] => { const t = trees[side].tree, ends = t.map((x, n) => (x.kids ? -1 : n)).filter((n) => n >= 0); let n = ends[Math.floor(((i * 0.618) % 1) * ends.length)]; const back: P[] = []; for (; n >= 0; n = t[n].from) back.push(t[n].at); const root = back.at(-1)!; return [...third.find((x) => x.tip.equals(root))!.way.slice(0, 3), ...back.reverse()]; };
  const above = V(top.x, top.y + 0.055, top.z + 0.004), way = (i: number) => { const w = (r: number) => (random() - 0.5) * r, s = i % 2 ? 'l' : 'r'; return new THREE.CatmullRomCurve3([above.clone().add(V(w(0.03), w(0.02) + 0.02, w(0.02))), top.clone().add(V(w(0.006), 0.02, w(0.006))), top.clone().lerp(fork, 0.5).add(V(w(0.007), 0, w(0.005))), fork.clone().add(V(w(0.006), 0, 0)), ...deep(s, i)], false, 'centripetal'); };
  const bits = (name: string, to: THREE.Object3D, n: number, r: number, m: THREE.Material) => { const g = group(name), list = Array.from({ length: n }, (_, i) => ({ o: ball(`${name}_${i}`, r, m, V(), 12), w: way(i), late: ((i * 0.381966) % 1) * 0.42 })); g.add(...list.map((x) => x.o)); to.add(g); return list; };
  const air = bits('air', well.all, 34, 0.0034, paint('#2f97ea', 0.3)), smoke = bits('smoke', ill.all, 36, 0.0062, paint('#77716c', 0.95));
  const breath = (t: number) => (t < 0.45 ? ease(0, 0.45, t) : 1 - ease(0.52, 0.97, t));
  // The diaphragm goes down as far as the lungs grow downwards.
  const swell = (c: typeof well, b: number) => { for (const g of c.swell) g.scale.set(1 + 0.07 * b, 1 + 0.12 * b, 1 + 0.09 * b); c.d.scale.set(1 + 0.02 * b, 1 - 0.3 * b, 1 + 0.02 * b); };
  const flow = (list: typeof air, t: number) => list.forEach(({ o, w, late }) => { const u = t < 0.5 ? ease(late * 0.55, 0.5, t) : 1 - ease(0.5, 1 - late * 0.45, t); o.position.copy(w.getPoint(u)); });
  const moving = [...well.swell, well.d, ...air.map((a) => a.o)]; const sac = group('sac');
  clips.push(record('Breathe', 4.6, 46, [...moving, sac], (x) => { const t = (x + 0.2) % 1; swell(well, breath(t)); flow(air, t); sac.scale.setScalar(1 + 0.05 * breath(t)); }));
  clips.push(record('Run', 1.5, 24, [...moving, sac], (x) => { const t = (x + 0.2) % 1; swell(well, breath(t) * 1.55); flow(air, t); sac.scale.setScalar(1 + 0.08 * breath(t)); }));
  swell(well, 0); sac.scale.setScalar(1); for (const a of air) a.o.scale.setScalar(1); for (const c of clips) c.tracks.push(...air.map((a) => hold(a.o, 'scale', c.duration))); for (const a of air) { a.o.scale.setScalar(0.001); a.o.position.copy(a.w.getPoint(0.9)); }

  // ---------- smoke ----------
  const lumps = [3, 5, 8].map((n) => { const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.9 + 0.16 * Math.sin(x * 2 + n) * Math.cos(y * 2.4 + n) + 0.12 * Math.sin(z * 2.7 + n * 2); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }), tar = group('tar'), spots: { o: THREE.Mesh; size: number; when: number }[] = [], black = paint('#1d1714', 0.35); ill.all.add(tar);
  for (const side of ['l', 'r'] as const) { const t = trees[side].tree, skin = group(`tar_${side}`), i = group(`tar_${side}_in`); skin.position.copy(hub[side]); i.position.copy(hub[side]).negate(); tar.add(skin.add(i)); ill.swell.push(skin); for (let k = 0; k < 90; k++) { const p = t[Math.floor(random() * t.length)].at, o = mesh(`tar_${side}_${k}`, lumps[k % 3], black, p), size = 0.0016 + random() ** 2 * 0.0042; o.scale.set(size, size * (0.6 + random() * 0.7), size); o.rotation.set(random() * 3, random() * 3, 0); i.add(o); spots.push({ o, size, when: random() * 0.75 }); } }
  const rest = spots.map((s) => s.o.scale.clone()), grown = (t: number) => spots.forEach((s, i) => s.o.scale.copy(rest[i]).multiplyScalar(Math.max(0.001, t > 0.94 ? 1 - ease(0.94, 1, t) : ease(s.when, s.when + 0.2, t))));
  const smoking = record('Smoke', 9.2, 92, [...ill.swell, ill.d, ...smoke.map((a) => a.o), ...spots.map((s) => s.o)], (t) => { const u = (t * 2 + 0.2) % 1; swell(ill, breath(u) * 0.7); flow(smoke, u); grown(t); });
  swell(ill, 0); spots.forEach((s, i) => s.o.scale.copy(rest[i])); for (const a of smoke) a.o.scale.setScalar(1); smoking.tracks.push(...smoke.map((a) => hold(a.o, 'scale', 9.2))); for (const a of smoke) { a.o.scale.setScalar(0.001); a.o.position.copy(a.w.getPoint(0.9)); } clips.push(smoking);

  // ---------- one air sac, cut open ----------
  const S = 0.075, others: [number, number, number, number][] = [[-1.42, 1.45, -0.28, 0.8], [1.42, 1.45, -0.28, 0.8], [-1.05, 2.45, -0.75, 0.66], [1.05, 2.5, -0.75, 0.66], [-1.55, 0.1, -1.25, 0.8], [1.55, 0.1, -1.25, 0.8], [0, -0.75, -1.55, 0.85], [0, 1.3, -1.6, 0.85], [-1.0, -0.95, -1.35, 0.62], [1.0, -0.95, -1.35, 0.62]];
  const duct = pipe([0, 0.6, 0, 0.5], [0, 1.6, -0.1, 0.42], [0, 2.6, -0.15, 0.38], [0.05, 3.7, -0.15, 0.36]), necks = others.slice(0, 4).map(([x, y, z]) => pipe([x * 0.8, y, z * 0.7, 0.42], [0, y - 0.15, -0.08, 0.38])), whole = melt(0.35, orb(0, 0, 0, 1), duct, ...necks, ...others.map((o) => orb(...o))), W = 0.075;
  const inner = melt(0.2, orb(0, 0, 0, 1 - W), pipe([0, 0.6, 0, 0.5 - W], [0, 1.6, -0.1, 0.42 - W], [0, 2.6, -0.15, 0.38 - W], [0.05, 3.9, -0.15, 0.36 - W]), ...others.slice(0, 4).map(([x, y, z]) => pipe([x * 0.8, y, z * 0.7, 0.42 - W], [0, y - 0.15, -0.08, 0.38 - W])), ...others.slice(0, 4).map(([x, y, z, r]) => orb(x, y, z, r - W)));
  // The outer skin and, turned inside out, the inner one: a wall this thin would tear in one net.
  const outer = solid(both(0.02, whole, (_x, y) => y - 3.7), [-2.6, -1.9, -2.7], [2.6, 3.9, 1.2], 0.072), lining = solid(both(0.02, inner, (_x, y) => y - 3.62), [-2.6, -1.9, -2.7], [2.6, 3.9, 1.2], 0.072); { const i = lining.index!.array, n = lining.attributes.normal.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; for (let k = 0; k < n.length; k++) n[k] *= -1; }
  const wall = front(join([new THREE.Mesh(outer), new THREE.Mesh(lining)], () => cream)[0].geometry, 0.002), rose = '#de8a80', edge = '#b8433f';
  const cutAt = (g: THREE.BufferGeometry) => split(split(g, (p) => p.y - 3.5)[1], (p) => Math.min(p.y - 2.95, 0.6 - Math.abs(p.x))), [bronTop, sacLow] = cutAt(wall.stays);
  // The cut edge is a flat sheet, cut along the outer and the inner skin, so that the hollow stays open: `halve` cannot tell the two outlines of a wall this thin apart.
  const sheet = split(split(new THREE.PlaneGeometry(5.2, 5.6, 84, 90).translate(0, 1.0, 0.025), (p) => whole(p.x, p.y, 0))[1], (p) => inner(p.x, p.y, 0))[0], [faceTop, faceLow] = cutAt(sheet);
  const g = group('sacbody'); part(g, 'airsac', [sacLow, clay(rose, 0.5)], [faceLow, clay(edge, 0.55)]); part(g, 'airtube', [bronTop, clay('#e7c79b', 0.5)], [faceTop, clay('#b98a55', 0.55)]);
  // The blood comes dark, goes round the sac and leaves bright red.
  const dark = '#5a4fa8', red = '#e2332c', cap = new THREE.CatmullRomCurve3([V(-2.75, 0.95, 0.35), V(-2.1, 0.8, 0.3), V(-1.5, 0.45, 0.14), ...Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1.02 + (i / 10) * 0.96); return V(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0); }), V(1.5, 0.45, 0.14), V(2.1, 0.8, 0.3), V(2.75, 0.95, 0.35)], false, 'centripetal');
  const shade = (t: number) => mix(dark, red, ease(0.36, 0.64, t)), tubeOf = (pts: P[], r: number, color: (t: number) => string, m: THREE.MeshStandardMaterial, steps = 24, sides = 8) => new THREE.Mesh(hose(pts, () => r, m, color, steps, sides), m), clear = glass('#ffffff', 0.34, 0.2), solidRed = clay('#ffffff', 0.45); solidRed.vertexColors = true;
  const net: THREE.Mesh[] = []; for (const [x, y, z, r] of others) for (let i = 0; i < 6; i++) { const a = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), u = a.clone().cross(V(0.3, 1, 0.2)).normalize(), v = a.clone().cross(u), lift = (random() - 0.5) * 0.9, rr = Math.sqrt(1 - lift * lift), all: P[] = []; for (let q = 0; q <= 16; q++) { const w = (q / 16) * Math.PI * 2; all.push(V(x, y, z).addScaledVector(a, lift * r * 1.03).addScaledVector(u, Math.cos(w) * rr * r * 1.03).addScaledVector(v, Math.sin(w) * rr * r * 1.03)); }
    // Only where it lies on the outside: not in the next sac, and not where the front is cut away.
    let run: P[] = []; const done = () => { if (run.length > 2) { const pts = run; net.push(tubeOf(pts, 0.05, (t) => mix(dark, red, 0.5 + pts[Math.round(t * (pts.length - 1))].x * 0.6), solidRed, pts.length * 2, 6)); } run = []; }; for (const p of all) if (p.z < -0.05 && whole(p.x, p.y, p.z) > -0.03) run.push(p); else done(); done(); }
  const merged = (() => { const gs = net.map((m) => m.geometry), pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = []; for (const q of gs) { const b = pos.length / 3; pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); col.push(...q.attributes.color.array); idx.push(...Array.from(q.index!.array, (n) => n + b)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return o.setIndex(idx); })();
  g.add(group('capillary', mesh('capillary_tube', hose(cap.getPoints(80), () => 0.2, clear, shade, 90, 18), clear), mesh('capillary_net', merged, solidRed)));
  // Red cells: a dark and a bright one on the same way, and only one of them is there.
  const disc = new THREE.LatheGeometry([[0.001, 0.02], [0.05, 0.024], [0.1, 0.045], [0.135, 0.04], [0.15, 0], [0.135, -0.04], [0.1, -0.045], [0.05, -0.024], [0.001, -0.02]].map(([x, y]) => new THREE.Vector2(x, -y)), 18), N = 15, cell = (n: string, c: string) => Array.from({ length: N }, (_, i) => mesh(`${n}_${i}`, disc, clay(c, 0.4))), before = cell('cell_dark', '#6a2a55'), after = cell('cell_red', '#e8231c'); g.add(group('redcells', ...before, ...after));
  const two = (name: string, n: number, balls: [number, string, number][]) => Array.from({ length: n }, (_, i) => { const o = group(`${name}_${i}`); balls.forEach(([x, c, r], k) => o.add(mesh(`${name}_${i}_${k}`, shapes[r > 0.075 ? 1 : 0], c === '#e8231c' ? redBall : darkBall, V(x, 0, 0)))); return o; }), shapes = [new THREE.SphereGeometry(0.07, 14, 10), new THREE.SphereGeometry(0.08, 14, 10)], redBall = paint('#ff5a3c', 0.3), darkBall = paint('#3a3f47', 0.4);
  const o2 = two('o2', 13, [[-0.055, '#e8231c', 0.07], [0.055, '#e8231c', 0.07]]), co2 = two('co2', 11, [[-0.11, '#e8231c', 0.07], [0, '#3a3f47', 0.08], [0.11, '#e8231c', 0.07]]); g.add(group('oxygen', ...o2), group('carbondioxide', ...co2));
  // Oxygen comes down the tube, crosses both thin walls and goes on with the blood. Carbon dioxide goes the other way.
  const inWay = o2.map((_, i) => { const a = Math.PI * (1.38 + 0.5 * ((i * 0.618) % 1)), c = cap.getPointAt(0.5).set(Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0.02), w = (r: number) => (random() - 0.5) * r; return new THREE.CatmullRomCurve3([V(w(0.3), 4.1, 0.1), V(w(0.35), 2.7, 0.05), V(w(0.4), 1.5, 0.12), V(Math.cos(a) * 0.35 + w(0.4), Math.sin(a) * 0.3, 0.15), V(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.08), c, V(Math.cos(a + 0.35) * 1.25, Math.sin(a + 0.35) * 1.25, 0.05)]); });
  const outWay = co2.map((_, i) => { const a = Math.PI * (1.1 + 0.42 * ((i * 0.618) % 1)), w = (r: number) => (random() - 0.5) * r; return new THREE.CatmullRomCurve3([V(Math.cos(a - 0.35) * 1.25, Math.sin(a - 0.35) * 1.25, 0.05), V(Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0.05), V(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.1), V(Math.cos(a) * 0.4 + w(0.3), Math.sin(a) * 0.3 + 0.1, 0.18), V(w(0.4), 1.5, 0.15), V(w(0.35), 2.7, 0.08), V(w(0.3), 4.1, 0.1)]); });
  const fade = (t: number) => Math.max(0.001, ease(0, 0.06, t) * (1 - ease(0.93, 0.995, t))), up = V(0, 1, 0);
  const swap = record('Swap', 8, 96, [...before, ...after, ...o2, ...co2], (t) => {
    for (let i = 0; i < N; i++) { const u = (i / N + (t * 5) / N) % 1, p = cap.getPointAt(u), d = cap.getTangentAt(u), k = Math.max(0.001, ease(0, 0.03, u) * (1 - ease(0.97, 1, u))), red = u > 0.5; for (const [o, on] of [[before[i], !red], [after[i], red]] as const) { o.position.copy(p); o.quaternion.setFromUnitVectors(up, V(d.y * 0.5, -d.x * 0.5, 0.75).normalize()); o.scale.setScalar(on ? k : 0.001); } }
    o2.forEach((o, i) => { const u = (i / o2.length + t) % 1; o.position.copy(inWay[i].getPoint(u)); o.scale.setScalar(fade(u)); o.rotation.z = i + t * Math.PI * 2; }); co2.forEach((o, i) => { const u = (i / co2.length + t) % 1; o.position.copy(outWay[i].getPoint(u)); o.scale.setScalar(fade(u)); o.rotation.z = i * 2 - t * Math.PI * 2; });
  }); clips.push(swap);
  const mid = V(low.x, low.y - 0.02, low.z); g.position.set(0, -0.9 * S, 0.02); g.scale.setScalar(S); sac.position.copy(mid); scene.add(sac.add(g));
  return { scene, animations: clips };
};
