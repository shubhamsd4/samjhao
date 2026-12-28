/** The Sun and its planets, going round in the right proportion of time. Pictures: Solar System Scope, from hyqzz/Solar-Wanderer, public/textures/medium. Sizes and distances are chosen so that all can be seen. */
import * as THREE from 'three';
import { group, line, matt, mesh, night, picture, planet, RAD, sun, tint, turning } from './globe.ts';

/** Seconds that one year of the Earth takes. */
const YEAR = 24;
/** name, size, how far from the Sun, years for one round, where it starts, how far its axis leans, seconds for one turn about itself, width of its picture. */
const PLANETS: [string, number, number, number, number, number, number, number][] = [
  ['mercury', 0.36, 1.85, 0.2408, 115, 0, 22, 512], ['venus', 0.47, 2.8, 0.6152, 335, 3, -34, 512], ['earth', 0.5, 4, 1, 205, 23.4, 5, 1024], ['mars', 0.4, 5.25, 1.881, 75, 25.2, 5.2, 512],
  ['jupiter', 1, 6.95, 11.86, 25, 3.1, 3, 1024], ['saturn', 0.76, 9.65, 29.46, 150, 26.7, 3.3, 1024], ['uranus', 0.6, 12, 84.01, 318, 97.8, 4.4, 128], ['neptune', 0.58, 13.4, 164.8, 222, 28.3, 4.2, 512],
];
async function rings(r: number): Promise<THREE.Mesh> {
  // From the inner to the outer edge of the picture: 74,500 to 140,400 km, with Saturn 60,268 km big.
  const d = (await picture('sw_saturn_ring.webp', 160, 1)).image as HTMLCanvasElement, px = d.getContext('2d')!.getImageData(0, 0, 160, 1).data, inner = (74.5 / 60.27) * r, outer = (140.4 / 60.27) * r;
  const g = tint(new THREE.RingGeometry(inner, outer, 112, 72), (p) => { const i = Math.min(159, Math.round(((p.length() - inner) / (outer - inner)) * 159)) * 4, c = new THREE.Color().setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, THREE.SRGBColorSpace); return [c.r, c.g, c.b, px[i + 3] / 255]; });
  g.rotateX(-Math.PI / 2); return mesh('saturn_rings', g, matt({ vertexColors: true, transparent: true, name: 'rings' }));
}
export default async function () {
  const scene = group('solar-system'), animations: THREE.AnimationClip[] = [], turn = (o: THREE.Object3D, s: number, start = 0) => { animations.push(turning(o, s, start)); return o; };
  scene.add(turn(sun('sun', 1.2, await picture('sw_sun.webp', 1024, 512, { poles: true })), 40));
  const path = matt({ color: '#3d4476', roughness: 1, transparent: true, opacity: 0.75, name: 'path' }); scene.add(group('orbits', ...PLANETS.map(([n, , far]) => line(`${n}_path`, far, 0.028, path, { steps: 180 }))));
  for (const [name, r, far, years, start, lean, day, w] of PLANETS) {
    // All of it goes round the Sun, so the night always looks away from it. The night is no part of the planet: it does not light up with it. What hangs on `still` keeps its direction in space, as a real axis does.
    const arm = group(name), still = group(`${name}_still`), axis = group(`${name}_axis`, turn(planet(`${name}_ball`, r, await picture(`sw_${({ venus: 'venus_atmosphere', earth: 'earth_day' } as Record<string, string>)[name] ?? name}.webp`, w, w / 2)), day)); axis.rotation.z = -lean * RAD;
    const dark = night(`${name}_night`, r, 0.7); arm.position.x = dark.position.x = far; arm.add(still); still.add(axis); if (name === 'saturn') axis.add(await rings(r));
    if (name === 'earth') { const moon = planet('moon', 0.15, await picture('sw_moon.webp', 512, 256)); moon.rotation.y = Math.PI; const at = group('moon_place', moon); at.position.x = 0.82; still.add(turn(group('moon_arm', at), YEAR * 0.0748, 0.9)); }
    const round = turn(group(`${name}_round`, arm, dark), years * YEAR, start * RAD); turn(still, -years * YEAR, -start * RAD); scene.add(round);
  }
  return { scene, animations };
}
