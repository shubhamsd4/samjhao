/** Small molecules after https://github.com/RuHRabin/Science (MIT), Chemistry/molecules: its measured bond lengths (in angstroms) and angles, ball sizes and lone pairs. The colours are those of a school's ball-and-stick set; hydrogen, oxygen, nitrogen, hydrogen chloride and ethane are ours, with textbook lengths. */
import * as THREE from 'three';
import { gather } from './record.ts';
import { group, letters, mat, mesh, rod, tube, V } from './science.ts';

const EL: Record<string, { name: string; color: string; ink: string; ball: number }> = {
  H: { name: 'hydrogen', color: '#f4f6fa', ink: '#2b3340', ball: 0.27 }, C: { name: 'carbon', color: '#3b3f46', ink: '#ffffff', ball: 0.4 }, N: { name: 'nitrogen', color: '#2f62e0', ink: '#ffffff', ball: 0.4 }, O: { name: 'oxygen', color: '#dd2b22', ink: '#ffffff', ball: 0.4 }, Cl: { name: 'chlorine', color: '#2fb344', ink: '#ffffff', ball: 0.46 },
};
const D = Math.PI / 180;
type P = THREE.Vector3;
interface Molecule { atoms: [string, P][]; bonds: [number, number, number][]; /** The atom, and the way the pair points. */ lone?: [number, P][]; /** Between which atoms the angle is: side, middle, side. */ angle?: [number, number, number, string]; ring?: number }
/** n atoms round the y axis, `th` degrees up from straight down. */
const skirt = (n: number, th: number, r: number, from = 90) => Array.from({ length: n }, (_, k) => V(r * Math.sin(th * D) * Math.cos((from + (k * 360) / n) * D), -r * Math.cos(th * D), r * Math.sin(th * D) * Math.sin((from + (k * 360) / n) * D)));
/** How far each leg of a three-legged pyramid leans, for the angle between two legs. */
const lean = (a: number) => Math.asin(Math.sqrt((1 - Math.cos(a * D)) / 1.5)) / D;
const round = (el: string, r: P[], other = 'H', order = 1): Molecule => ({ atoms: [[el, V()], ...r.map((p): [string, P] => [other, p])], bonds: r.map((_, i): [number, number, number] => [0, i + 1, order]) });
const pair = (a: string, b: string, l: number, order: number, lone: [number, P][] = []): Molecule => ({ atoms: [[a, V(-l / 2)], [b, V(l / 2)]], bonds: [[0, 1, order]], lone });
const tilt = (deg: number, side = 1) => V(side * Math.cos(deg * D), Math.sin(deg * D), 0);
const spread = 0.5 * Math.acos(-1 / 3) * 1.08, h = (104.5 / 2) * D, cc = 1.339, ch = 1.087, a = (117.4 / 2) * D;

const ALL: Record<string, Molecule> = {
  water: { ...round('O', [V(-Math.sin(h) * 0.958, -Math.cos(h) * 0.958), V(Math.sin(h) * 0.958, -Math.cos(h) * 0.958)]), lone: [[0, V(0, Math.cos(spread), Math.sin(spread))], [0, V(0, Math.cos(spread), -Math.sin(spread))]], angle: [1, 0, 2, '104.5°'] },
  carbondioxide: { ...round('C', [V(-1.16), V(1.16)], 'O', 2), lone: [[1, tilt(60, -1)], [1, tilt(-60, -1)], [2, tilt(60)], [2, tilt(-60)]], angle: [1, 0, 2, '180°'] },
  methane: { ...round('C', [V(0, 1.087), ...skirt(3, 180 - 109.47, 1.087, 0)]), angle: [1, 0, 2, '109.5°'] },
  ammonia: { ...round('N', skirt(3, lean(106.7), 1.012, 30)), lone: [[0, V(0, 1)]], angle: [1, 0, 2, '106.7°'] },
  oxygen: pair('O', 'O', 1.208, 2, [[0, tilt(60, -1)], [0, tilt(-60, -1)], [1, tilt(60)], [1, tilt(-60)]]),
  hydrogen: pair('H', 'H', 0.741, 1),
  nitrogen: pair('N', 'N', 1.098, 3, [[0, V(-1)], [1, V(1)]]),
  hcl: pair('Cl', 'H', 1.275, 1, [0, 120, 240].map((t): [number, P] => [0, V(-Math.cos(70.5 * D), Math.sin(70.5 * D) * Math.cos(t * D), Math.sin(70.5 * D) * Math.sin(t * D))])),
  ethane: (() => { const legs = (s: number, from: number) => [0, 1, 2].map((k) => { const t = (from + k * 120) * D, th = 111 * D; return V(s * (0.7675 - 1.094 * Math.cos(th)), 1.094 * Math.sin(th) * Math.cos(t), 1.094 * Math.sin(th) * Math.sin(t)); }); return { atoms: [['C', V(-0.7675)], ['C', V(0.7675)], ...legs(-1, 0).map((p): [string, P] => ['H', p]), ...legs(1, 60).map((p): [string, P] => ['H', p])], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [1, 5, 1], [1, 6, 1], [1, 7, 1]] } as Molecule; })(),
  ethene: { atoms: [['C', V(-cc / 2)], ['C', V(cc / 2)], ...[[-1, 1], [-1, -1], [1, 1], [1, -1]].map(([x, y]): [string, P] => ['H', V(x * (cc / 2 + ch * Math.cos(a)), y * ch * Math.sin(a))])], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]], angle: [2, 0, 3, '117.4°'] },
  ethyne: { atoms: [['C', V(-0.6015)], ['C', V(0.6015)], ['H', V(-1.6645)], ['H', V(1.6645)]], bonds: [[0, 1, 3], [0, 2, 1], [1, 3, 1]], angle: [2, 0, 1, '180°'] },
  benzene: (() => { const six = (r: number) => Array.from({ length: 6 }, (_, k) => V(r * Math.sin(k * 60 * D), r * Math.cos(k * 60 * D))); return { atoms: [...six(1.397).map((p): [string, P] => ['C', p]), ...six(2.481).map((p): [string, P] => ['H', p])], bonds: [0, 1, 2, 3, 4, 5].flatMap((k): [number, number, number][] => [[k, (k + 1) % 6, 1], [k, k + 6, 1]]), ring: 0.82, angle: [5, 0, 1, '120°'] } as Molecule; })(),
};

export default async () => {
  const scene = new THREE.Group(), stick = mat('bond', '#9aa3b0', 0.35, 0.15), lobe = mat('lone pair', '#b06adf', 0.3, 0, { transparent: true, opacity: 0.5, depthWrite: false }), electron = mat('electron', '#6a1fa8', 0.4), gold = mat('angle', '#e08a00', 0.45);
  // The letter is on four sides of each atom, so one of them is nearly always in view, and the first looks to where the learner begins.
  const skin = Object.fromEntries(Object.entries(EL).map(([el, e]) => [el, new THREE.MeshStandardMaterial({ name: e.name, roughness: 0.32, map: letters(el, e.ink, e.color, 1024, 512, el.length > 1 ? 118 : 138, [0.054, 0.304, 0.554, 0.804]) })])), balls = Object.fromEntries(Object.entries(EL).map(([el, e]) => [el, new THREE.SphereGeometry(e.ball, 32, 22)]));
  // A lone pair: a drop that starts at the atom, with its two electrons.
  const drop = new THREE.LatheGeometry(Array.from({ length: 25 }, (_, k) => new THREE.Vector2(0.33 * Math.pow(Math.sin(Math.PI * Math.pow(k / 24, 1.4)), 0.6), k / 24)), 32);
  for (const [id, m] of Object.entries(ALL)) {
    const top = group(id, scene), at = (i: number) => m.atoms[i][1], part = (name: string, list: THREE.Object3D[]) => { if (!list.length) return; const g = new THREE.Group(); g.add(...list); g.updateMatrixWorld(true); group(`${id}_${name}`, top, ...gather([g])); };
    for (const [el, e] of Object.entries(EL)) part(e.name, m.atoms.filter(([x]) => x === el).map(([, p]) => mesh(balls[el], skin[el], p)));
    const bonds = m.bonds.flatMap(([i, j, n]): THREE.Object3D[] => { const p = at(i), q = at(j), side = q.clone().sub(p).cross(V(0, 0, 1)).normalize(); return (n === 1 ? [0] : n === 2 ? [-0.13, 0.13] : [-0.19, 0, 0.19]).map((o) => rod(p.clone().addScaledVector(side, o), q.clone().addScaledVector(side, o), n === 1 ? 0.1 : n === 2 ? 0.075 : 0.06, stick, 18)); });
    if (m.ring) bonds.push(mesh(new THREE.TorusGeometry(m.ring, 0.045, 14, 72), stick)); part('bond', bonds);
    part('lonepair', (m.lone ?? []).flatMap(([i, way]) => { const d = way.clone().normalize(), long = EL[m.atoms[i][0]].ball + 0.75, o = mesh(drop, lobe, at(i)), turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1), d); o.scale.set(1.05, long, 1.05); o.quaternion.copy(turn); return [o, ...[-1, 1].map((s) => mesh(new THREE.SphereGeometry(0.06, 14, 10), electron, at(i).clone().addScaledVector(d, long * 0.7).add(V(s * 0.13).applyQuaternion(turn))))]; }));
    if (m.angle) {
      const [i, c, j, text] = m.angle, u = at(i).clone().sub(at(c)), w = at(j).clone().sub(at(c)), r = Math.min(u.length(), w.length()) * 0.68; u.normalize(); w.normalize(); const all = u.angleTo(w), side = all > 3 ? V(0, 1) : w.clone().addScaledVector(u, -u.dot(w)).normalize(), on = (t: number, r: number) => at(c).clone().addScaledVector(u, r * Math.cos(t)).addScaledVector(side, r * Math.sin(t));
      const sign = new THREE.MeshStandardMaterial({ name: `angle ${text}`, map: sign_(text), transparent: true, depthWrite: false, roughness: 0.6 }), plane = mesh(new THREE.PlaneGeometry(0.9, 0.3), sign, on(all / 2, r + (Math.abs(on(all / 2, 1).sub(at(c)).x) > 0.5 ? 0.5 : 0.24)));
      part('angle', [tube(Array.from({ length: 21 }, (_, k) => on((all * k) / 20, r)), 0.03, gold, false, 40, 10), plane]); for (const o of top.children.at(-1)!.children) if ((o as THREE.Mesh).material === sign) o.userData.sign = true;
    }
  }
  return { scene, animations: [] };
};
/** Letters on nothing, for a sign in the air. */
function sign_(s: string) { const c = document.createElement('canvas'); c.width = 384; c.height = 128; const g = c.getContext('2d')!; g.font = '700 104px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5a3200'; g.fillText(s, 192, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
