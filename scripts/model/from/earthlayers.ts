/** The inside of the Earth: nested balls, to be cut open by the viewer. The radii are true except for the crust, which would be thinner than a line. The surface is Solar System Scope's (CC BY 4.0): --source needs earth_day.webp. */
import * as THREE from 'three';
import { ball, group, paint } from './shapes.ts';
import { picture } from './solarsystem.ts';

export default async () => {
  const scene = new THREE.Group();
  scene.add(group('crust', ball('surface', 1, new THREE.MeshStandardMaterial({ map: await picture('earth_day', 1024), roughness: 0.9, metalness: 0 }), undefined, 96), ball('rock', 0.993, paint('#6b4024', 0.9), undefined, 96)));
  // India looks at the learner.
  scene.getObjectByName('surface')!.rotation.y = (-169 * Math.PI) / 180;
  for (const [name, r, color] of [['uppermantle', 0.955, '#b8371a'], ['lowermantle', 0.896, '#e2671c'], ['outercore', 0.546, '#ffb01f'], ['innercore', 0.191, '#fff0a8']] as const) scene.add(ball(name, r, paint(color, 0.8), undefined, 80));
  return { scene, animations: [] };
};
