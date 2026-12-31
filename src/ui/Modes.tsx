import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MODES, modeOf, type Mode } from '../../shared/modes.ts';
import { fill, langTag, words } from '../lib/words.ts';
import type { Mood } from './rig.ts';
import { Down } from './icons.tsx';
import './modes.css';

/** How the teacher looks in each way of learning. They hold the thing that is on its button. */
export const POSE: Record<Mode, Mood> = { normal: 'sip', fast: 'timing', exam: 'marking' };
/** `--edge` is what lies on the card itself, so it turns light on a dark one. */
const THING: Record<Mode, ReactNode> = {
  normal: <><path d="M12 12 H36 L33 43 H15 Z" fill="#b5652b" /><path d="M12 12 H36 L35.2 19 H12.8 Z" fill="#f3dcc6" /><path d="M20 8 C17 5 23 3 20 0 M28 8 C25 5 31 3 28 0" fill="none" stroke="var(--edge, #17132e)" strokeWidth="2.5" strokeLinecap="round" /></>,
  fast: <><rect x="20" y="2" width="8" height="7" rx="2" fill="var(--edge, #17132e)" /><circle cx="24" cy="27" r="18" fill="var(--edge, #17132e)" /><circle cx="24" cy="27" r="14" fill="#fff" /><path d="M24 27 V13 A14 14 0 0 1 36 34 Z" fill="#c9372c" /></>,
  exam: <><rect x="7" y="4" width="28" height="38" rx="3" fill="#fff" stroke="var(--edge, #17132e)" strokeWidth="2.5" /><path d="M13 13 H28 M13 20 H24" stroke="#17132e" strokeWidth="2.5" strokeLinecap="round" /><path d="M13 30 L18 35 L28 24" fill="none" stroke="#c9372c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M44 14 L35 35 L33 42 L39 37 L47 16 Z" fill="var(--edge, #c9372c)" /></>,
};
type T = ReturnType<typeof words>;
const more = (t: T, m: Mode) => t[`${m}More`];

/** The ways a teacher can lead, side by side. `small` ones leave what they mean to the line underneath. */
export function Modes({ lang, on, pick, small }: { lang: string; on: Mode; pick: (m: Mode) => void; small?: boolean }) {
  const t = words(lang);
  return (
    <div className={small ? 'modes small' : 'modes'} role="group" aria-label={small ? t.restHow : t.howLearn} lang={langTag(lang)}>
      {MODES.map((m) => (
        <button type="button" key={m} className={`way-${m}`} aria-pressed={on === m} onClick={() => pick(m)}>
          <span><b>{t[m]}</b><small>{t[`${m}Bit`]}</small></span>
          <svg viewBox="0 0 48 46" aria-hidden>{THING[m]}</svg>
        </button>
      ))}
    </div>
  );
}
/** What the picked one means, where the cards have no room for it. */
export const Meaning = ({ lang, on }: { lang: string; on: Mode }) => <p className="mode-means" role="status" lang={langTag(lang)}>{more(words(lang), on)}</p>;

/** In the lesson: which way it goes now, and the others behind it. */
export function Switch({ lang, mode, pick }: { lang: string; mode?: Mode; pick: (m: Mode) => void }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), t = words(lang), on = modeOf(mode);
  useEffect(() => {
    if (!open) return;
    box.current!.querySelector<HTMLElement>('.modes [aria-pressed=true]')?.focus({ preventScroll: true });
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus({ preventScroll: true }); } };
    addEventListener('pointerdown', out); addEventListener('focusin', out); addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', out); removeEventListener('focusin', out); removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div className="switch" ref={box}>
      <button type="button" aria-expanded={open} aria-label={fill(t.mode, { name: t[on] })} onClick={() => setOpen(!open)}>{t[on]}<Down /></button>
      {open && <div className="switch-panel"><h2>{t.restHow}</h2><Modes lang={lang} on={on} pick={pick} small /><Meaning lang={lang} on={on} /><p className="or-say">{t.orSay}</p></div>}
    </div>
  );
}
