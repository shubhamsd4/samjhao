import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CARDS, EVERY, FRONT, inSubject, subjectOf, SUBJECTS } from '../../shared/lessons.ts';
import { TEACHERS, teacher, type TeacherId } from '../../shared/teachers.ts';
import { getReady } from '../lib/begin.ts';
import { seek, useLibrary, type Library as Lib } from '../lib/library.ts';
import { fill, langTag, words } from '../lib/words.ts';
import { Portrait } from './Face.tsx';
import { Cross, Find, Next } from './icons.tsx';
import { Language } from './Language.tsx';
import { paint } from './Room.tsx';
import type { Ask } from './Start.tsx';
import './library.css';

const YEARS = [[6, 8], [9, 10], [11, 12]];
const Shot = ({ id }: { id: string }) => <img className="shot" src={`/lessons/${id}.svg`} alt="" width={320} height={200} loading="lazy" />;
const Cards = ({ lib, list, full, open }: { lib: Lib; list: string[]; full?: boolean; open: (id: string) => void }) => (
  <ul className="lesson-cards">{list.map((id) => <li key={id}><button type="button" onClick={() => open(id)}><Shot id={id} /><b>{lib.lessons[id][1]}</b><span>{full ? lib.subjects[subjectOf(id).id] : lib.lessons[id][0]}, {fill(lib.ui.class, { n: CARDS[id].year })}</span></button></li>)}</ul>
);

/** Four ready lessons, right under the chat box. */
export function Front({ lang, open, all }: { lang: string; open: (id: string) => void; all: () => void }) {
  const now = useLibrary(lang);
  return (
    <section className="four" aria-labelledby="l-front" lang={langTag(now?.lang ?? lang)}>
      {now && <><div><h2 id="l-front">{now.lib.ui.lessons}</h2><button type="button" onClick={all}>{fill(now.lib.ui.all, { n: EVERY.length })}<Next /></button></div>
        <ul>{FRONT.map((id) => <li key={id}><button type="button" onClick={() => open(id)}><Shot id={id} /><b>{now.lib.lessons[id][1]}</b></button></li>)}</ul></>}
    </section>
  );
}

/** Ready lessons about what is being typed. */
export function Ready({ lang, text, open }: { lang: string; text: string; open: (id: string) => void }) {
  const now = useLibrary(lang), hits = now && text.trim().length > 2 ? seek(now.lib, text).slice(0, 3) : [];
  if (!now || !hits.length) return null;
  return <div className="ready-now" lang={langTag(now.lang)}><p>{now.lib.ui.ready}</p><ul>{hits.map((id) => <li key={id}><button type="button" onClick={() => open(id)}><Shot id={id} /><span><b>{now.lib.lessons[id][1]}</b><span>{now.lib.subjects[subjectOf(id).id]}, {fill(now.lib.ui.class, { n: CARDS[id].year })}</span></span></button></li>)}</ul></div>;
}

/** One ready lesson: who teaches it, and where to begin. The question goes to the teacher together with its 3D model. */
export function Sheet({ id, lang, who, pick, begin, close }: { id: string; lang: string; who: TeacherId; pick: (t: TeacherId) => void; begin: (a: Ask) => void; close: () => void }) {
  const now = useLibrary(lang), box = useRef<HTMLDialogElement>(null), t = words(lang);
  useEffect(() => { const d = box.current; if (d && !d.open) d.showModal(); }, [now]);
  // The teacher's first words are made while they read this, as they are while someone types.
  useEffect(() => { getReady(lang, who); }, [lang, who]);
  if (!now) return null;
  const { ui, lessons, subjects } = now.lib, [, ask, ...more] = lessons[id];
  const start = (text: string) => begin({ text, files: [], lang, teacher: who, model: CARDS[id].model });
  return (
    <dialog className="one-lesson" ref={box} aria-labelledby="l-sheet" lang={langTag(now.lang)} onClose={close} onClick={(e) => { if (e.target === box.current) close(); }}>
      <div>
        <Shot id={id} />
        <div className="what-now">
          <p>{subjects[subjectOf(id).id]}, {fill(ui.class, { n: CARDS[id].year })}<em>3D</em></p>
          <h2 id="l-sheet">{ask}</h2>
          <div className="by-whom" role="group" aria-label={t.who}>{TEACHERS.map((x) => <button type="button" key={x.id} aria-pressed={x.id === who} onClick={() => pick(x.id)}><i style={{ background: x.bg }}><Portrait id={x.id} box="-150 -140 300 300" /></i>{t.named(x.id)}</button>)}</div>
          <p className="manner">{t[teacher(who).id]}</p>
          <button type="button" className="learn" autoFocus onClick={() => start(ask)}>{fill(ui.learn, { name: t.named(who) })}</button>
          <h3>{ui.orAsk}</h3>
          <ul>{more.map((q) => <li key={q}><button type="button" onClick={() => start(q)}>{q}<Next /></button></li>)}</ul>
        </div>
        <button type="button" className="shut" aria-label={ui.close} title={ui.close} onClick={close}><Cross /></button>
      </div>
    </dialog>
  );
}

/** Every ready lesson, on a page of its own: a shelf for each subject, or one subject in its chapters. */
export function Library({ begin, ask }: { begin: (a: Ask) => void; /** Back to the chat box, with these words in it. */ ask: (text: string) => void }) {
  const [lang, setLang] = useState(() => localStorage.getItem('samjhao:lang') ?? 'hinglish'), [who, setWho] = useState<TeacherId>(() => teacher(localStorage.getItem('samjhao:teacher') ?? '').id);
  const [text, setText] = useState(''), [at, setAt] = useState(''), [years, setYears] = useState(-1), [open, setOpen] = useState('');
  const now = useLibrary(lang), top = useRef<HTMLElement>(null), title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { scrollTo(0, 0); title.current?.focus({ preventScroll: true }); }, []);
  if (!now) return <div className="library" />;
  const { lib } = now, { ui } = lib, fits = (id: string) => years < 0 || (CARDS[id].year >= YEARS[years][0] && CARDS[id].year <= YEARS[years][1]), find = text.trim(), hits = find ? seek(lib, find).filter(fits) : [], one = SUBJECTS.find((s) => s.id === at);
  const go = (id: string) => { setAt(id); setText(''); const b = top.current!; if (b.getBoundingClientRect().top <= 0) scrollTo(0, b.parentElement!.offsetTop + b.offsetTop - 1); };
  const grid = (list: string[], full = false) => <Cards lib={lib} list={list} full={full} open={setOpen} />, empty = <p className="none">{ui.empty}</p>;
  const tab = (id: string, name: ReactNode, n: number) => <button type="button" key={id} aria-pressed={at === id && !find} onClick={() => go(id)}>{name} <span>{n}</span></button>;
  const shelves = SUBJECTS.map((s) => ({ s, all: inSubject(s).filter(fits) })).filter((x) => x.all.length), chapters = one ? Object.entries(one.chapters).map(([id, list]) => ({ id, list: list.filter(fits) })).filter((x) => x.list.length) : [];
  return (
    <main className="library" lang={langTag(now.lang)}>
      <header><h1 ref={title} tabIndex={-1}>{ui.lessons}</h1>
        <div className="find"><Find /><input type="text" aria-label={ui.find} placeholder={ui.find} maxLength={80} value={text} onChange={(e) => setText(e.target.value)} />{text && <button type="button" aria-label={ui.clear} title={ui.clear} onClick={() => setText('')}><Cross /></button>}</div>
        <Language value={lang} pick={(l) => { setLang(l); localStorage.setItem('samjhao:lang', l); }} />
      </header>
      <nav aria-label="Subjects" ref={top}>{tab('', ui.every, EVERY.length)}{SUBJECTS.map((s) => tab(s.id, lib.subjects[s.id], inSubject(s).length))}</nav>
      <div className="years" role="group" aria-label={ui.classes}><button type="button" aria-pressed={years < 0} onClick={() => setYears(-1)}>{ui.classes}</button>{YEARS.map(([a, b], i) => <button type="button" key={a} aria-pressed={years === i} onClick={() => setYears(i)}>{fill(ui.span, { a, b })}</button>)}</div>
      {find ? (hits.length ? grid(hits, true) : <div className="none"><p>{ui.none}</p><button type="button" onClick={() => ask(find)}>{ui.make}</button></div>)
        : one ? (chapters.length ? chapters.map((c) => <section key={c.id} aria-label={lib.chapters[c.id]}><h2 className="chapter">{lib.chapters[c.id]}</h2>{grid(c.list)}</section>) : empty)
          : shelves.length ? shelves.map(({ s, all }) => <section key={s.id} aria-label={lib.subjects[s.id]}><div className="shelf-top"><h2>{lib.subjects[s.id]}</h2><span>{Object.keys(s.chapters).map((c) => lib.chapters[c]).join(', ')}</span>{years < 0 && all.length > s.first.length && <button type="button" onClick={() => go(s.id)}>{fill(ui.all, { n: all.length })}<Next /></button>}</div>{grid(years < 0 ? s.first : all)}</section>) : empty}
      {open && <Sheet id={open} lang={lang} who={who} pick={(t) => { setWho(t); localStorage.setItem('samjhao:teacher', t); paint(t); }} begin={begin} close={() => setOpen('')} />}
    </main>
  );
}
