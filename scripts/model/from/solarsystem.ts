/** The Sun, its eight planets and our Moon. The shapes are ours; the pictures are Solar System Scope's (CC BY 4.0), as in public/textures/medium of https://github.com/hyqzz/Solar-Wanderer. --source needs sun, mercury, venus_atmosphere, earth_day, moon, mars, jupiter, saturn, saturn_ring, uranus and neptune, all .webp.
 * At rest the planets stand in a row in their order. In "Orbits" each goes round the Sun, the nearer the quicker, and its axis keeps pointing the same way, as in the sky. */
import * as THREE from 'three';
import { record } from './record.ts';

const SECONDS = 160, RAD = Math.PI / 180;
/** Name, picture, its width, size, distance, times round in one loop, lean of the axis in degrees, spins in one loop. Whole numbers, so that the loop has no jump. */
const PLANETS: [string, string, number, number, number, number, number, number][] = [
  ['mercury', 'mercury', 512, 0.2, 1.36, 48, 0, 1], ['venus', 'venus_atmosphere', 512, 0.3, 1.9, 20, 3, -1], ['earth', 'earth_day', 1024, 0.32, 2.75, 12, 23.4, 17], ['mars', 'mars', 512, 0.24, 3.6, 6, 25.2, 16],
  ['jupiter', 'jupiter', 1024, 0.8, 4.75, 4, 3.1, 40], ['saturn', 'saturn', 512, 0.62, 6.6, 3, 26.7, 37], ['uranus', 'uranus', 256, 0.5, 8.15, 2, 97.8, 24], ['neptune', 'neptune', 512, 0.48, 9.2, 1, 28.3, 25],
];
export async function picture(name: string, width: number) {
  const i = await new THREE.ImageLoader().loadAsync(`/given/${name}.webp`), c = document.createElement('canvas'); c.width = width; c.height = Math.max(8, Math.round((width * i.height) / i.width)); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const ball = (name: string, r: number, material: THREE.Material, fine = 48) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, fine, fine / 2), material); m.name = name; return m; };
export const group = (name: string, ...inside: THREE.Object3D[]) => { const g = new THREE.Group(); g.name = name; if (inside.length) g.add(...inside); return g; };
/** Counterclockwise when looked at from above the north, as the planets go. */
const round = (o: THREE.Object3D, r: number, a: number) => o.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r);

export default async () => {
  const scene = new THREE.Group(), tracks: THREE.KeyframeTrack[] = [], film = (frames: number, o: THREE.Object3D, set: (t: number) => void) => tracks.push(...record('x', SECONDS, frames, [o], set).tracks);
  const shine = await picture('sun', 1024); scene.add(ball('sun', 1, new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: shine, roughness: 1, metalness: 0 }), 64));
  const paths = group('orbits'); scene.add(paths); const thread = new THREE.MeshStandardMaterial({ color: '#a8834a', roughness: 1, metalness: 0 });
  for (const [name, file, wide, r, far, turns, lean, spins] of PLANETS) {
    const planet = ball(name === 'saturn' ? 'saturn_ball' : name, r, new THREE.MeshStandardMaterial({ map: await picture(file, wide), roughness: 0.9, metalness: 0 })), axis = group(`${name}_axis`, planet), at = group(`${name}_at`, axis); axis.rotation.z = -lean * RAD; scene.add(at);
    if (name === 'saturn') {
      // The picture of the rings runs from their inner edge to their outer one.
      const g = new THREE.RingGeometry(0.75, 1.06, 96, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - 0.75) / 0.31, 0.5); g.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: await picture('saturn_ring', 1024), transparent: true, side: THREE.DoubleSide, roughness: 1, metalness: 0 })); ring.name = 'saturn_ring'; const both = group('saturn', planet, ring); axis.add(both);
    }
    const path = new THREE.Mesh(new THREE.TorusGeometry(far, 0.012, 6, 160), thread); path.rotation.x = Math.PI / 2; path.name = `orbit_${name}`; paths.add(path);
    if (name === 'earth') {
      const moon = ball('moon', 0.09, new THREE.MeshStandardMaterial({ map: await picture('moon', 512), roughness: 1, metalness: 0 }), 32); at.add(moon);
      // It always turns the same side to the Earth.
      const go = (t: number) => { const a = (t * 48 * 2 + 0.25) * Math.PI; round(moon, 0.47, a); moon.rotation.y = a + Math.PI; }; film(48 * 24, moon, go); go(0);
    }
    const go = (t: number) => round(at, far, t * turns * 2 * Math.PI), spin = (t: number) => { planet.rotation.y = t * spins * 2 * Math.PI; }; film(Math.max(64, turns * 32), at, go); film(Math.max(8, Math.abs(spins) * 6), planet, spin); go(0); spin(0);
  }
  return { scene, animations: [new THREE.AnimationClip('Orbits', SECONDS, tracks)] };
};
