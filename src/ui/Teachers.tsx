import { useCallback, useEffect, useRef, useState } from 'react';
import { TEACHERS, type TeacherId } from '../../shared/teachers.ts';
import { langTag, words } from '../lib/words.ts';
import type { Line } from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { Voice } from '../lib/voice.ts';
import { SHUT } from '../lib/lips.ts';
import { Portrait } from './Face.tsx';
import { Tick } from './icons.tsx';
import './teachers.css';

/** "Kaun padhaye?": tap a face to choose that teacher and hear them. One is always chosen already. */
export function Teachers({ value, lang, pick, close }: { value: TeacherId; lang: string; pick: (t: TeacherId) => void; close: () => void }) {
  const [caption, setCaption] = useState(''), [talking, setTalking] = useState(false), [silent, setSilent] = useState(false), t = words(lang);
  const voices = useRef(new Map<TeacherId, { voice: Voice; line: Promise<Line> | null }>()), turn = useRef(0), first = useRef<HTMLButtonElement>(null);

  /** This teacher's hello, with its sound already on the way. What failed is tried again next time. */
  const ready = useCallback((who: TeacherId) => {
    const all = voices.current;
    let v = all.get(who);
    if (!v) all.set(who, v = { voice: new Voice(lang, who), line: null });
    const mine = v;
    mine.line ??= api.hello(lang, who).then((l) => { if (all.get(who) === mine) mine.voice.prepare([l.say]); return l; });
    mine.line.catch(() => { mine.line = null; });
    return mine as { voice: Voice; line: Promise<Line> };
  }, [lang]);

  /** Shows the teacher's hello, and says it when a tap asked for it. Only the latest tap counts. */
  const hello = useCallback(async (who: TeacherId, aloud: boolean) => {
    const mine = ++turn.current;
    voices.current.forEach((v) => v.voice.stop());
    const { voice, line } = ready(who);
    if (aloud) voice.unlock();
    setTalking(false); setSilent(false); setCaption('');
    try {
      const l = await line;
      if (mine !== turn.current) return;
      setCaption(l.caption);
      if (aloud) await voice.play(l.say, 1, () => { if (mine === turn.current) setTalking(true); });
    } catch { if (mine === turn.current) setSilent(aloud); }
    if (mine === turn.current) setTalking(false);
  }, [ready]);
  const mouth = useCallback(() => voices.current.get(chosen.current)?.voice.mouth ?? SHUT, []);

  const chosen = useRef(value); chosen.current = value;
  // All five are made ready at once, so a tap is answered at once.
  useEffect(() => {
    const all = voices.current;
    first.current?.focus(); hello(chosen.current, false); TEACHERS.forEach((x) => ready(x.id));
    return () => { turn.current++; all.forEach((v) => v.voice.close()); all.clear(); };
  }, [hello, ready]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) close(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [close]);

  return (
    <div className="teachers" lang={langTag(lang)}>
      <h1>{t.who}</h1>
      <div className="row" role="group" aria-label={t.who}>
        {TEACHERS.map((x) => {
          const on = x.id === value;
          return (
            <button key={x.id} ref={on ? first : undefined} aria-pressed={on} style={{ background: x.bg }} onClick={() => { pick(x.id); hello(x.id, true); }}>
              <span className="who"><b>{t.named(x.id)}</b><span>{t[x.id]}</span></span>
              <Portrait id={x.id} talking={on && talking} mouth={mouth} box="-150 -150 300 420" />
              {on && <i><Tick size={14} /></i>}
            </button>
          );
        })}
      </div>
      <div className="foot">
        <div><p className="line" aria-live="polite">{caption}</p><p className="tip">{silent ? t.noSound : t.tapFace}</p></div>
        <button className="big" onClick={close}>{t.done}</button>
      </div>
    </div>
  );
}
