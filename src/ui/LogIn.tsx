import { useEffect, useRef, useState } from 'react';
import { enter } from '../lib/account.ts';
import { keepAsk } from '../lib/kept.ts';
import { fill, langTag, words } from '../lib/words.ts';
import { Google } from './icons.tsx';
import type { Ask } from './Start.tsx';
import './sure.css';

/** Asks a guest who has had their free lesson to log in. What they asked for is waiting when they come back. */
export function LogIn({ ask, close }: { ask: Ask; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), yes = useRef<HTMLButtonElement>(null), [busy, setBusy] = useState(false), t = words(ask.lang);
  useEffect(() => { if (!box.current!.open) box.current!.showModal(); yes.current?.focus(); }, []);
  // The same lesson again starts from its own page, so there is nothing to keep.
  const go = async () => { setBusy(true); if (ask.from) return enter(); await keepAsk(ask); enter('#/'); };
  return (
    <dialog ref={box} className="sure log" lang={langTag(ask.lang)} aria-labelledby="log-title" aria-describedby="log-text" onClose={close} onClick={(e) => { if (e.target === box.current) close(); }}>
      <div>
        <h2 id="log-title">{t.nextTitle}</h2>
        <p id="log-text">{fill(t.nextWhy, { name: t.named(ask.teacher) })}</p>
        <div className="choose"><button onClick={close}>{t.notNow}</button><button ref={yes} className="go" disabled={busy} onClick={() => void go()}><Google />{t.google}</button></div>
      </div>
    </dialog>
  );
}
