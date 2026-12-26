import { useEffect, useRef, useState } from 'react';
import { enter } from '../lib/account.ts';
import { keepAsk } from '../lib/kept.ts';
import { fill, langTag, words } from '../lib/words.ts';
import { teacher } from '../../shared/teachers.ts';
import { Google } from './icons.tsx';
import type { Ask } from './Start.tsx';
import './sure.css';

/** A guest who has had their free lesson logs in to go on. There is no way around it. What they asked for is waiting when they come back. */
export function LogIn({ ask, problem }: { ask: Ask | null; problem: string }) {
  const box = useRef<HTMLDialogElement>(null), yes = useRef<HTMLButtonElement>(null), [busy, setBusy] = useState(false), lang = ask?.lang ?? localStorage.getItem('samjhao:lang') ?? 'hinglish', t = words(lang);
  const name = t.named(ask?.teacher ?? teacher(localStorage.getItem('samjhao:teacher') ?? undefined).id);
  const show = () => { const d = box.current; if (d && !d.open) { d.showModal(); yes.current?.focus(); } };
  useEffect(show, []);
  // The same lesson again starts from its own page, so there is nothing to keep.
  const go = async () => { setBusy(true); if (!ask || ask.from) return enter(); await keepAsk(ask); enter('#/'); };
  return (
    <dialog ref={box} className="sure log" lang={langTag(lang)} aria-labelledby="log-title" aria-describedby="log-text" onCancel={(e) => e.preventDefault()} onClose={show}>
      <div>
        <h2 id="log-title">{t.nextTitle}</h2>
        <p id="log-text">{ask ? fill(t.nextWhy, { name }) : t.remember}</p>
        {problem && <p role="alert">{problem}</p>}
        <div className="choose"><button ref={yes} className="go" disabled={busy} onClick={() => void go()}><Google />{t.google}</button></div>
      </div>
    </dialog>
  );
}
