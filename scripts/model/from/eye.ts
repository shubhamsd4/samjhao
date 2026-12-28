/** The left eye, cut through its middle and its nerve. See human-atlas.ts for where the shapes come from. */
import * as THREE from 'three';
import { atlas, clay, halve, part, split } from './human-atlas.ts';

export default async () => {
  const { shape } = await atlas(), scene = new THREE.Group(), by = (...ids: string[]) => shape((p) => ids.includes(p.id));
  const clear = (color: string, opacity: number, roughness = 0.1) => Object.assign(clay(color, roughness), { transparent: true, opacity, depthWrite: false });
  const mid = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!.getCenter(new THREE.Vector3()); };
  const cornea = await by('FJ1289'), nerve = await shape((p) => p.name === 'Left optic nerve' && p.indexCount === 446 * 3), front = mid(cornea);
  // The place where the nerve leaves the eye is a little towards the nose. The eye is turned by that much, so that one cut goes through both.
  const back = new THREE.Vector3(); { const a = nerve.attributes.position; let z = -9; const p = new THREE.Vector3(); for (let i = 0; i < a.count; i++) z = Math.max(z, p.fromBufferAttribute(a, i).z); let n = 0; for (let i = 0; i < a.count; i++) if (p.fromBufferAttribute(a, i).z > z - 0.003) { back.add(p); n++; } back.divideScalar(n); }
  const turn = -Math.atan2(front.x - back.x, front.z - back.z);
  const at = new THREE.Matrix4().makeTranslation(0, 0, 0.013).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeTranslation(-front.x, -front.y, -front.z)), put = (g: THREE.BufferGeometry) => g.applyMatrix4(at);
  // The muscles and the nerve go on to the back of the eye socket: here they end soon after the eye.
  const short = (g: THREE.BufferGeometry) => split(put(g), (p) => p.z + 0.03)[0];
  // Opened, the half on the side of the ear is away, and the cut is closed with flat faces.
  let layer = 0; const half = (name: string, g: THREE.BufferGeometry, m: THREE.Material, flat: THREE.Material | null = m) => { const { stays, goes, face } = halve(g, 0.00002 * ++layer), home = part(scene, name, [stays, m]); part(home, `${name}_goes`, [goes, m]); if (face && flat) part(home, `${name}_face`, [face, flat]); };
  // A little smaller than it is, or it would flicker against the retina.
  half('vitreous', put(await by('FJ1331')).scale(0.97, 0.97, 0.97), clear('#b9d6dc', 0.2), null);
  half('aqueous', put(await by('FJ1282')), clear('#7fc0e6', 0.05), clear('#6fb4dc', 0.4));
  half('sclera', put(await by('FJ1317')), clay('#cfcabd', 0.35));
  half('choroid', put(await by('FJ1285')), clay('#7a2424', 0.55));
  half('retina', put(await by('FJ1316')), clay('#d9a24e', 0.55));
  const ciliary = clay('#9c4a44', 0.5); half('ciliary', put(await by('FJ1286')), ciliary); half('ciliary', put(await by('FJ1287')), ciliary); half('ciliary', put(await by('FJ1320')), clay('#cdbfa8', 0.5));
  half('iris', put(await by('FJ1297')), clay('#6a3714', 0.5));
  half('lens', put(await by('FJ1305')), clay('#b9cfd2', 0.15));
  half('cornea', put(cornea), clear('#bcd9e6', 0.1, 0.05), clear('#9fc3d6', 0.8));
  half('muscles', short(await shape(/^Left (medial|lateral|superior|inferior) rectus$|^Left (superior|inferior) oblique$/)), clay('#a8433c', 0.5));
  part(scene, 'opticnerve', [short(nerve), clay('#d9bd6a', 0.5)]);
  // The pupil is a hole. Light that goes in does not come back, so it looks black: a dark disc stands there while the eye is whole.
  const hole = new THREE.CircleGeometry(0.0021, 40); hole.deleteAttribute('uv'); hole.translate(0, 0, 0.0112); part(part(scene, 'pupil'), 'pupil_goes', [hole, clay('#050505', 0.9)]);
  return { scene, animations: [] };
};
