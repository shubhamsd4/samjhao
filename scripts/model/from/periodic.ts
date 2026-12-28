/** The periodic table: 118 solid tiles in 18 columns, the lanthanides and actinides in two rows below. All letters are on one picture. */
import * as THREE from 'three';
import { film, plate, room, round, size, soft, steps, there, TAU } from './kit.ts';
import { group, paint, V } from './shapes.ts';

export const SYMBOLS = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
const LAST = [0, 2, 10, 18, 36, 54, 86, 118];
/** Column and row of an element, both from 1. The two rows below are 9 and 10. */
export function spot(n: number): { col: number; row: number } {
  const row = LAST.findIndex((x) => n <= x), k = n - LAST[row - 1], long = LAST[row] - LAST[row - 1];
  if (n >= 57 && n <= 71) return { col: n - 57 + 3, row: 9 }; if (n >= 89 && n <= 103) return { col: n - 89 + 3, row: 10 };
  return { row, col: long === 2 ? (k === 1 ? 1 : 18) : long === 8 ? (k <= 2 ? k : k + 10) : long === 18 ? k : k <= 2 ? k : k - 14 };
}
const METALLOID = 'B Si Ge As Sb Te'.split(' '), NONMETAL = 'H C N O P S Se'.split(' ');
export function family(n: number): string {
  const s = SYMBOLS[n - 1], { col, row } = spot(n); if (row === 9) return 'lanthanides'; if (row === 10) return 'actinides'; if (s === 'Au') return 'gold'; if (METALLOID.includes(s)) return 'metalloids'; if (NONMETAL.includes(s)) return 'nonmetals';
  return col === 1 ? 'alkali' : col === 2 ? 'alkalineearth' : col <= 12 ? 'transition' : col === 17 ? 'halogens' : col === 18 ? 'noblegases' : 'othermetals';
}
const COLOR: Record<string, [string, string]> = { alkali: ['#c9341a', '#fff'], alkalineearth: ['#d9720b', '#fff'], transition: ['#1f5fbd', '#fff'], gold: ['#f2b705', '#3a2600'], othermetals: ['#1f8079', '#fff'], metalloids: ['#6f7f16', '#fff'], nonmetals: ['#128040', '#fff'], halogens: ['#b02478', '#fff'], noblegases: ['#5f35b5', '#fff'], lanthanides: ['#3a5585', '#fff'], actinides: ['#67507f', '#fff'] };
const GASES = 'H He N O F Ne Cl Ar Kr Xe Rn'.split(' '), LIQUIDS = ['Br', 'Hg'], BACK = 0.6;

export default () => {
  const scene = new THREE.Group(), COLS = 16, ROWS = 8, C = 128, c = document.createElement('canvas'); c.width = COLS * C; c.height = ROWS * C; const g = c.getContext('2d')!; g.textBaseline = 'middle';
  // One picture for all: each tile looks at its own square of it, and its sides at the plain colour in the square's corner.
  const all = [...SYMBOLS.map((s, i) => ({ n: i + 1, s, id: s, f: family(i + 1), ...spot(i + 1) })), { n: 0, s: '57–71', id: 'slot_a', f: 'lanthanides', col: 3, row: 6 }, { n: 0, s: '89–103', id: 'slot_b', f: 'actinides', col: 3, row: 7 }];
  const w = 0.93, shape = plate(round(w, w, 0.1), 0.3, 0.035, 3, 2), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const mats = new Map<string, THREE.Material>(), groups = new Map(Object.keys(COLOR).map((k) => [k, group(k)])), low = 0.55, Y = (row: number) => 5 - row - (row > 7 ? -low : 0);
  const tiles = all.map((t, i) => {
    const x = (i % COLS) * C, y = Math.floor(i / COLS) * C, [paper, ink] = COLOR[t.f]; g.fillStyle = paper; g.fillRect(x, y, C, C); g.fillStyle = ink;
    if (t.n) { g.textAlign = 'center'; g.font = `800 ${t.s.length > 1 ? 70 : 78}px Inter, Arial, sans-serif`; g.fillText(t.s, x + C / 2, y + C * 0.63); g.textAlign = 'left'; g.font = '700 31px Inter, Arial, sans-serif'; g.fillText(String(t.n), x + 11, y + 23); } else { g.textAlign = 'center'; g.globalAlpha = 0.85; g.font = `700 ${t.s.length > 5 ? 30 : 34}px Inter, Arial, sans-serif`; g.fillText(t.s, x + C / 2, y + C / 2); g.globalAlpha = 1; }
    const q = shape.clone(), p = q.attributes.position, nn = q.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let k = 0; k < p.count; k++) { const front = nn.getZ(k) > 0.9 && p.getZ(k) > -0.01, u = front ? (p.getX(k) / w + 0.5) : 0.965, v = front ? 0.5 - p.getY(k) / w : 0.5; uv[k * 2] = (x + 1 + u * (C - 2)) / c.width; uv[k * 2 + 1] = 1 - (y + 1 + v * (C - 2)) / c.height; } q.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    // alphaTest keeps the picture sharp: it is stored without loss.
    if (!mats.size) mats.set('all', new THREE.MeshStandardMaterial({ name: 'tiles', map, roughness: 0.42, alphaTest: 0.01 }));
    const o = new THREE.Mesh(q, mats.get('all')!); o.name = `el_${t.id}`; const at = V(t.col - 9.5, Y(t.row), 0); o.position.copy(at); groups.get(t.f)!.add(o); return { ...t, o, at };
  });
  scene.add(...groups.values(), room('room', 9.6, V(0, -0.2, 0)));
  // The outer shell with its electrons, in front of the tiles of one column or one row.
  const blue = paint('#0e2f6e', 0.3), white = paint('#ffffff', 0.4), ringG = new THREE.TorusGeometry(0.47, 0.03, 8, 40), ballG = new THREE.SphereGeometry(0.095, 14, 10), rings: { o: THREE.Group; set: string; at: THREE.Vector3 }[] = [];
  const ring = (set: string, t: (typeof tiles)[number], n: number) => { const o = group(`shell_${set}_${t.id}`), r = new THREE.Mesh(ringG, white); r.name = `${o.name}_ring`; o.add(r); for (let i = 0; i < n; i++) { const a = Math.PI / 2 - (i / n) * TAU, b = new THREE.Mesh(ballG, blue); b.name = `${o.name}_e${i}`; b.position.set(Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0.02); o.add(b); } o.position.copy(t.at).setZ(0.1); size(o, 0); scene.add(o); rings.push({ o, set, at: t.at }); };
  const by = (f: (t: (typeof tiles)[number]) => boolean) => tiles.filter((t) => t.n && f(t)), first = by((t) => t.col === 1), seven = by((t) => t.col === 17 && t.row < 7), noble = by((t) => t.col === 18 && t.n < 118), third = by((t) => t.row === 3);
  first.forEach((t) => ring('one', t, 1)); seven.forEach((t) => ring('seven', t, 7)); noble.forEach((t) => ring('eight', t, t.s === 'He' ? 2 : 8)); third.forEach((t, i) => ring('row', t, i + 1));
  // Small clouds of balls over the gases, a drop on the liquids.
  const mist = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, roughness: 0.3 }), puffs = by((t) => GASES.includes(t.s)).flatMap((t) => Array.from({ length: 5 }, (_, i) => { const o = new THREE.Mesh(ballG, mist); o.name = `puff_${t.id}_${i}`; size(o, 0); o.position.copy(t.at); scene.add(o); return { o, t, i }; }));
  const kin = [...groups.values()], flat = (t: (typeof tiles)[number], z = 0, s = 1) => { t.o.position.copy(t.at).setZ(z); t.o.scale.setScalar(s); }, still = () => { tiles.forEach((t) => flat(t)); kin.forEach((k) => k.position.set(0, 0, 0)); rings.forEach((r) => size(r.o, 0)); puffs.forEach((p) => size(p.o, 0)); }, ends = [...steps(0.02, 0.12, 6), ...steps(0.93, 1, 5)];
  /** Some tiles come forward and stay there; all others step back. */
  const lift = (name: string, on: (t: (typeof tiles)[number]) => boolean, seconds = 9, more: THREE.Object3D[] = [], also: (t: number, up: number) => void = () => {}, z = 0.7, s = 1.0) => { const mine = tiles.filter(on), set = (t: number) => { still(); const up = there(t, 0.02, 0.12, 0.93, 1); kin.forEach((k) => k.position.setZ(-BACK * up)); mine.forEach((x) => flat(x, (z + BACK) * up, 1 + (s - 1) * up)); also(t, up); }; return new THREE.AnimationClip(name, seconds, [...film(seconds, ends, [...kin, ...mine.map((t) => t.o)], set), ...film(seconds, steps(0, 1, Math.round(seconds * 10)), more, set)]); };
  /** Whole families come forward. */
  const families = (name: string, ...f: string[]) => new THREE.AnimationClip(name, 7, film(7, ends, kin, (t) => { still(); const up = there(t, 0.02, 0.12, 0.93, 1); kin.forEach((k) => k.position.setZ(up * (f.includes(k.name) ? 0.12 : -0.4))); }));
  const shells = (set: string) => { const mine = rings.filter((r) => r.set === set); return [mine.map((r) => r.o), (t: number, up: number) => mine.forEach((r) => { size(r.o, soft(up, 0.5, 1)); r.o.position.copy(r.at).setZ(0.1 + 0.7 * up); r.o.rotation.z = -TAU * t; })] as const; };
  const [r1, s1] = shells('one'), [r7, s7] = shells('seven'), [r8, s8] = shells('eight'), [r3, s3] = shells('row');
  const animations = [
    // One after the other by number: a wave that runs along the rows, from 1 to 118.
    new THREE.AnimationClip('Order', 24, tiles.filter((x) => x.n).flatMap((x) => film(24, steps(-2.6, 2.6, 10).map((d) => (x.n + d + 3) / 124), [x.o], (t) => { const up = Math.max(0, 1 - Math.abs(x.n + 3 - t * 124) / 2.6); flat(x, 1.0 * up * up * (3 - 2 * up), 1 + 0.22 * up); }))),
    lift('Gases', (t) => GASES.includes(t.s), 9, puffs.map((p) => p.o), (t, up) => puffs.forEach(({ o, t: x, i }) => { const u = (t * 3 + i * 0.2) % 1, a = i * 2.4 + x.n; size(o, up * Math.sin(u * Math.PI) * 1.15); o.position.copy(x.at).add(V(Math.cos(a) * 0.3 + 0.1 * Math.sin(TAU * u + a), Math.sin(a) * 0.25 + u * 0.5, 1.0 + u * 1.1)); }), 0.7, 1.05),
    lift('Liquids', (t) => LIQUIDS.includes(t.s), 6, [], undefined, 0.9, 1.2),
    lift('Column 1', (t) => t.col === 1 && t.row < 8, 9, r1, s1), lift('Column 17', (t) => t.col === 17 && t.row < 8, 9, r7, s7), lift('Column 18', (t) => t.col === 18 && t.row < 8, 9, r8, s8), lift('Row 3', (t) => t.row === 3, 9, r3, s3),
    families('Metals', 'alkali', 'alkalineearth', 'transition', 'gold', 'othermetals', 'lanthanides', 'actinides'), families('Non-metals', 'nonmetals', 'halogens', 'noblegases'),
  ];
  still(); map.needsUpdate = true; return { scene, animations };
};
