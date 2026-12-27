import { useSyncExternalStore } from 'react';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { LOOKS, Portrait } from './Face.tsx';
import type { Hello } from './hello.ts';
import type { Mood } from './rig.ts';
import './room.css';

/** The whole start page and the side bar take the colour of the chosen teacher. */
let host: TeacherId = teacher().id;
const hear = new Set<() => void>();
export function paint(id?: string | null) {
  host = teacher(id ?? '').id;
  document.documentElement.style.setProperty('--room', teacher(host).bg);
  document.documentElement.style.setProperty('--shirt', LOOKS[host].top);
  hear.forEach((f) => f());
}
export const useHost = () => useSyncExternalStore((f) => { hear.add(f); return () => { hear.delete(f); }; }, () => host);

/** The chosen teacher sits behind the chat box, holding the thing of the way that is picked. */
export const Sitter = ({ who, mood, hello }: { who: TeacherId; mood: Mood; hello: Hello }) => (
  <div className="room-sitter" aria-hidden>
    {/* Things a teacher might draw while waiting: light through a prism, a leaf and an atom. */}
    <svg className="room-chalk" viewBox="-150 -40 900 390">
      <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 66 L60 170 H-60 Z M-100 132 L-30 118 L28 112 L96 104 M28 112 L100 124 M28 112 L96 146" />
        <path d="M692 8 C690 88 652 110 612 100 C574 90 570 58 584 50 C622 24 666 30 692 8 Z M566 122 C600 84 632 56 666 34 M606 82 V56 M626 62 L656 68" />
        <ellipse cx="628" cy="216" rx="62" ry="22" transform="rotate(28 628 216)" /><ellipse cx="628" cy="216" rx="62" ry="22" transform="rotate(-32 628 216)" />
      </g>
      <circle cx="628" cy="216" r="8" fill="#fff" />
    </svg>
    <Portrait id={who} mood={mood} live hands talking={hello.talking} mouth={hello.mouth} box="-270 -180 640 600" />
  </div>
);
