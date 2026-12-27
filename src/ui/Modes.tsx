import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MODES, modeOf, type Mode } from '../../shared/modes.ts';
import type { TeacherId } from '../../shared/teachers.ts';
import { fill, langTag, words } from '../lib/words.ts';
import { Portrait } from './Face.tsx';
import type { Mood } from './rig.ts';
import { Down } from './icons.tsx';
import './modes.css';

/** How the teacher looks in each way of learning, and what lies behind them. */
const LOOK: Record<Mode, { mood: Mood; back: ReactNode }> = {
  normal: { mood: 'sip', back: <circle cx="205" cy="110" r="190" fill="#fff" opacity=".4" /> },
  fast: { mood: 'timing', back: <path d="M-60 330 L160 -20 H226 L6 330 Z M70 330 L290 -20 H314 L94 330 Z" fill="#fff" opacity=".28" /> },
  exam: { mood: 'marking', back: <path d="M150 10 H700 M150 54 H700 M150 98 H700" stroke="#17132e" strokeOpacity=".14" strokeWidth="2" /> },
};
type T = ReturnType<typeof words>;
const more = (t: T, m: Mode) => t[`${m}More`];

/** The ways a teacher can lead, side by side. `small` ones leave what they mean to the line underneath. */
export function Modes({ who, lang, on, pick, small }: { who: TeacherId; lang: string; on: Mode | 'self'; pick: (m: Mode) => void; small?: boolean }) {
  const t = words(lang);
  return (
    <div className={small ? 'modes small' : 'modes'} role="group" aria-label={small ? t.restHow : t.howLearn} lang={langTag(lang)}>
      {MODES.map((m) => (
        <button type="button" key={m} className={`way-${m}`} aria-pressed={on === m} onClick={() => pick(m)}>
          <svg className="mode-back" viewBox="0 0 280 112" preserveAspectRatio="xMaxYMid slice" aria-hidden>{LOOK[m].back}</svg>
          <Portrait id={who} mood={LOOK[m].mood} hands box="-270 -180 640 600" />
          <span><b>{t[m]}</b><small>{more(t, m)}</small></span>
        </button>
      ))}
    </div>
  );
}
/** What the picked one means, where the cards have no room for it. */
export const Meaning = ({ lang, on }: { lang: string; on: Mode | 'self' }) => <p className="mode-means" role="status" lang={langTag(lang)}>{on === 'self' ? '' : more(words(lang), on)}</p>;

/** With a PDF or a video they can also go through it by themselves. */
export function Own({ who, lang, film, on, pick }: { who: TeacherId; lang: string; film: boolean; on: boolean; pick: () => void }) {
  const t = words(lang);
  return (
    <button type="button" className="own way-self" aria-pressed={on} onClick={pick} lang={langTag(lang)}>
      <span><b>{film ? t.watchSelf : t.readSelf}</b><small>{fill(film ? t.watchSelfMore : t.readSelfMore, { name: t.named(who) })}</small></span>
      <svg viewBox="0 0 400 112" aria-hidden>
        <circle cx="250" cy="96" r="120" fill="#fff" opacity=".35" />
        {film ? <g transform="rotate(-4 170 70)"><rect x="96" y="18" width="144" height="88" rx="10" fill="#17132e" /><path d="M156 42 L186 60 L156 78 Z" fill="#fff" /><path d="M110 94 H226" stroke="#6a6580" strokeWidth="5" strokeLinecap="round" /><path d="M110 94 H152" stroke="#ffc21a" strokeWidth="5" strokeLinecap="round" /></g>
          : <g transform="rotate(-5 190 80)"><rect x="112" y="16" width="124" height="150" rx="8" fill="#fff" /><path d="M130 38 H190" stroke="#17132e" strokeWidth="8" strokeLinecap="round" /><path d="M126 62 H222" stroke="#ffc21a" strokeWidth="18" strokeLinecap="round" /><path d="M130 62 H216 M130 84 H206 M130 102 H214" stroke="#17132e" strokeWidth="5" strokeLinecap="round" /></g>}
        <path d="M266 22 H330 a16 16 0 0 1 16 16 V56 a16 16 0 0 1 -16 16 H272 L250 88 V38 a16 16 0 0 1 16 -16 Z" fill="#17132e" />
        <path d="M290 36 a9 9 0 1 1 13 9 q-5 3 -5 7 M298 60 v.5" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/** In the lesson: which way it goes now, and the others behind it. */
export function Switch({ who, lang, mode, pick }: { who: TeacherId; lang: string; mode?: Mode; pick: (m: Mode) => void }) {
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
      {open && <div className="switch-panel"><h2>{t.restHow}</h2><Modes who={who} lang={lang} on={on} pick={pick} small /><Meaning lang={lang} on={on} /><p className="or-say">{t.orSay}</p></div>}
    </div>
  );
}
