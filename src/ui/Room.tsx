import { useSyncExternalStore, type ReactNode } from 'react';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { LOOKS, Portrait } from './Face.tsx';
import type { Hello } from './hello.ts';
import { Edge } from './Wave.tsx';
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

/** Things a teacher might draw while waiting: light through a prism, a leaf and an atom. */
const Chalk = () => (
  <svg className="room-chalk" viewBox="0 0 600 260" aria-hidden>
    <g fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M100 46 L160 150 H40 Z M0 112 L70 98 L128 92 L196 84 M128 92 L200 104 M128 92 L196 126" />
      <path d="M592 8 C590 88 552 110 512 100 C474 90 470 58 484 50 C522 24 566 30 592 8 Z M466 122 C500 84 532 56 566 34 M506 82 V56 M526 62 L556 68" />
      <ellipse cx="528" cy="206" rx="62" ry="22" transform="rotate(28 528 206)" /><ellipse cx="528" cy="206" rx="62" ry="22" transform="rotate(-32 528 206)" />
    </g>
    <circle cx="528" cy="206" r="8" fill="#fff" />
  </svg>
);
const Things = () => (
  <svg className="room-things" viewBox="0 0 210 96" aria-hidden>
    <rect x="12" y="38" width="112" height="25" rx="5" fill="#2f22c9" /><path d="M12 43 H114 Q120 50 114 58 H12 Z" fill="#fff" /><path d="M14 48 H110 M14 53 H110" stroke="#c9c7da" strokeWidth="1.5" />
    <rect x="0" y="64" width="132" height="25" rx="5" fill="#c9372c" /><path d="M132 69 H14 Q6 76 14 84 H132 Z" fill="#fff" /><path d="M18 74 H130 M18 79 H130" stroke="#c9c7da" strokeWidth="1.5" />
    <path d="M160 38 H200 L195 89 H165 Z" fill="#fff" opacity=".75" /><path d="M161.500 53 H198.500 L195 89 H165 Z" fill="#b8652a" />
    <path className="room-steam" d="M173 28 C167 20 179 15 173 5 M187 28 C181 20 193 15 187 5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

/** The chosen teacher waits behind the desk, looking at what is being asked. */
export function Room({ who, hello, how, children }: { who: TeacherId; hello: Hello; how: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="room">
        {children}
        <div className="room-sitter" aria-hidden><Chalk /><Portrait id={who} live talking={hello.talking} mouth={hello.mouth} at="left" box="-240 -150 480 560" /></div>
      </div>
      <div className="room-desk"><div className="wave"><Edge still /></div><div className="room-top">{how}<Things /></div></div>
    </>
  );
}
