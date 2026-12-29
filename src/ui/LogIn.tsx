import { useEffect, useRef, useState } from 'react';
import { enter } from '../lib/account.ts';
import { keepAsk } from '../lib/kept.ts';
import { fill, langTag, words } from '../lib/words.ts';
import { teacher } from '../../shared/teachers.ts';
import { Close, Google } from './icons.tsx';
import type { Ask } from './Start.tsx';
import './sure.css';

/** A guest who begins another lesson is asked to log in. However they close this, the lesson begins without. After logging in, what they asked for is waiting. */
export function LogIn({ ask, problem, close }: { ask: Ask | null; problem: string; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), yes = useRef<HTMLButtonElement>(null), [busy, setBusy] = useState(false), lang = ask?.lang ?? localStorage.getItem('samjhao:lang') ?? 'hinglish', t = words(lang);
  const name = t.named(ask?.teacher ?? teacher(localStorage.getItem('samjhao:teacher') ?? undefined).id);
  useEffect(() => { const d = box.current; if (d && !d.open) { d.showModal(); yes.current?.focus(); } }, []);
  // Closed by the browser itself, so that the cursor goes back to where it was.
  const shut = () => box.current?.close();
  // The same lesson again starts from its own page, so there is nothing to keep.
  const go = async () => { setBusy(true); if (!ask || ask.from) return enter(); await keepAsk(ask); enter('#/'); };
  return (
    <dialog ref={box} className="sure log" lang={langTag(lang)} aria-labelledby="log-title" aria-describedby="log-text" onClose={close} onClick={(e) => { if (e.target === box.current) shut(); }}>
      <div>
        <button className="shut" aria-label="Close" title="Close" onClick={shut}><Close /></button>
        <h2 id="log-title">{t.nextTitle}</h2>
        <p id="log-text">{ask ? fill(t.nextWhy, { name }) : t.remember}</p>
        {problem && <p role="alert">{problem}</p>}
        <div className="choose"><button onClick={shut}>{t.carryOn}</button><button ref={yes} className="go" disabled={busy} onClick={() => void go()}><Google />{t.google}</button></div>
      </div>
    </dialog>
  );
}
