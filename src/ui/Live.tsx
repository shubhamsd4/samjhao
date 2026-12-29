import { isFilm } from '../../shared/play/scene.ts';
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { command } from '../../shared/commands.ts';
import { language } from '../../shared/languages.ts';
import { roman } from '../../shared/roman.ts';
import { clockOf, fill, langTag, words } from '../lib/words.ts';
import { noteName } from '../lib/note.ts';
import { clipOf, type State } from '../lib/tutor.ts';
import type { Lesson } from '../../shared/types.ts';
import type { Session } from './App.tsx';
import { Clip } from './Clip.tsx';
import { Captions, EndCall, Menu, MicIcon, Open, Paper, Pause, Tick, Google } from './icons.tsx';
import { enter, useAccount } from '../lib/account.ts';
import { MadeSlide, Picture } from './MadeSlide.tsx';
import { Book, OpenPage } from './Book.tsx';
import { pageOf, PageSlide, Sheets, WholePage } from './PageSlide.tsx';
import { Edge } from './Wave.tsx';
import { Switch } from './Modes.tsx';
import { moodOf } from './mood.ts';
import { CameraButton, SelfView } from './Eyes.tsx';
/** VITE_CAMERA=off takes the button away. */
const CAMERA = import.meta.env.VITE_CAMERA !== 'off';
import { HomeTry } from './Home.tsx';
import { Helplines } from './Helplines.tsx';
import { Face } from './Face.tsx';
import { Board, GuessNote } from './Guess.tsx';
import { Ahead, Along, Say } from './Path.tsx';

export function Live({ session, home, menu, self }: { session: Session; home: () => void; menu: () => void; /** They go on by themselves, with the same PDF or video. */ self: (l: Lesson, at?: number) => void }) {
  const { tutor, files, loud } = session, s = useSyncExternalStore(tutor.subscribe, tutor.snapshot);
  const wave = useRef<HTMLButtonElement>(null), field = useRef<HTMLInputElement>(null), [typing, setTyping] = useState(false), [opened, setOpened] = useState('');
  const lang = s.lesson?.lang ?? localStorage.getItem('samjhao:lang') ?? 'hinglish', t = words(lang);
  if (s.lesson && !files.lesson) files.lesson = s.lesson.id;

  // The wave follows the learner's voice while they talk.
  useEffect(() => { loud.set = (p) => { if (tutor.state.mode === 'listen') wave.current?.style.setProperty('--loud', String(Math.min(1, 0.35 + p * 2.2))); }; return () => { loud.set = () => {}; }; }, [loud, tutor]);
  // While the video talks, the teacher keeps quiet and watches it too.
  const watching = s.view.kind === 'clip' && s.mode === 'speak' && !s.caption;
  const size = s.paused ? 0.03 : watching ? 0.08 : s.mode === 'speak' ? 0.7 : s.mode === 'listen' ? 0.6 : s.mode === 'think' ? 0.3 : 0.12;
  useEffect(() => { wave.current?.style.setProperty('--loud', String(size)); }, [size]);

  // The page the learner opened over this slide. It closes when the slide goes, or when they ask to go back.
  const here = s.view.kind === 'slide' ? s.view.slide.id : '', open = !!here && opened === here;
  useEffect(() => { setOpened(''); }, [here]);
  useEffect(() => { if (open && s.heard && command(s.heard) === 'back') setOpened(''); }, [open, s.heard]);

  // Any key starts typing, for a noisy room or a missing microphone.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') setOpened('');
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); tutor.togglePause(); }
      else if (e.key.length === 1 && e.key !== ' ') { if (s.view.kind === 'quiz' && s.view.pick === undefined && /^[123]$/.test(e.key)) tutor.pick(Number(e.key) - 1); else setTyping(true); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [tutor, s.view]);
  const noMic = s.mic === 'blocked';
  // On a narrow screen a long question can need all the room. Then the teacher steps aside, so nothing is ever covered.
  const page = useRef<HTMLDivElement>(null), main = useRef<HTMLElement>(null);
  const makeRoom = useCallback(() => {
    const m = main.current, l = page.current;
    if (!m || !l) return;
    l.classList.remove('crowded');
    if (innerWidth > 860) return;
    const room = m.getBoundingClientRect().bottom - parseFloat(getComputedStyle(m).paddingBottom) + 2 - m.scrollTop;
    if ([...m.querySelectorAll('h1, p, li, button, blockquote, .art, .crop, .screen')].some((e) => e.getBoundingClientRect().bottom > room)) l.classList.add('crowded');
  }, []);
  useLayoutEffect(makeRoom);
  useEffect(() => { const o = new ResizeObserver(makeRoom); o.observe(main.current!, { box: 'border-box' }); return () => o.disconnect(); }, [makeRoom]);
  useEffect(() => { if (typing) field.current?.focus(); }, [typing]);

  // Live words arrive in Devanagari, but Hinglish is read in Latin letters.
  const heard = language(s.lesson?.lang ?? '').roman ? roman(s.heard) : s.heard;
  const v = s.view, listening = s.mode === 'listen' || s.mode === 'think';
  // A question that is already the headline isn't repeated underneath.
  const headline = v.kind === 'quiz' ? s.lesson!.steps[v.step].quiz.ask : v.kind === 'explain' ? s.lesson!.steps[v.step].explain.ask.caption : v.kind === 'check' ? v.ask.caption : guessOn(s)?.open ? s.guess!.ask.caption : v.kind === 'prep' && !s.paused ? s.caption : '';
  const caption = listening ? heard : s.paused && s.care ? s.care.text : s.caption === headline ? '' : s.caption;
  const look = v.kind === 'quiz' ? 'quiz' : v.kind === 'explain' || v.kind === 'check' || v.kind === 'done' ? 'you' : v.kind === 'clip' || (v.kind === 'slide' && v.slide.kind === 'video') ? 'film' : v.kind === 'page' ? 'page' : (v.kind === 'slide' && v.slide.kind === 'made') || v.kind === 'home' ? 'made' : '';
  // The desk is the learner's colour while they speak, and light only under a light slide.
  const desk = look === 'you' || (look === 'quiz' && !listening) ? 'ink' : listening || look === 'film' || v.kind === 'prep' || v.kind === 'soon' ? 'blue' : 'gold';
  const opening = v.kind === 'prep' || v.kind === 'soon' ? ' opening-up' : '';
  const step = 'step' in v ? v.step : -1, chapters = s.lesson?.steps.filter((x) => x && x.state !== 'dropped') ?? [];
  const at = step >= 0 && !s.own ? s.lesson!.steps.slice(0, step + 1).filter((x) => x.state !== 'dropped').length : 0, place = at ? t.nth(at, chapters.length) : '';

  return (
    <div ref={page} className={`live ${look}${opening}`} lang={langTag(lang)}>
      <header>
        <div><button className="menu" aria-label={t.menu} title={t.menu} onClick={menu}><Menu /></button><span>{s.lesson?.title || 'Samjhao'}</span><span className="place">{place}</span></div>
        <div className="head-end">{at > 0 && <Along chapters={chapters} at={at} place={place} />}{s.lesson && !s.building && (s.lesson.kind === 'pdf' || s.lesson.kind === 'video') && <button className="myself" lang="en" onClick={() => self(s.lesson!, tutor.spotNow)}>{s.lesson.kind === 'video' ? 'Watch it myself' : 'Read it myself'}</button>}
        {s.lesson && !s.building && !s.own && v.kind !== 'prep' && v.kind !== 'done' && <Switch lang={lang} mode={s.lesson.mode} pick={(m) => void tutor.setMode(m)} />}
        <Origin s={s} t={t} open={open} toggle={() => setOpened(open ? '' : here)} /></div>
      </header>
      <main ref={main}><Stage s={s} session={session} home={home} open={open} turn={(on) => setOpened(on ? here : '')} /></main>
      <div className={`desk ${desk}`}>
      <Face mouth={session.mouth} name={t.named(s.lesson?.teacher ?? session.who)} id={s.lesson?.teacher ?? session.who} mood={moodOf(s)} said={s.caption} talking={s.paused ? !!s.care?.aloud : s.mode === 'speak' && !watching} at={watching || (s.mode === 'speak' && v.kind === 'slide' && !s.own) ? 'slide' : 'learner'} />
      <button ref={wave} className="wave" aria-label={s.paused ? t.carryOn : t.pauseSpeak} tabIndex={-1} onClick={() => tutor.tap()}><Edge still={s.paused} /></button>
      {v.kind === 'prep' && chapters.length > 0 && <Ahead chapters={chapters} t={t} />}
      <div className="floor">
        <div className="words">
          {typing || noMic ? (
            <form onSubmit={(e) => { e.preventDefault(); const f = field.current!; if (f.value.trim()) tutor.type(f.value); f.value = ''; setTyping(false); }}>
              {noMic && (s.captions || s.noVoice) && <div className="caption" aria-live="polite">{caption}</div>}
              <input ref={field} className="typing" onInput={() => session.tutor.typing()} aria-label={t.typeLabel} placeholder={t.typeHere} onBlur={() => setTyping(false)} onKeyDown={(e) => { if (e.key === 'Escape') setTyping(false); }} />
            </form>
          ) : (s.captions || listening || s.noVoice) && <div className="caption" aria-live="polite">{caption}</div>}
          {s.help && <Helplines who={s.help} />}
          <div className={s.net === 'ok' || s.paused ? 'hint' : 'hint net'} role="status">{s.net !== 'ok' && !s.paused ? (s.net === 'down' ? t.netDown : t.netSlow) : t.told(s.error || s.notice) || (s.noVoice && !s.paused && !listening ? t.noVoice : hint(s, t, noMic))}</div>
        </div>
        <SelfView tutor={tutor} t={t} />
        <div className="controls">
          {CAMERA && <CameraButton tutor={tutor} t={t} />}
          <button aria-label={fill(t.speedLabel, { n: s.speed })} title={t.speed} onClick={() => tutor.cycleSpeed()}>{s.speed}×</button>
          <button aria-label={t.captions} title={s.captions ? t.hideCaptions : t.showCaptions} aria-pressed={!s.captions} onClick={() => tutor.toggleCaptions()}><Captions off={!s.captions} /></button>
          <button aria-label={s.paused ? t.carryOn : t.pause} title={s.paused ? t.carryOn : t.pause} aria-pressed={s.paused} onClick={() => tutor.togglePause()}><Pause paused={s.paused} /></button>
          <button aria-label={t.mute} title={s.muted ? t.unmute : t.mute} aria-pressed={s.muted || noMic} disabled={noMic} onClick={() => tutor.setMuted(!s.muted)}><MicIcon off={s.muted || noMic} /></button>
          <button className="end" aria-label={t.end} title={t.end} onClick={home}><EndCall /></button>
        </div>
      </div>
      </div>
    </div>
  );
}

/** The page of the learner's file that the slide on screen comes from. An answer can point at other lines of it. */
function bookOf(s: State) {
  const c = s.view.kind === 'slide' ? s.view.slide.cite : undefined;
  if (!s.lesson || !c?.page || !pageOf(s.lesson, c)) return undefined;
  return s.cite?.page === c.page && s.cite.sourceId === c.sourceId && s.cite.blocks.length ? s.cite : c;
}
/** The guess that belongs to the slide on screen, and the tutor's picture there. */
const guessOn = (s: State) => (s.view.kind === 'slide' && s.guess?.slide === s.view.slide.id ? s.guess : null);
/** The drawing on screen that can be drawn on. */
const svgOn = (s: State) => { const a = artOn(s); return isFilm(a) ? '' : a; };
const artOn = (s: State) => (s.view.kind === 'slide' && s.view.slide.kind === 'made' ? s.pictures[s.view.slide.id] || (s.view.slide.visual.type === 'diagram' && s.view.slide.visual.svg) || '' : '');

function hint(s: State, t: ReturnType<typeof words>, noMic: boolean): string {
  if (s.mode === 'listen') return t.listening;
  if (s.paused) return t.paused;
  if (s.mic === 'offline') return t.offline;
  if (noMic) return t.noMic;
  if (s.muted) return t.muted;
  if (s.view.kind === 'soon') return t.making;
  if (s.mode === 'think') return s.view.kind === 'explain' ? t.checking : t.thinking;
  if (s.holding) return t.holding;
  if (guessOn(s)?.open) return svgOn(s) ? t.guess : t.guessSay;
  if (s.view.kind === 'prep') return s.lesson?.note ?? '';
  if (s.view.kind === 'quiz') return s.view.pick === undefined ? t.quiz : '';
  if (s.view.kind === 'explain' || s.view.kind === 'check') return s.mode === 'wait' ? t.explain : '';
  if (s.view.kind === 'page') return t.page;
  if (s.view.kind === 'home' && s.mode === 'wait') return t.trying;
  if (s.view.kind === 'done') return '';
  if (s.own && s.mode === 'wait') return t.more;
  return t.stop;
}

/** Says where what's on screen comes from. */
function Origin({ s, t, open, toggle }: { s: State; t: ReturnType<typeof words>; open: boolean; toggle: () => void }) {
  const l = s.lesson, v = s.view;
  if (!l || v.kind === 'prep' || v.kind === 'done') return null;
  const made = <div className="origin">{l.kind === 'topic' ? t.noSource : l.kind === 'voice' ? fill(t.notFrom, { name: l.sources[0].name }) : l.kind === 'pdf' ? t.notPdf : t.notVideo}</div>;
  const sites = s.sites ?? (!s.cite && v.kind === 'slide' && v.slide.kind === 'made' ? v.slide.sites : undefined);
  if (sites?.length) return <div className="origin web"><span>{t.web} {sites.slice(0, 2).map((x, i) => { const link = <a href={x.url} title={x.title} target="_blank" rel="noopener noreferrer">{x.name}</a>; return i ? <i key={x.url}>, {link}</i> : <Fragment key={x.url}>{link}</Fragment>; })}</span></div>;
  if (s.own) return made;
  const c = s.cite ?? (v.kind === 'page' ? v.cite : v.kind === 'slide' ? v.slide.cite : v.kind === 'clip' ? (l.steps[v.step].slide as { cite?: typeof s.cite }).cite : undefined);
  if (c) {
    const from = l.kind === 'voice' ? (s.cite ? `${c.name}, ${clockOf(c.start ?? 0)}` : fill(t.madeFrom, { name: noteName(l.sources[0], t) }))
      : c.start !== undefined ? `${t.video}, ${clockOf(c.start)}` : l.sources.length > 1 ? fill(t.pageOf, { name: c.name.replace(/\.pdf$/i, ''), n: c.label }) : fill(t.onPage, { n: c.label });
    if (bookOf(s)) return <button className="origin chip" aria-pressed={open} title={open ? t.closePage : t.openPage} onClick={toggle}><span>{from}</span><Paper /></button>;
    return <div className="origin"><span className={l.kind === 'voice' ? 'note-name' : undefined}>{from}</span>{c.page && <Paper />}</div>;
  }
  return v.kind === 'slide' ? made : null;
}

function Stage({ s, session: { files, tutor, names, text, voice }, home, open: reading, turn }: { s: State; session: Session; home: () => void; open: boolean; turn: (open: boolean) => void }) {
  const { user, google, left } = useAccount(), v = s.view, l = s.lesson, t = words(l?.lang ?? localStorage.getItem('samjhao:lang') ?? 'hinglish');
  // The idea they chose is being written.
  if (v.kind === 'soon' && l) return <div className="prep"><h1 aria-live="polite">{l.steps[v.step].idea}</h1></div>;
  if (v.kind === 'prep' || !l) {
    // What the tutor opens with is the first thing to look at, too.
    const open = !s.paused && s.caption;
    return (
      <div className="prep">
        <h1 className={open ? `opening${open.length > 100 ? ' long' : ''}` : ''} key={open || 'wait'} aria-live="polite">{open || l?.title || (voice ? t.hearing : names.length ? t.reading(names.length) : /youtu/.test(text) ? t.watching : t.planning)}</h1>
        {open && <Say on={/[?？]["”’)]*\s*$/.test(open) && s.mode !== 'speak' && s.mode !== 'think' && s.mic === 'on' && !s.muted}>{t.justSay}</Say>}
        {!l?.steps.some(Boolean) && names.length > 0 && <div className="side"><Sheets files={files} count={names.length} /></div>}
      </div>
    );
  }
  if (v.kind === 'home') return <HomeTry activity={v.activity} focus={s.focus} need={t.need} todo={t.todo} />;
  if (v.kind === 'page') return <WholePage lesson={l} cite={v.cite} files={files} />;
  if (v.kind === 'clip') { const x = clipOf(l.steps[v.step]); return x ? <Clip label={t.video} key={v.step} id={x.videoId} start={x.start} end={x.end} tutor={tutor} /> : null; }
  if (v.kind === 'slide') {
    const x = v.slide, g = guessOn(s), from = bookOf(s);
    if (reading && from) return <OpenPage lesson={l} cite={from} files={files} t={t} close={() => turn(false)} />;
    if (x.kind === 'page') return <PageSlide key={x.id} lesson={l} cite={x.cite} focus={s.focus} files={files} />;
    if (x.kind === 'video') return <div className="film-slide" key={x.id}><blockquote>“{x.quote.replace(/^["“]|["”]$/g, '')}”</blockquote><div className="screen"><img src={`https://i.ytimg.com/vi/${x.videoId}/hqdefault.jpg`} alt="" style={{ objectFit: 'cover' }} /></div></div>;
    // The real page is shown until the drawing has begun, so there is always something to look at.
    if (x.cite?.page && ((x.visual.type === 'diagram' && !x.visual.svg && !x.visual.failed) || (x.visual.type === 'photo' && !x.visual.photo && !s.photos[x.id])) && s.pictures[x.id] === undefined) return <PageSlide key={`p${x.id}`} lesson={l} cite={x.cite} focus={[]} files={files} />;
    return <MadeSlide key={x.id} wait={t.drawing} lang={l.lang} slide={x} focus={s.focus} reached={s.reached} svg={s.pictures[x.id]} photo={s.photos[x.id]} book={from && x.kind === 'made' && <Book lesson={l} cite={from} files={files} t={t} hidden={!!g?.open || (!!x.guess && s.reached < x.guess.before)} open={() => turn(true)} />} head={g?.open ? g.ask.caption : undefined} note={g && <GuessNote guess={g} tutor={tutor} t={t} />} over={g && svgOn(s) && (g.open || g.marks.length > 0) && <Board guess={g} svg={svgOn(s)} tutor={tutor} label={g.open ? g.ask.caption : t.yourGuess} />} />;
  }
  if (v.kind === 'quiz') {
    const q = l.steps[v.step].quiz, done = v.pick !== undefined, p = q.picture, art = p && (p.visual.type === 'model' || (p.visual.type === 'diagram' && !p.visual.failed && s.pictures[p.id] !== ''));
    return (
      <div className={`quiz-slide${art ? ' drawn' : ''}`}><h1>{q.ask}</h1>
        {art && <div className="pic"><Picture visual={p.visual} wait={t.drawing} focus={[]} reached={done ? 2 : 1} svg={s.pictures[p.id]} title={q.ask} lang={l.lang} /></div>}
        <div className="options">{q.options.map((o, i) => (
          <button key={i} disabled={done} className={done ? (i === q.answer ? 'right' : i === v.pick ? 'mine' : 'off') : ''} onClick={() => tutor.pick(i)}><b>{o}</b><span>{'ABC'[i]}{done && i === q.answer && <Tick size={52} />}</span></button>
        ))}</div>
      </div>
    );
  }
  if (v.kind === 'explain') return <div className="turn"><h1>{t.yourTurn}</h1><p>{l.steps[v.step].explain.ask.caption}</p></div>;
  if (v.kind === 'check') return <div className="turn check"><h1>{t.quickCheck}</h1><p>{v.ask.caption}</p></div>;
  return (
    <div className="end">
      <ul style={{ display: 'contents' }}>{l.steps.map((x, i) => x.state !== 'full' && x.state !== 'known' ? null : <li key={x.id} style={{ '--i': i, animationDelay: `${i * 0.12}s` } as CSSProperties}>{['first', 'second', 'known'].includes(s.outcomes[i]) ? <Tick size={46} /> : <Open />}{x.idea}<small>{s.outcomes[i] === 'first' ? '' : s.outcomes[i] === 'second' ? t.second : s.outcomes[i] === 'known' ? t.known : s.outcomes[i] === 'missed' ? t.missed : t.skipped}</small></li>)}</ul>
      {google && !user && left !== null ? <div className="join"><p>{t.remember}</p><div className="after"><button className="big" onClick={() => enter('#/')}><Google />{t.google}</button>{left > 0 && <button className="plain" onClick={home}>{t.new}</button>}</div></div>
      : <div className="after"><button className="plain" onClick={home}>{t.new}</button>{google && !user && <button className="plain" onClick={() => enter('#/')}><Google />{t.logIn}</button>}</div>}
    </div>
  );
}
