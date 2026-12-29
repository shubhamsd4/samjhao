import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { lessons, placeOf, remove, rename, watch, type Shelved } from '../lib/shelf.ts';
import type { Tutor } from '../lib/tutor.ts';
import { ideaState, wentState, type IdeaState } from '../lib/tutor.ts';
import type { Step } from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import type { Known as Fact } from '../lib/student.ts';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { Account } from './Account.tsx';
import { Portrait } from './Face.tsx';
import { useHost } from './Room.tsx';
import { EVERY } from '../../shared/lessons.ts';
import { Bin, Cross, Down, Grid, KindIcon, More, Next, Pencil, Plus, StateIcon } from './icons.tsx';
import { Sure } from './Sure.tsx';

export interface SideProps { at: 'start' | 'known' | 'lesson' | 'lessons'; id: string | null; tutor: Tutor | null; /** They are reading or watching by themselves right now. */ reading?: boolean; fresh: () => void; /** To the page with all the ready lessons. */ all: () => void; about: () => void; /** At the idea they chose, or else where they stopped. */ open: (l: Shelved, idea?: number) => void; idea: (i: number) => void }
/** Whether the ideas are folded away is kept, so it stays that way in the next lesson too. */
const FOLD = 'samjhao:folded';
const wasFolded = () => { try { return localStorage.getItem(FOLD) === '1'; } catch { return false; } };
const KIND = { pdf: 'PDF', video: 'Video', topic: 'Topic', voice: 'Voice note' };

export const useWide = () => useSyncExternalStore((f) => { const m = matchMedia('(min-width: 1000px)'); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia('(min-width: 1000px)').matches);

export function Side({ at, id, tutor, reading, fresh, all, about, open, idea, close }: SideProps & { close?: () => void }) {
  const list = useSyncExternalStore(watch, lessons), [naming, setNaming] = useState(''), [going, setGoing] = useState<Shelved | null>(null), bar = useRef<HTMLElement>(null), [folded, setFolded] = useState(wasFolded), [shown, setShown] = useState<string[]>([]);
  const peek = (id: string) => setShown(shown.includes(id) ? shown.filter((x) => x !== id) : [...shown, id]);
  const fold = () => { setFolded(!folded); try { localStorage.setItem(FOLD, folded ? '' : '1'); } catch { /* Blocked: it lasts until the page is closed. */ } };
  // The open lesson, or else the one they were in last.
  const top = list.find((l) => l.id === id) ?? list[0], rest = list.filter((l) => l !== top), live = (!!tutor || !!reading) && !!top && top.id === id;
  // The keyboard goes back to the button the menu came from.
  const back = (id: string) => requestAnimationFrame(() => bar.current?.querySelector<HTMLElement>(`[data-of="${id}"]`)?.focus());
  const named = (l: Shelved) => <Rename l={l} done={(byKey) => { setNaming(''); if (byKey) back(l.id); }} />;
  const options = (l: Shelved) => <Options l={l} rename={() => setNaming(l.id)} drop={() => setGoing(l)} />;
  return (
    <nav className="side-bar" aria-label="Lessons" ref={bar}>
      <div className="brand"><button className="name" aria-label="Samjhao, home page" onClick={fresh}>Samjhao</button>{close && <button className="dot" aria-label="Close" title="Close" onClick={close}><Cross /></button>}</div>
      <div className="shelf">
        {top && <section className="last" aria-label={live ? 'This lesson' : 'Your last lesson'}>
          {naming === top.id ? <div className="go">{named(top)}<Progress l={top} /><span><small>{place(top)}</small></span></div> : <>
            <button className="go" title={called(top)} onClick={() => open(top)}>
              <b>{called(top)}</b><Progress l={top} />
              <span><small>{place(top)}</small><em>{live || (!top.done && top.n > 1) ? 'Carry on' : top.done ? 'Go again' : 'Start'}<Next /></em></span>
            </button>
            {options(top)}
          </>}
          {live && tutor && <>
            <button className="fold" aria-expanded={!folded} onClick={fold}>Ideas in this lesson<Down /></button>
            {!folded && <Ideas tutor={tutor} go={idea} />}
          </>}
          {!live && !top.self && top.of > 1 && <>
            <button className="fold" aria-expanded={shown.includes(top.id)} onClick={() => peek(top.id)}>All {top.of} ideas<Down /></button>
            {shown.includes(top.id) && <Kept l={top} go={(i) => open(top, i)} />}
          </>}
        </section>}
        <button className={top ? 'new' : 'new only'} aria-current={at === 'start' ? 'page' : undefined} onClick={fresh}><Plus />New lesson</button>
        <button className="to-all" aria-current={at === 'lessons' ? 'page' : undefined} onClick={all}><Grid />All lessons<span>{EVERY.length}</span></button>
        {!top && <p>Lessons you start will show up here.</p>}
        {rest.length > 0 && <>
          <h2 id="yours">{live ? 'Other lessons' : 'Earlier lessons'}</h2>
          <ul aria-labelledby="yours">{rest.map((l) => <li key={l.id}>
            <div className="entry">
              {naming === l.id ? <div className="go"><i><KindIcon of={l.kind} /></i>{named(l)}</div> : <>
                <button className="go" title={called(l)} onClick={() => open(l)}><i><KindIcon of={l.kind} /></i><span><b>{called(l)}</b><small>{place(l)}<span className="sr">, {KIND[l.kind]}</span></small></span></button>
                {!l.self && l.of > 1 && <button className="dot peek" aria-expanded={shown.includes(l.id)} aria-label={`All ${l.of} ideas in ${called(l)}`} title={`All ${l.of} ideas`} onClick={() => peek(l.id)}><Down /></button>}
                {options(l)}
              </>}
            </div>
            {!l.self && shown.includes(l.id) && <Kept l={l} go={(i) => open(l, i)} />}
          </li>)}</ul>
        </>}
      </div>
      <Remembers at={at} about={about} />
      <Account making={!!tutor && !id} />
      {going && <Sure title="Delete this lesson?" yes="Delete" close={() => { back(going.id); setGoing(null); }} act={async () => { remove(going.id); setGoing(null); }}><p className="quote">{called(going)}</p><p>It goes from your list. Anyone who has its link can still open it.</p></Sure>}
    </nav>
  );
}

const called = (l: Shelved) => l.name ?? l.title;
const place = (l: Shelved) => (l.self ? (l.of ? `${l.kind === 'video' ? 'Minute' : 'Page'} ${l.n} of ${l.of}` : l.kind === 'video' ? 'Watch it yourself' : 'Read it yourself') : l.done ? 'Finished' : `Idea ${l.n} of ${l.of}`);
/** Lessons from before there was a choice have no teacher. */
const Mini = ({ id }: { id: TeacherId }) => <i className="mini" style={{ background: teacher(id).bg }}><Portrait id={teacher(id).id} box="-150 -140 300 300" /></i>;
/** One piece for each idea: behind them, the one they are at, still to come. The words next to it say the same. */
const Progress = ({ l }: { l: Shelved }) => <span className="ideas-bar" aria-hidden>{Array.from({ length: Math.min(l.of, 24) }, (_, i) => <i key={i} className={l.done || i < l.n - 1 ? 'past' : i === l.n - 1 ? 'here' : ''} />)}</span>;

/** What the teacher remembers is in sight, with the newest thing as an example, and one tap from being changed. */
function Remembers({ at, about }: { at: SideProps['at']; about: () => void }) {
  const [facts, setFacts] = useState<Fact[] | null>(null), me = useHost();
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

/** The three dots: a small menu next to them. The browser closes it on Escape, on a tap elsewhere and when another one opens. */
function Options({ l, rename, drop }: { l: Shelved; rename: () => void; drop: () => void }) {
  const id = useId(), button = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null);
  const hide = () => menu.current?.hidePopover();
  useEffect(() => () => removeEventListener('scroll', hide, true), []);
  const at = () => {
    const b = button.current!.getBoundingClientRect(), m = menu.current!, low = b.bottom + 4 + m.offsetHeight > innerHeight - 8;
    m.style.left = `${Math.max(8, Math.min(b.left, innerWidth - m.offsetWidth - 8))}px`; m.style.top = `${low ? b.top - m.offsetHeight - 4 : b.bottom + 4}px`;
  };
  const keys = (e: React.KeyboardEvent) => {
    const all = [...menu.current!.querySelectorAll<HTMLElement>('button')], i = all.indexOf(document.activeElement as HTMLElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); all[(to + all.length) % all.length].focus(); } else if (e.key === 'Tab') hide();
  };
  return (
    <>
      <button ref={button} className="dot" data-of={l.id} popoverTarget={id} aria-haspopup="menu" aria-label={`Options for ${called(l)}`}><More /></button>
      <div ref={menu} id={id} popover="auto" role="menu" aria-label={`Options for ${called(l)}`} className="options-menu" onKeyDown={keys} onToggle={(e) => { if (e.newState === 'open') { at(); menu.current!.querySelector('button')!.focus({ preventScroll: true }); addEventListener('scroll', hide, true); } else removeEventListener('scroll', hide, true); }}>
        <button role="menuitem" onClick={() => { hide(); rename(); }}><Pencil />Rename</button>
        <button role="menuitem" className="danger" onClick={() => { hide(); drop(); }}><Bin />Delete</button>
      </div>
    </>
  );
}
/** The name is changed where it stands. Enter or a tap elsewhere keeps it, Escape leaves it as it was. */
function Rename({ l, done }: { l: Shelved; done: (byKey?: boolean) => void }) {
  const [text, setText] = useState(called(l)), over = useRef(false);
  const end = (keep: boolean, byKey = false) => { if (over.current) return; over.current = true; if (keep && text.trim() && text.trim() !== called(l)) rename(l.id, text); done(byKey); };
  return <input className="rename" autoFocus aria-label="Name of this lesson" maxLength={80} value={text} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onBlur={() => end(true)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); end(true, true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false, true); } }} />;
}

const SAY = { now: 'You are here', done: 'Finished', known: 'You knew this', again: 'Worth another look', skipped: 'Skipped', coming: 'Not started' };
/** The ideas of the open lesson. Choosing one goes there, as asking for it would. */
function Ideas({ tutor, go }: { tutor: Tutor; go: (i: number) => void }) {
  const s = useSyncExternalStore(tutor.subscribe, tutor.snapshot);
  if (!s.lesson) return null;
  return <Path steps={s.lesson.steps} of={(_, i) => ideaState(s, i)} wait={s.building} go={go} />;
}

/** Ideas that were read before are there at once the next time. */
const read = new Map<string, Step[]>();
/** The ideas of a lesson that isn't open. Choosing one opens the lesson there. */
function Kept({ l, go }: { l: Shelved; go: (i: number) => void }) {
  const [steps, setSteps] = useState(read.get(l.id)), [lost, setLost] = useState(false), [again, setAgain] = useState(0);
  useEffect(() => {
    let on = true;
    setLost(false);
    api.lesson(l.id).then((x) => { read.set(l.id, x.steps); if (on) setSteps(x.steps); }, () => { if (on) setLost(true); });
    return () => { on = false; };
  }, [l.id, again]);
  if (!steps) return <p className="path-note" role="status">{lost ? <>The ideas could not be loaded. <button onClick={() => setAgain(again + 1)}>Try again</button></> : 'Loading the ideas'}</p>;
  const at = placeOf(l.id), begun = at > 0 || Object.keys(l.marks).length > 0;
  return <Path steps={steps} of={(x, i) => (begun && !l.done && i === at ? 'now' : wentState(l.marks[x.id], x))} go={go} />;
}

function Path({ steps, of, wait = false, go }: { steps: Step[]; of: (x: Step, i: number) => IdeaState; wait?: boolean; go: (i: number) => void }) {
  return (
    <ol className="path" aria-label="Ideas in this lesson">{steps.map((x, i) => {
      if (!x || x.state === 'dropped') return null;
      const st = of(x, i);
      return <li key={x.id}><button className={st} aria-current={st === 'now' ? 'step' : undefined} disabled={wait || st === 'known'} onClick={() => go(i)}><StateIcon of={st} /><span>{x.idea}<small className={st === 'done' || st === 'coming' ? 'sr' : ''}>{SAY[st]}</small></span></button></li>;
    })}</ol>
  );
}

/** The same side bar over a lesson or on a small screen. The browser keeps focus inside it and Escape closes it. */
export function Drawer({ open, close, side }: { open: boolean; close: () => void; side: SideProps }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={box} className="drawer" aria-label="Lessons" onClose={(e) => { /* Not when it was only a pop-up inside it. */ if (e.target === box.current) close(); }} onClick={(e) => { if (e.target === box.current) close(); }}>{open && <Side {...side} close={close} />}</dialog>;
}
