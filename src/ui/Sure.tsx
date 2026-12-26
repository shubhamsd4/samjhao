import { useEffect, useRef, useState, type ReactNode } from 'react';
import './sure.css';

/** Asks before anything is deleted. It opens on the safe answer. */
export function Sure({ title, children, yes, act, close }: { title: string; children: ReactNode; yes: string; act: () => Promise<void>; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), keep = useRef<HTMLButtonElement>(null), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { if (!box.current!.open) box.current!.showModal(); keep.current?.focus(); }, []);
  const go = () => { setBusy(true); setProblem(''); act().catch(() => { setBusy(false); setProblem('That could not be deleted. Please try again.'); }); };
  return (
    <dialog ref={box} className="sure" role="alertdialog" aria-labelledby="sure-title" aria-describedby="sure-text" onClose={close} onClick={(e) => { if (e.target === box.current) close(); }}>
      <div>
        <h2 id="sure-title">{title}</h2>
        <div id="sure-text">{children}</div>
        {problem && <p className="wrong" role="alert">{problem}</p>}
        <div className="choose"><button ref={keep} onClick={close}>Cancel</button><button className="danger" disabled={busy} onClick={go}>{yes}</button></div>
      </div>
    </dialog>
  );
}
