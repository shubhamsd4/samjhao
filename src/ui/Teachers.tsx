import { useCallback, useEffect, useRef, useState } from 'react';
import { TEACHERS, type TeacherId } from '../../shared/teachers.ts';
import { api } from '../lib/api.ts';
import { Voice } from '../lib/voice.ts';
import { Portrait } from './Face.tsx';
import { Tick } from './icons.tsx';
import './teachers.css';

/** "Kaun padhaye?": tap a face to choose that teacher and hear them. One is always chosen already. */
export function Teachers({ value, lang, pick, close }: { value: TeacherId; lang: string; pick: (t: TeacherId) => void; close: () => void }) {
  const [caption, setCaption] = useState(''), [talking, setTalking] = useState(false), [silent, setSilent] = useState(false);
  const voice = useRef<Voice | null>(null), turn = useRef(0), first = useRef<HTMLButtonElement>(null);

  /** Shows the teacher's hello, and says it when a tap asked for it. Only the latest tap counts. */
  const hello = useCallback(async (who: TeacherId, aloud: boolean) => {
    const mine = ++turn.current, v = aloud ? new Voice(lang, who) : null;
    voice.current?.close(); voice.current = v;
    v?.unlock();
    setTalking(false); setSilent(false);
    try {
      const { hello: line } = await api.phrases(lang, who);
      if (mine !== turn.current) return;
      setCaption(line.caption);
      await v?.play(line.say, 1, () => setTalking(true));
    } catch { if (mine === turn.current) setSilent(aloud); }
    if (mine === turn.current) setTalking(false);
  }, [lang]);

  const chosen = useRef(value); chosen.current = value;
  useEffect(() => { first.current?.focus(); hello(chosen.current, false); return () => { turn.current++; voice.current?.close(); voice.current = null; }; }, [hello]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) close(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [close]);

  return (
    <div className="teachers">
      <h1>Kaun padhaye?</h1>
      <div className="row" role="group" aria-label="Teachers">
        {TEACHERS.map((t) => {
          const on = t.id === value;
          return (
            <button key={t.id} ref={on ? first : undefined} aria-pressed={on} style={{ background: t.bg }} onClick={() => { pick(t.id); hello(t.id, true); }}>
              <span className="who"><b>{t.name}</b><span>{t.blurb}</span></span>
              <Portrait id={t.id} talking={on && talking} box="-150 -150 300 420" />
              {on && <i><Tick size={26} /></i>}
            </button>
          );
        })}
      </div>
      <div className="foot">
        <div><p className="line" aria-live="polite">{caption}</p><p className="tip">{silent ? 'The sound didn’t play. Tap the face again.' : 'Tap a face to hear them'}</p></div>
        <button className="big" onClick={close}>Done</button>
      </div>
    </div>
  );
}
