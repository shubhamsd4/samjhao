/** The Sun and the Earth at four places of its way, with the axis always leaning the same way, and night painted on. Pictures: Solar System Scope, from hyqzz/Solar-Wanderer, public/textures/medium. */
import * as THREE from 'three';
import { group, line, matt, mesh, night, picture, planet, RAD, sun, turning } from './globe.ts';

const FAR = 2.45, SIZE = 0.56, LEAN = 23.44;
/** name, where it stands (0 is right, 90 at the back, against the clock seen from above), and how far it is turned at the start, so that India is on the day side. */
const PLACES: [string, number, number][] = [['december', 0, -205], ['march', 90, -115], ['june', 180, -135], ['september', 270, -45]];
export default async function () {
  const scene = group('seasons-model'), animations: THREE.AnimationClip[] = [], day = await picture('sw_earth_day.webp', 1024, 512), star = sun('sun', 0.62, await picture('sw_sun.webp', 1024, 512, { poles: true })); animations.push(turning(star, 50));
  const steel = matt({ color: '#2b2f55', roughness: 0.45, name: 'axis' }), red = matt({ color: '#e8301c', name: 'cancer' }), way = matt({ color: '#3d4476', roughness: 1, name: 'path' });
  scene.add(star);
  // The way, with arrow heads between the places.
  const path = group('path', line('path_line', FAR, 0.011, way, { steps: 200 })); scene.add(path);
  for (let i = 0; i < 4; i++) { const a = (45 + i * 90) * RAD, tip = mesh(`path_arrow_${i}`, new THREE.ConeGeometry(0.055, 0.16, 20), way); tip.position.set(Math.cos(a) * FAR, 0, -Math.sin(a) * FAR); tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a))); path.add(tip); }
  for (const [name, at, start] of PLACES) {
    const ball = planet(`${name}_ball`, SIZE, day), spin = group(`${name}_spin`, ball); animations.push(turning(spin, 12, start * RAD));
    const rod = (up: number) => { const m = mesh(`${name}_pole_${up > 0 ? 'north' : 'south'}`, new THREE.CylinderGeometry(0.019, 0.019, 0.32, 14), steel); m.position.y = up * (SIZE + 0.14); return m; };
    const leaning = group(`${name}_leaning`, spin, group(`${name}_axis`, rod(1), rod(-1)), line(`${name}_cancer`, SIZE * 1.018 * Math.cos(LEAN * RAD), 0.011, red, { y: SIZE * 1.018 * Math.sin(LEAN * RAD), steps: 96 })); leaning.rotation.z = -LEAN * RAD;
    // Half of the dark belongs to the Earth itself, so that its night stays dark while it is lit.
    const dark = night(`${name}_night`, SIZE * 1.003, 0.68), shade = night(`${name}_shade`, SIZE, 0.6); dark.rotation.y = shade.rotation.y = at * RAD; const place = group(name, leaning, shade, dark); place.position.set(Math.cos(at * RAD) * FAR, 0, -Math.sin(at * RAD) * FAR); scene.add(place);
  }
  return { scene, animations };
}
