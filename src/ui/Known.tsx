import { useEffect, useRef, useState, type ReactNode } from 'react';
import { removeAccount, useAccount } from '../lib/account.ts';
import { api } from '../lib/api.ts';
import type { Known as Fact } from '../lib/student.ts';
import type { Note as Kept } from '../../shared/student.ts';
import { MOST_WORDS, type FactType } from '../../shared/student.ts';
import { Cross, Pencil, Plus } from './icons.tsx';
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

/** Words about the learner, written by the learner. `send` keeps them, and says so by not failing. */
function Write({ start = '', label, hint, yes, ready = true, send, close, children }: { start?: string; label: string; hint?: string; yes: string; ready?: boolean; send: (words: string) => Promise<void>; close: () => void; children?: ReactNode }) {
  const [words, setWords] = useState(start), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false), box = useRef<HTMLTextAreaElement>(null), can = !busy && ready && !!words.trim();
  useEffect(() => { const b = box.current!; b.focus(); b.setSelectionRange(b.value.length, b.value.length); }, []);
  useEffect(() => { const b = box.current!; b.style.height = 'auto'; b.style.height = `${b.scrollHeight + 2}px`; }, [words]);
  const save = () => {
    if (!can) return;
    if (start && words.trim() === start) return close();
    setBusy(true); setProblem('');
    send(words).catch((e: Error) => { setBusy(false); setProblem(e instanceof TypeError ? 'That could not be saved. Please try again.' : e.message); box.current?.focus(); });
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} onKeyDown={(e) => { if (e.nativeEvent.isComposing) return; if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.target === box.current) { e.preventDefault(); save(); } }}>
      <textarea ref={box} rows={1} maxLength={MOST_WORDS} aria-label={label} placeholder={hint} aria-invalid={!!problem} aria-describedby={problem ? 'write-wrong' : undefined} value={words} onChange={(e) => { setWords(e.target.value); setProblem(''); }} />
      {children}
      {problem && <p className="wrong" id="write-wrong" role="alert">{problem}</p>}
      <div className="choose"><button className="save" disabled={!can}>{yes}</button><button type="button" onClick={close}>Cancel</button></div>
    </form>
  );
}

const HINTS: Record<FactType, string> = { interest: 'I love chess', learning: 'Show me an example first', goal: 'I want to clear JEE', plan: 'Maths test', life: 'I’m in class 10' };
const ORDER: FactType[] = ['interest', 'learning', 'goal', 'plan', 'life'];
const dated = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
/** Calendar days from today, whatever the clock does in between. */
const daysTo = (d: string) => { const [y, m, n] = d.split('-').map(Number), t = new Date(); return Math.round((Date.UTC(y, m - 1, n) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 86_400_000); };
/** Something new the learner wants their teacher to know. */
function Tell({ done, close }: { done: () => Promise<void>; close: () => void }) {
  const [type, setType] = useState<FactType>('interest'), [on, setOn] = useState(''), year = new Date(); year.setDate(year.getDate() + 365);
  return (
    <Write label="What should your teacher know?" hint={HINTS[type]} yes="Add" ready={type !== 'plan' || !!on} send={(words) => api.tell(type, words, type === 'plan' ? daysTo(on) : undefined).then(done)} close={close}>
      <fieldset><legend>What is it about?</legend>{ORDER.map((t) => <label key={t}><input type="radio" name="about" checked={type === t} onChange={() => setType(t)} /><span>{KINDS.find(([k]) => k === t)![1]}</span></label>)}</fieldset>
      {type === 'plan' && <label className="when">Which day? <input type="date" required min={dated(new Date())} max={dated(year)} value={on} onChange={(e) => setOn(e.target.value)} /></label>}
    </Write>
  );
}

type Note = Omit<Kept, 'used'>;
/** Everything the teacher remembers about this learner, in plain sight. They can add to it, and put right or delete each thing. */
export function Known() {
  const [facts, setFacts] = useState<Fact[] | null>(null), [problem, setProblem] = useState(''), [notes, setNotes] = useState<Note[]>([]), [asking, setAsking] = useState<Fact | Note | 'all' | 'account' | null>(null), [open, setOpen] = useState<number | 'new' | null>(null), [said, setSaid] = useState('');
  const { user } = useAccount();
  const head = useRef<HTMLHeadingElement>(null), main = useRef<HTMLElement>(null);
  const load = () => { setProblem(''); api.known().then((k) => { setFacts(k.facts); setNotes(k.notes); }, () => setProblem('This can’t be shown right now. Check that the tutor is running.')); };
  useEffect(load, [user?.id]);
  // The side bar shows how much there is.
  useEffect(() => { if (facts) dispatchEvent(new Event('samjhao:facts')); }, [facts, notes]);
  const gone = (what: string) => { setAsking(null); setSaid(what); requestAnimationFrame(() => head.current?.focus()); };
  const shut = (id: number | 'new') => { setOpen(null); requestAnimationFrame(() => main.current?.querySelector<HTMLElement>(`[data-edit="${id}"]`)?.focus()); };
  return (
    <div className="start known">
      <main ref={main}>
        <h1 ref={head} tabIndex={-1}>What I know about you</h1>
        <p className="lead">Your teacher remembers what you tell them, and what has helped you in lessons, to teach you in the way that suits you. You can also say “forget that” in a lesson.</p>
        {problem && <p className="wrong" role="alert">{problem} {!facts && <button className="plain" onClick={load}>Try again</button>}</p>}
        <p className="sr" aria-live="polite">{said}</p>
        {facts && (open === 'new'
          ? <div className="tell"><Tell close={() => shut('new')} done={async () => { const k = await api.known().catch(() => null); if (k) setFacts(k.facts); else load(); setSaid('Added.'); shut('new'); }} /></div>
          : <button className="add" data-edit="new" onClick={() => { setSaid(''); setOpen('new'); }}><Plus />Add something</button>)}
        {facts?.length === 0 && !notes.length && <p className="empty">Nothing yet. As you talk in lessons, what helps your teacher will show up here. You can also add it yourself.</p>}
        {KINDS.map(([type, name]) => {
          const mine = facts?.filter((f) => f.type === type) ?? [];
          return mine.length > 0 && (
            <section key={type} aria-labelledby={`k-${type}`}>
              <h2 id={`k-${type}`}>{name}</h2>
              <ul>{mine.map((f) => (
                <li key={f.id}>{open === f.id
                  ? <Write start={f.fact} label="What your teacher remembers" yes="Save" close={() => shut(f.id)} send={(w) => api.rewrite(f.id, w).then((words) => { setFacts((all) => all!.map((x) => (x.id === f.id ? { ...x, fact: words, at: Date.now(), edited: true, noticed: false } : x))); setSaid('Saved.'); shut(f.id); })} />
                  : <><div><p>{f.fact}</p><small>{f.about ? `Around ${day(f.about)}` : f.noticed ? `Seen in your lessons, last on ${day(f.at)}` : f.edited ? `You wrote this on ${day(f.at)}` : `You said this on ${day(f.at)}`}</small></div>
                    <button className="dot" data-edit={f.id} aria-label={`Edit: ${f.fact}`} title="Edit" onClick={() => { setSaid(''); setOpen(f.id); }}><Pencil /></button>
                    <button className="dot bin" aria-label={`Delete: ${f.fact}`} title="Delete" onClick={() => { setSaid(''); setAsking(f); }}><Cross /></button></>}</li>
              ))}</ul>
            </section>
          );
        })}
        {notes.length > 0 && (
          <section aria-labelledby="k-lessons">
            <h2 id="k-lessons">Your lessons</h2>
            <ul>{notes.map((n) => (
              <li key={n.lesson} className="lesson"><div><p>{n.title}</p><small>{day(n.at)}</small>
                <dl>{([['Covered', n.covered], ['Got mixed up', n.mixed], ['What helped', n.helped]] as const).map(([k, v]) => v && <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
                <button className="dot bin" aria-label={`Delete the note about: ${n.title}`} title="Delete" onClick={() => { setSaid(''); setAsking(n); }}><Cross /></button></li>
            ))}</ul>
          </section>
        )}
        {facts && <button className="all" onClick={() => { setSaid(''); setAsking('all'); }}>Delete everything</button>}
        {user && <button className="all" onClick={() => { setSaid(''); setAsking('account'); }}>Delete my account</button>}
        {asking === 'account' && <Sure title="Delete your account?" yes="Delete my account" close={() => setAsking(null)} act={removeAccount}><p>Your account, your list of lessons and all your teacher knows about you will be deleted. This can’t be undone.</p></Sure>}
        {asking === 'all' && <Sure title="Delete everything?" yes="Delete everything" close={() => setAsking(null)} act={() => api.forgetAll().then(() => { setFacts([]); setNotes([]); setOpen(null); gone('Everything is deleted.'); })}><p>Your teacher will forget all they know about you, and how your lessons went. This can’t be undone. Your lessons stay in the list.</p></Sure>}
        {asking && typeof asking === 'object' && 'lesson' in asking && <Sure title="Delete this note?" yes="Delete" close={() => setAsking(null)} act={() => api.forgetNote(asking.lesson).then(() => { setNotes((all) => all.filter((x) => x.lesson !== asking.lesson)); gone('Deleted.'); })}><p className="quote">{asking.title}</p><p>Your teacher will forget how this lesson went. The lesson itself stays in your list.</p></Sure>}
        {asking && typeof asking === 'object' && 'fact' in asking && <Sure title="Delete this?" yes="Delete" close={() => setAsking(null)} act={() => api.forget(asking.id).then(() => { setFacts((all) => all!.filter((x) => x.id !== asking.id)); gone('Deleted.'); })}><p className="quote">{asking.fact}</p><p>Your teacher will forget it. This can’t be undone.</p></Sure>}
      </main>
    </div>
  );
}
