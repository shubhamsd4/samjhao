/** What a slide needs from whatever draws a 3D model. */
import type * as THREE from 'three';
import type { Body } from '../../shared/play/card.ts';
import { Heart3D } from './heart3d.ts';
import { Model3D } from './model3d.ts';

export interface Viewer {
  readonly renderer: THREE.WebGLRenderer;
  part: string;
  /** Parts that are taken away. */
  hidden: Set<string>;
  /** Called with a part when the learner presses on it, or '' beside the model. */
  onPick: (part: string) => void;
  load(): Promise<void>;
  size(w: number, h: number): void;
  /** Moves to these settings little by little. */
  set(at: Record<string, number>): void;
  /** Lights a part up, and turns it to the learner unless `turn` is false. '' is the whole model. */
  show(part: string, turn?: boolean, at?: Record<string, number>): void;
  /** Where a part is on the screen, for its name. */
  spot(part: string): { x: number; y: number } | null;
  frame(dt: number): void;
}
export const viewer = (canvas: HTMLCanvasElement, body: Body): Viewer => (body.viewer === 'heart' ? new Heart3D(canvas, body) : new Model3D(canvas, body));
