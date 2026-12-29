/** The Sun, the Earth and the Moon with real sunlight, for day and night, seasons, phases and eclipses. The shapes are ours; the pictures are Solar System Scope's (CC BY 4.0), as in public/textures/medium of https://github.com/hyqzz/Solar-Wanderer. --source needs sun, earth_day and moon, all .webp. */
import * as THREE from 'three';
import { record } from './record.ts';
import { ball, group, picture, V } from './shapes.ts';

const PI = Math.PI, RAD = PI / 180, FAR = 5.5, EARTH = 0.7, MOON = 0.2, ORBIT = 2;
/** Where the Earth stands on its way, how far it has spun, and where the Moon is: its angle, and how high the orbit leans. */
interface Sky { year: number; spin: number; moon: number; high: number }
/** At rest it is afternoon in India, and India looks at the learner. */
const NOW = 0.46;
const REST: Sky = { year: 0, spin: NOW, moon: 0.25, high: 0.3 };
const CLIPS: [string, number, number, (t: number) => Sky][] = [
  ['Day', 16, 48, (t) => ({ ...REST, spin: NOW + t })],
  // The Moon's orbit leans, so that new and full moon pass above and below the line to the Sun.
  ['Month', 28, 112, (t) => ({ ...REST, spin: NOW + t * 4, moon: 0.5 + t })],
  ['Year', 48, 192, (t) => ({ ...REST, year: t, spin: NOW + t * 12, moon: 0.25 + t * 5 })],
  // India is under the shadow in the one, and on the night side that watches in the other. Slow while the shadow falls, quick for the rest of the round.
  ['Solar eclipse', 18, 144, (t) => { const a = t + (0.9 / (2 * PI)) * Math.sin(2 * PI * t); return { ...REST, spin: 0.81 + t, moon: a, high: -0.44 * (1 + Math.cos(2 * PI * a)) }; }],
  ['Lunar eclipse', 18, 144, (t) => { const a = t + (0.9 / (2 * PI)) * Math.sin(2 * PI * t); return { ...REST, spin: 0.11 + t, moon: 0.5 + a, high: 0.44 * (1 + Math.cos(2 * PI * a)) }; }],
];

export default async () => {
  const scene = new THREE.Group(), plain = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 });
  scene.add(ball('sun', 1, new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: await picture('sun', 1024), roughness: 1, metalness: 0 }), V(), 64));
  const globe = ball('earth', EARTH, new THREE.MeshStandardMaterial({ map: await picture('earth_day', 1024), roughness: 0.9, metalness: 0 }), V(), 72), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, EARTH * 2 + 0.5, 12), new THREE.MeshStandardMaterial({ color: '#c0392b', emissive: '#c0392b', emissiveIntensity: 0.5, roughness: 1 })); const ends = [-1, 1].map((k) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 12), rod.material); b.position.y = k * (EARTH + 0.25); return b; });
  const belt = new THREE.Mesh(new THREE.TorusGeometry(EARTH + 0.002, 0.007, 8, 128), new THREE.MeshStandardMaterial({ color: '#ffcc33', emissive: '#ffcc33', emissiveIntensity: 0.35, roughness: 1 })); belt.rotation.x = PI / 2; belt.name = 'equator';
  // A pin in the middle of India, 22 degrees north and 79 degrees east.
  const lat = 22 * RAD, lon = 79 * RAD, up = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)), needle = new THREE.MeshStandardMaterial({ color: '#ff3b1f', emissive: '#ff3b1f', emissiveIntensity: 0.7, roughness: 0.6 }), head = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 12), needle), stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.004, 0.1, 10), needle);
  head.position.y = 0.11; stick.position.y = 0.05; const pin = group('india', head, stick); pin.position.copy(up).multiplyScalar(EARTH); pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  const turning = group('earth_turning', globe, belt, pin), lean = group('earth_lean', turning, group('axis', rod, ...ends)); lean.rotation.z = 23.4 * RAD; const at = group('earth_at', lean); scene.add(at);
  const moon = ball('moon', MOON, new THREE.MeshStandardMaterial({ map: await picture('moon', 512), roughness: 1, metalness: 0 }), V(), 40); scene.add(moon);
  const path = new THREE.Mesh(new THREE.TorusGeometry(FAR, 0.008, 6, 200), plain('#a8834a')); path.rotation.x = PI / 2; path.name = 'orbit'; scene.add(path);
  // `moon` is counted from the side away from the Sun: 0 is full moon, half a round is new moon.
  const set = (s: Sky) => {
    const y = s.year * 2 * PI; at.position.set(Math.cos(y) * FAR, 0, -Math.sin(y) * FAR); turning.rotation.y = s.spin * 2 * PI;
    const a = y + s.moon * 2 * PI, h = s.high * (s.high === REST.high ? Math.cos(s.moon * 2 * PI) : 1), flat = Math.sqrt(ORBIT * ORBIT - h * h); moon.position.set(at.position.x + Math.cos(a) * flat, h, at.position.z - Math.sin(a) * flat); moon.rotation.y = a + PI;
  };
  const moving = [at, turning, moon]; set(REST); const rest = moving.map((o) => [o.position.clone(), o.quaternion.clone()] as const);
  const animations = CLIPS.map(([name, seconds, frames, f]) => {
    const clip = record(name, seconds, frames, moving, (t) => set(f(t)));
    // What stands still in one movement has moved in another, so its place is written down too.
    set(f(0)); moving.forEach((o, i) => { const has = (k: string) => clip.tracks.some((x) => x.name === `${o.name}.${k}`); if (!has('position') && rest[i][0].distanceTo(o.position) > 1e-4) clip.tracks.push(new THREE.VectorKeyframeTrack(`${o.name}.position`, [0, seconds], [...o.position.toArray(), ...o.position.toArray()])); }); return clip;
  }); set(REST);
  return { scene, animations };
};
