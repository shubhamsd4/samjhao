import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { lessons, remove, rename, watch, type Shelved } from '../lib/shelf.ts';
import type { Tutor } from '../lib/tutor.ts';
import { ideaState } from '../lib/tutor.ts';
import { api } from '../lib/api.ts';
import type { Known as Fact } from '../lib/student.ts';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { Account } from './Account.tsx';
import { Portrait } from './Face.tsx';
import { Cross, Down, KindIcon, More, Next, Plus, StateIcon } from './icons.tsx';

export interface SideProps { at: 'start' | 'known' | 'lesson'; id: string | null; tutor: Tutor | null; fresh: () => void; about: () => void; open: (l: Shelved) => void; idea: (i: number) => void }
/** Whether the ideas are folded away is kept, so it stays that way in the next lesson too. */
const FOLD = 'samjhao:folded';
const wasFolded = () => { try { return localStorage.getItem(FOLD) === '1'; } catch { return false; } };
const KIND = { pdf: 'PDF', video: 'Video', topic: 'Topic', voice: 'Voice note' };

export const useWide = () => useSyncExternalStore((f) => { const m = matchMedia('(min-width: 1000px)'); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia('(min-width: 1000px)').matches);

export function Side({ at, id, tutor, fresh, about, open, idea, close }: SideProps & { close?: () => void }) {
  const list = useSyncExternalStore(watch, lessons), [editing, setEditing] = useState(''), [folded, setFolded] = useState(wasFolded);
  const fold = () => { setFolded(!folded); try { localStorage.setItem(FOLD, folded ? '' : '1'); } catch { /* Blocked: it lasts until the page is closed. */ } };
  // The open lesson, or else the one they were in last.
  const top = list.find((l) => l.id === id) ?? list[0], rest = list.filter((l) => l !== top), live = !!tutor && top?.id === id;
  return (
    <nav className="side-bar" aria-label="Lessons">
      <div className="brand"><b>Samjhao</b>{close && <button className="dot" aria-label="Close" title="Close" onClick={close}><Cross /></button>}</div>
      <div className="shelf">
        {top && <section className="last" aria-label={live ? 'This lesson' : 'Your last lesson'}>
          {editing === top.id ? <Edit l={top} name={called(top)} done={() => setEditing('')} /> : <>
            <button className="go" title={called(top)} onClick={() => open(top)}>
              <b>{called(top)}</b><Progress l={top} />
              <span><small>{top.done ? 'Finished' : `Idea ${top.n} of ${top.of}`}</small><em>{live || (!top.done && top.n > 1) ? 'Carry on' : top.done ? 'Go again' : 'Start'}<Next /></em></span>
            </button>
            <button className="dot" aria-label={`Rename or remove ${called(top)}`} title="Rename or remove" onClick={() => setEditing(top.id)}><More /></button>
          </>}
          {live && <>
            <button className="fold" aria-expanded={!folded} onClick={fold}>Ideas in this lesson<Down /></button>
            {!folded && <Ideas tutor={tutor!} go={idea} />}
          </>}
        </section>}
        <button className={top ? 'new' : 'new only'} aria-current={at === 'start' ? 'page' : undefined} onClick={fresh}><Plus />New lesson</button>
        {!top && <p>Lessons you start will show up here.</p>}
        {rest.length > 0 && <>
          <h2 id="yours">{live ? 'Other lessons' : 'Earlier lessons'}</h2>
          <ul aria-labelledby="yours">{rest.map((l) => <li key={l.id}>
            {editing === l.id ? <Edit l={l} name={called(l)} done={() => setEditing('')} /> : (
              <div className="entry">
                <button className="go" title={called(l)} onClick={() => open(l)}><i><KindIcon of={l.kind} /></i><span><b>{called(l)}</b><small>{l.done ? 'Finished' : `Idea ${l.n} of ${l.of}`}<span className="sr">, {KIND[l.kind]}</span></small></span></button>
                <button className="dot" aria-label={`Rename or remove ${called(l)}`} title="Rename or remove" onClick={() => setEditing(l.id)}><More /></button>
              </div>
            )}
          </li>)}</ul>
        </>}
      </div>
      <Remembers at={at} who={top?.teacher} about={about} />
      <Account making={!!tutor && !id} />
    </nav>
  );
}

const called = (l: Shelved) => l.name ?? l.title;
/** Lessons from before there was a choice have no teacher. */
const Mini = ({ id }: { id: TeacherId }) => <i className="mini" style={{ background: teacher(id).bg }}><Portrait id={teacher(id).id} box="-150 -140 300 300" /></i>;
/** One piece for each idea: behind them, the one they are at, still to come. The words next to it say the same. */
const Progress = ({ l }: { l: Shelved }) => <span className="ideas-bar" aria-hidden>{Array.from({ length: Math.min(l.of, 24) }, (_, i) => <i key={i} className={l.done || i < l.n - 1 ? 'past' : i === l.n - 1 ? 'here' : ''} />)}</span>;

/** What the teacher remembers is in sight, with the newest thing as an example, and one tap from being changed. */
function Remembers({ at, who, about }: { at: SideProps['at']; who?: TeacherId; about: () => void }) {
  const [facts, setFacts] = useState<Fact[] | null>(null), me = who ?? teacher(localStorage.getItem('samjhao:teacher') ?? '').id;
  useEffect(() => {
    let on = true;
    // Without an answer the way to the page still works.
    const load = () => { api.known().then((k) => { if (on) setFacts(k.facts ?? null); }, () => {}); };
    load(); addEventListener('samjhao:facts', load);
    return () => { on = false; removeEventListener('samjhao:facts', load); };
  }, []);
  const newest = facts?.reduce<Fact | null>((a, f) => (!a || f.at > a.at ? f : a), null);
  return (
    <button className="about" aria-current={at === 'known' ? 'page' : undefined} onClick={about}>
      <Mini id={me} /><span><b>What I know about you</b><small>{newest ? newest.fact : facts ? 'Nothing yet. Tell me something.' : 'See, change or delete it'}</small></span>{!!facts?.length && <em aria-label={`${facts.length} ${facts.length === 1 ? 'thing' : 'things'}`}>{facts.length}</em>}
    </button>
  );
}

function Edit({ l, name, done }: { l: Shelved; name: string; done: () => void }) {
  const [text, setText] = useState(name), [asking, setAsking] = useState(false), keep = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (asking) keep.current?.focus(); }, [asking]);
  if (asking) return (
    <div className="edit" role="group" aria-label={`Remove ${name}?`} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); done(); } }}>
      <p>Remove “{name}” from this list? The lesson isn’t deleted, so its link still works.</p>
      <div><button className="danger" onClick={() => { remove(l.id); done(); }}>Remove</button><button ref={keep} onClick={done}>Keep it</button></div>
    </div>
  );
  return (
    <form className="edit" onSubmit={(e) => { e.preventDefault(); rename(l.id, text); done(); }} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); done(); } }}>
      <input autoFocus aria-label="Name of this lesson" maxLength={80} value={text} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} />
      <div><button type="submit">Save</button><button type="button" onClick={done}>Cancel</button><button type="button" className="danger" onClick={() => setAsking(true)}>Remove</button></div>
    </form>
  );
}

const SAY = { now: 'You are here', done: 'Finished', known: 'You knew this', again: 'Worth another look', skipped: 'Skipped', coming: 'Not started' };
/** The ideas of the open lesson. Choosing one goes there, as asking for it would. */
function Ideas({ tutor, go }: { tutor: Tutor; go: (i: number) => void }) {
  const s = useSyncExternalStore(tutor.subscribe, tutor.snapshot);
  if (!s.lesson) return null;
  return (
    <ol className="path" aria-label="Ideas in this lesson">{s.lesson.steps.map((x, i) => {
      if (!x || x.state === 'dropped') return null;
      const st = ideaState(s, i);
      return <li key={x.id}><button className={st} aria-current={st === 'now' ? 'step' : undefined} disabled={s.building || st === 'known'} onClick={() => go(i)}><StateIcon of={st} /><span>{x.idea}<small className={st === 'done' || st === 'coming' ? 'sr' : ''}>{SAY[st]}</small></span></button></li>;
    })}</ol>
  );
}

/** The same side bar over a lesson or on a small screen. The browser keeps focus inside it and Escape closes it. */
export function Drawer({ open, close, side }: { open: boolean; close: () => void; side: SideProps }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={box} className="drawer" aria-label="Lessons" onClose={close} onClick={(e) => { if (e.target === box.current) close(); }}>{open && <Side {...side} close={close} />}</dialog>;
}
