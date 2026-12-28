import { useSyncExternalStore, type ReactNode } from 'react';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { LOOKS, Portrait } from './Face.tsx';
import type { Hello } from './hello.ts';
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

/** The chosen teacher, in a round frame beside the chat box, looking at what is being asked. */
export function Room({ who, hello, children }: { who: TeacherId; hello: Hello; children: ReactNode }) {
  return (
    <div className="room">
      {children}
      <div className="room-sitter" aria-hidden><Chalk /><div className="frame"><Portrait id={who} live talking={hello.talking} mouth={hello.mouth} at="left" box="-240 -150 480 560" /></div></div>
    </div>
  );
}
