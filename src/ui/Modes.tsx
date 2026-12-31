import type { ReactNode } from 'react';
import { MODES, modeOf, type Mode } from '../../shared/modes.ts';
import { fill, langTag, words } from '../lib/words.ts';
import type { Mood } from './rig.ts';
import { useDrop } from './drop.ts';
import { Down, Tick } from './icons.tsx';
import './modes.css';

/** How the teacher looks in each way of learning. They hold the thing that is on its button. */
export const POSE: Record<Mode, Mood> = { normal: 'sip', fast: 'timing', exam: 'marking' };
/** `--edge` is what lies on the card itself, so it turns light on a dark one. */
const THING: Record<Mode, ReactNode> = {
  normal: <><path d="M12 12 H36 L33 43 H15 Z" fill="#b5652b" /><path d="M12 12 H36 L35.2 19 H12.8 Z" fill="#f3dcc6" /><path d="M20 8 C17 5 23 3 20 0 M28 8 C25 5 31 3 28 0" fill="none" stroke="var(--edge, #17132e)" strokeWidth="2.5" strokeLinecap="round" /></>,
  fast: <><rect x="20" y="2" width="8" height="7" rx="2" fill="var(--edge, #17132e)" /><circle cx="24" cy="27" r="18" fill="var(--edge, #17132e)" /><circle cx="24" cy="27" r="14" fill="#fff" /><path d="M24 27 V13 A14 14 0 0 1 36 34 Z" fill="#c9372c" /></>,
  exam: <><rect x="7" y="4" width="28" height="38" rx="3" fill="#fff" stroke="var(--edge, #17132e)" strokeWidth="2.5" /><path d="M13 13 H28 M13 20 H24" stroke="#17132e" strokeWidth="2.5" strokeLinecap="round" /><path d="M13 30 L18 35 L28 24" fill="none" stroke="#c9372c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M44 14 L35 35 L33 42 L39 37 L47 16 Z" fill="var(--edge, #c9372c)" /></>,
};
const Thing = ({ of }: { of: Mode }) => <svg viewBox="0 0 48 46" aria-hidden>{THING[of]}</svg>;

/** The way of learning, in the chat box beside the teacher and the language. Each one says what it means. */
export function Way({ lang, on, pick }: { lang: string; on: Mode; pick: (m: Mode) => void }) {
  const { open, setOpen, box, close } = useDrop(), t = words(lang);
  return (
    <div className="choose way" ref={box} lang={langTag(lang)}>
      <button type="button" className="by" aria-label={fill(t.mode, { name: t[on] })} aria-expanded={open} onClick={() => setOpen(!open)}><Thing of={on} /><span>{t[on]}</span><Down /></button>
      {open && <div className="pick" role="group" aria-label={t.howLearn}>{MODES.map((m) => (
        <button type="button" key={m} className={`way-${m}`} aria-pressed={on === m} onClick={() => { pick(m); close(); }}><i><Thing of={m} /></i><span><b>{t[m]}</b><span>{t[`${m}More`]}</span></span>{on === m && <Tick size={18} />}</button>
      ))}</div>}
    </div>
  );
}

/** In the lesson: which way it goes now, and the others behind it. */
export function Switch({ lang, mode, pick }: { lang: string; mode?: Mode; pick: (m: Mode) => void }) {
  const { open, setOpen, box } = useDrop(), t = words(lang), on = modeOf(mode);
  return (
    <div className="switch" ref={box}>
      <button type="button" aria-expanded={open} aria-label={fill(t.mode, { name: t[on] })} onClick={() => setOpen(!open)}>{t[on]}<Down /></button>
      {open && <div className="switch-panel">
        <h2>{t.restHow}</h2>
        <div className="modes" role="group" aria-label={t.restHow} lang={langTag(lang)}>{MODES.map((m) => (
          <button type="button" key={m} className={`way-${m}`} aria-pressed={on === m} onClick={() => pick(m)}><b>{t[m]}</b><Thing of={m} /></button>
        ))}</div>
        <p className="mode-means" role="status" lang={langTag(lang)}>{t[`${on}More`]}</p>
        <p className="or-say">{t.orSay}</p>
      </div>}
    </div>
  );
}
