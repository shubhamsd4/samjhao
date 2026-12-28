/** The inside of a computer, put together from the CC BY 4.0 models that https://github.com/brickshow/pc-anatomy collected from Sketchfab (makers: public/models/computer-credits.txt).
 *  --source needs motherboard, cpu, cpu_fan, gpu, hdd, psu and m.2 as .glb. The memory sticks are our own: the ones in that repo may not be changed (CC BY-NC-ND). */
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gather, record } from './record.ts';

const load = async (name: string) => { const s = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/given/${name}.glb`)).scene; s.updateMatrixWorld(true); return s; };
const M = THREE.Matrix4, V = THREE.Vector3;
/** Places a model on the board: 1 unit of the board is 48.4 mm. */
const put = (s: number, at: [number, number, number], turn = new M()) => new M().makeTranslation(...at).multiply(turn).multiply(new M().makeScale(s, s, s));
export default async () => {
  const [board, cpu, cooler, gpu, hdd, psu, ssd] = await Promise.all(['motherboard', 'cpu', 'cpu_fan', 'gpu', 'hdd', 'psu', 'm.2'].map(load));
  const all = new THREE.Group(), up = new THREE.Group(), turning: [THREE.Object3D, 'y' | 'z'][] = []; up.name = 'upright'; up.rotation.x = Math.PI / 2; all.add(up);
  const part = (name: string, list: THREE.Mesh[], to: THREE.Object3D = up) => { const g = new THREE.Group(); g.name = name; list.forEach((m, i) => { m.name = `${name}_${i}`; g.add(m); }); to.add(g); return g; };
  /** A fan: its blades turn around the middle of `node`. */
  const fan = (name: string, list: THREE.Object3D[], at: THREE.Matrix4, to: THREE.Object3D, around: 'y' | 'z') => {
    const middle = new THREE.Box3().setFromObject(list[0], true).getCenter(new V()).applyMatrix4(at), g = part(name, gather(list, new M().makeTranslation(...middle.clone().negate().toArray()).multiply(at)), to); g.position.copy(middle); turning.push([g, around]);
  };
  /** The mats that only a close look would show, left out: they weigh more than all shapes together. */
  const plain = (o: THREE.Object3D, all: boolean, set: Partial<THREE.MeshStandardMaterial> = {}) => o.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial; if (!m) return; m.normalMap = m.aoMap = m.metalnessMap = m.roughnessMap = null; if (all) m.map = null; Object.assign(m, set); });

  // The names inside the board's file are damaged, so its pieces are known by their place in the list.
  const kids = board.getObjectByName('RootNode')!.children.slice(), PARTS: Record<string, number[]> = { power: [1, 6], sata: [93, 94, 95, 96], battery: [8, 9], chipset: [7], ports: [] }, out = [101, 152];
  const place = kids.map((k) => new THREE.Box3().setFromObject(k, true).getCenter(new V())); place.forEach((c, i) => { if (i && c.x < -1.85 && i !== 101) PARTS.ports.push(i); });
  const used = new Set([...Object.values(PARTS).flat(), ...out]); part('board', gather(kids.filter((_, i) => !used.has(i)))); for (const [name, list] of Object.entries(PARTS)) part(name, gather(list.map((i) => kids[i])));

  plain(cpu, false, { metalness: 0.35, roughness: 0.45 }); part('cpu', gather([cpu], put(0.034, [0.24, 0.1, -0.6])));
  plain(cooler, true); cooler.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m?.name === 'AR3DMat_PBR_Brushed_Aluminum' || m?.name === 'Scratched_metal') { m.color.set('#b9bec6'); m.metalness = 0.7; m.roughness = 0.35; } });
  const onCpu = put(0.1378, [0.24, 0.74, -0.6]), blades = ['Circle041_4', 'Circle002_26', 'AYY_MMM_DEEE001_28'].map((n) => cooler.getObjectByName(n)!); blades.forEach((b) => b.removeFromParent());
  const c = part('cooler', gather([cooler], onCpu)); fan('cooler_blades', blades, onCpu, c, 'y');

  // The graphics card stands on the board, with its fans down, as in a real tower.
  const inSlot = put(0.874, [0.7, 1.42, 1.0], new M().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1)), fans = ['Cylinder004_5', 'Cylinder006_6', 'Cylinder078_400'].map((n) => gpu.getObjectByName(n)!); fans.forEach((f) => f.removeFromParent());
  const g = part('gpu', gather([gpu], inSlot)); fans.forEach((f, i) => fan(`gpu_fan${i + 1}`, [f], inSlot, g, 'z'));

  part('ssd', gather([ssd], put(0.385, [-0.52, 0.12, 0.71], new M().makeRotationY(Math.PI / 2))));
  hdd.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m?.name === 'metal') { m.color.set('#8d939b'); m.metalness = 0.55; m.roughness = 0.45; } });
  // A loose label floats above the power supply in its file.
  psu.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).name === 'material_0') m.visible = false; });
  part('hdd', gather([hdd], put(0.609, [4.1, 0, -1.0]))); part('psu', gather([psu], put(0.152, [-0.8, -4.4, 0.9])), all);

  const flat = (color: string, metalness = 0, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, metalness, roughness }), green = flat('#1d6b3a'), black = flat('#15171c'), gold = flat('#d9a441', 0.7, 0.3), box = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.updateMatrixWorld(); return b; };
  part('ram', gather([1.44, 1.65].flatMap((x) => [box(green, x, 0.42, -0.7, 0.03, 0.64, 2.755), box(gold, x, 0.13, -0.7, 0.036, 0.08, 2.6), ...Array.from({ length: 8 }, (_, i) => box(black, x, 0.44, -0.7 + (i - 3.5) * 0.32, 0.085, 0.24, 0.2))])));
  return { scene: all, animations: [record('Fans', 1.5, 12, turning.map(([f]) => f), (t) => { for (const [f, around] of turning) f.rotation[around] = t * Math.PI * 2; })] };
};
