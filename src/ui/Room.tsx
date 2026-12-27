import { useSyncExternalStore } from 'react';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { LOOKS } from './Face.tsx';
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
