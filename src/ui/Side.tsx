import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { lessons, remove, rename, watch, type Shelved } from '../lib/shelf.ts';
import type { Tutor } from '../lib/tutor.ts';
import { ideaState } from '../lib/tutor.ts';
import { Cross, Down, More, Plus, StateIcon } from './icons.tsx';

export interface SideProps { at: 'start' | 'known' | 'lesson'; id: string | null; tutor: Tutor | null; fresh: () => void; about: () => void; open: (l: Shelved) => void; idea: (i: number) => void }
/** Whether the ideas are folded away is kept, so it stays that way in the next lesson too. */
const FOLD = 'samjhao:folded';
const wasFolded = () => { try { return localStorage.getItem(FOLD) === '1'; } catch { return false; } };
const KIND = { pdf: 'PDF', video: 'Video', topic: 'Topic', voice: 'Voice note' };

export const useWide = () => useSyncExternalStore((f) => { const m = matchMedia('(min-width: 1000px)'); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia('(min-width: 1000px)').matches);

export function Side({ at, id, tutor, fresh, about, open, idea, close }: SideProps & { close?: () => void }) {
  const list = useSyncExternalStore(watch, lessons), [editing, setEditing] = useState(''), [folded, setFolded] = useState(wasFolded);
  const fold = () => { setFolded(!folded); try { localStorage.setItem(FOLD, folded ? '' : '1'); } catch { /* Blocked: it lasts until the page is closed. */ } };
  return (
    <nav className="side-bar" aria-label="Lessons">
      <div className="brand"><b>Samjhao</b>{close && <button className="dot" aria-label="Close" title="Close" onClick={close}><Cross /></button>}</div>
      <button className="new" aria-current={at === 'start' ? 'page' : undefined} onClick={fresh}><Plus />New lesson</button>
      <h2 id="yours">Your lessons</h2>
      <div className="shelf">
        {list.length === 0 ? <p>Lessons you start will show up here.</p> : (
          <ul aria-labelledby="yours">{list.map((l) => {
            const here = l.id === id, name = l.name ?? l.title;
            return (
              <li key={l.id}>
                {editing === l.id ? <Edit l={l} name={name} done={() => setEditing('')} /> : (
                  <div className={here ? 'entry here' : 'entry'}>
                    <button className="go" aria-current={here ? 'page' : undefined} title={name} onClick={() => open(l)}><b>{name}</b><small>{KIND[l.kind]}, {l.done ? 'finished' : `${l.n} of ${l.of}`}</small></button>
                    {here && tutor && <button className="dot fold" aria-expanded={!folded} aria-label={`Ideas in ${name}`} title={folded ? 'Show ideas' : 'Hide ideas'} onClick={fold}><Down /></button>}
                    <button className="dot" aria-label={`Rename or remove ${name}`} title="Rename or remove" onClick={() => setEditing(l.id)}><More /></button>
                  </div>
                )}
                {here && tutor && !folded && <Ideas tutor={tutor} go={idea} />}
              </li>
            );
          })}</ul>
        )}
      </div>
      <button className="about" aria-current={at === 'known' ? 'page' : undefined} onClick={about}>What I know about you</button>
      <p className="where">Lessons are remembered in this browser only.</p>
    </nav>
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
