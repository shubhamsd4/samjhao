import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../lib/api.ts';
import type { Known as Fact } from '../lib/student.ts';
import { MOST_WORDS, type FactType } from '../../shared/student.ts';
import { Cross, Pencil } from './icons.tsx';
import './known.css';

const KINDS: [FactType, string][] = [['goal', 'Why you are learning'], ['interest', 'What you enjoy'], ['learning', 'How you like to learn'], ['plan', 'Coming up'], ['life', 'About you']];
const day = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });

/** Asks before anything is deleted. It opens on the safe answer. */
function Sure({ title, children, yes, act, close }: { title: string; children: ReactNode; yes: string; act: () => Promise<void>; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), keep = useRef<HTMLButtonElement>(null), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { if (!box.current!.open) box.current!.showModal(); keep.current?.focus(); }, []);
  const go = () => { setBusy(true); setProblem(''); act().catch(() => { setBusy(false); setProblem('That could not be deleted. Please try again.'); }); };
  return (
    <dialog ref={box} className="sure" role="alertdialog" aria-labelledby="sure-title" aria-describedby="sure-text" onClose={close} onClick={(e) => { if (e.target === box.current) close(); }}>
      <div>
        <h2 id="sure-title">{title}</h2>
        <div id="sure-text">{children}</div>
        {problem && <p className="wrong" role="alert">{problem}</p>}
        <div className="choose"><button ref={keep} onClick={close}>Keep it</button><button className="danger" disabled={busy} onClick={go}>{yes}</button></div>
      </div>
    </dialog>
  );
}

/** One fact, being put right by the learner. */
function Rewrite({ fact, done, close }: { fact: Fact; done: (words: string) => void; close: () => void }) {
  const [words, setWords] = useState(fact.fact), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false), box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const b = box.current!; b.focus(); b.setSelectionRange(b.value.length, b.value.length); }, []);
  useEffect(() => { const b = box.current!; b.style.height = 'auto'; b.style.height = `${b.scrollHeight + 2}px`; }, [words]);
  const save = () => {
    if (busy || !words.trim()) return;
    if (words.trim() === fact.fact) return close();
    setBusy(true); setProblem('');
    api.rewrite(fact.id, words).then(done, (e: Error) => { setBusy(false); setProblem(e instanceof TypeError ? 'That could not be saved. Please try again.' : e.message); });
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} onKeyDown={(e) => { if (e.nativeEvent.isComposing) return; if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.target === box.current) { e.preventDefault(); save(); } }}>
      <textarea ref={box} rows={1} maxLength={MOST_WORDS} aria-label="What your teacher remembers" aria-invalid={!!problem} aria-describedby={problem ? 'rewrite-wrong' : undefined} value={words} onChange={(e) => { setWords(e.target.value); setProblem(''); }} />
      {problem && <p className="wrong" id="rewrite-wrong" role="alert">{problem}</p>}
      <div className="choose"><button className="save" disabled={busy || !words.trim()}>Save</button><button type="button" onClick={close}>Cancel</button></div>
    </form>
  );
}

/** Everything the teacher remembers about this learner, in plain sight. Each thing can be put right or deleted. */
export function Known() {
  const [facts, setFacts] = useState<Fact[] | null>(null), [problem, setProblem] = useState(''), [asking, setAsking] = useState<Fact | 'all' | null>(null), [open, setOpen] = useState<number | null>(null), [said, setSaid] = useState('');
  const head = useRef<HTMLHeadingElement>(null), main = useRef<HTMLElement>(null);
  const load = () => { setProblem(''); api.known().then((k) => setFacts(k.facts), () => setProblem('This can’t be shown right now. Check that the tutor is running.')); };
  useEffect(load, []);
  const gone = (what: string) => { setAsking(null); setSaid(what); requestAnimationFrame(() => head.current?.focus()); };
  const shut = (id: number) => { setOpen(null); requestAnimationFrame(() => main.current?.querySelector<HTMLElement>(`[data-edit="${id}"]`)?.focus()); };
  return (
    <div className="start known">
      <main ref={main}>
        <h1 ref={head} tabIndex={-1}>What I know about you</h1>
        <p className="lead">Your teacher remembers what you tell them, to teach you in the way that suits you. You can also say “forget that” in a lesson.</p>
        {problem && <p className="wrong" role="alert">{problem} {!facts && <button className="plain" onClick={load}>Try again</button>}</p>}
        <p className="sr" aria-live="polite">{said}</p>
        {facts?.length === 0 && <p className="empty">Nothing yet. As you talk in lessons, what helps your teacher will show up here.</p>}
        {KINDS.map(([type, name]) => {
          const mine = facts?.filter((f) => f.type === type) ?? [];
          return mine.length > 0 && (
            <section key={type} aria-labelledby={`k-${type}`}>
              <h2 id={`k-${type}`}>{name}</h2>
              <ul>{mine.map((f) => (
                <li key={f.id}>{open === f.id
                  ? <Rewrite fact={f} close={() => shut(f.id)} done={(words) => { setFacts((all) => all!.map((x) => (x.id === f.id ? { ...x, fact: words, at: Date.now(), edited: true } : x))); setSaid('Saved.'); shut(f.id); }} />
                  : <><div><p>{f.fact}</p><small>{f.about ? `Around ${day(f.about)}` : f.edited ? `You wrote this on ${day(f.at)}` : `You said this on ${day(f.at)}`}</small></div>
                    <button className="dot" data-edit={f.id} aria-label={`Edit: ${f.fact}`} title="Edit" onClick={() => { setSaid(''); setOpen(f.id); }}><Pencil /></button>
                    <button className="dot bin" aria-label={`Delete: ${f.fact}`} title="Delete" onClick={() => { setSaid(''); setAsking(f); }}><Cross /></button></>}</li>
              ))}</ul>
            </section>
          );
        })}
        {facts && <button className="all" onClick={() => { setSaid(''); setAsking('all'); }}>Delete everything</button>}
        {asking === 'all' && <Sure title="Delete everything?" yes="Delete everything" close={() => setAsking(null)} act={() => api.forgetAll().then(() => { setFacts([]); setOpen(null); gone('Everything is deleted.'); })}><p>Your teacher will forget all they know about you, and how your lessons went. This can’t be undone. Your lessons stay in the list.</p></Sure>}
        {asking && asking !== 'all' && <Sure title="Delete this?" yes="Delete" close={() => setAsking(null)} act={() => api.forget(asking.id).then(() => { setFacts((all) => all!.filter((x) => x.id !== asking.id)); gone('Deleted.'); })}><p className="quote">{asking.fact}</p><p>Your teacher will forget it. This can’t be undone.</p></Sure>}
      </main>
    </div>
  );
}
