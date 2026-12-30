import type { Lips } from '../lib/lips.ts';
import { isNew, met, takeWords } from '../lib/begin.ts';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { api } from '../lib/api.ts';
import { takeAsk } from '../lib/kept.ts';
import { LogIn } from './LogIn.tsx';
import { Mic } from '../lib/mic.ts';
import { Tutor } from '../lib/tutor.ts';
import { Voice } from '../lib/voice.ts';
import { Files } from '../lib/pdf.ts';
import { add, keep, lessons, placeOf, unlisted, touch, watch } from '../lib/shelf.ts';
import { enter, load, mayEnter, start, useAccount } from '../lib/account.ts';
import { noteName } from '../lib/note.ts';
import type { Lesson } from '../../shared/types.ts';
import { Live } from './Live.tsx';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { Teachers } from './Teachers.tsx';
import { Known } from './Known.tsx';
import { Library } from './Library.tsx';
import { Start, type Ask, type Said } from './Start.tsx';
import { paint } from './Room.tsx';
import { Language } from './Language.tsx';
import { fill, langTag, words } from '../lib/words.ts';
import { Drawer, Side, useWide, type SideProps } from './Side.tsx';
import { Menu } from './icons.tsx';
import { BEAT } from '../../shared/account.ts';
import { beginStudy, videoIn, type StudySession } from '../lib/begin-study.ts';
import { Study } from './Study.tsx';

export interface Session { n: number; who: TeacherId; tutor: Tutor; files: Files; loud: { set: (x: number) => void }; names: string[]; text: string; voice: boolean; mouth: () => Lips }
/** After the first lesson a guest is asked to log in when they begin another, not when they go on with one. They can carry on without. */
const invited = (id: string | null) => mayEnter() && !lessons().some((x) => x.id === id && !x.done);
/** How long the login waits for the look at what they wrote. When it takes longer, help still takes its place. */
const LOOK = 1500;
const NO_TOPIC = 'Type a topic or a question you want to learn.';
type Route = { at: 'start' | 'known' | 'lessons'; id: null } | { at: 'lesson'; id: string };
/** Every place has its own address, so back, forward and reload all land where they should. */
const here = (): Route => { const id = location.hash.match(/^#\/lesson\/([\w-]+)$/)?.[1]; return id ? { at: 'lesson', id } : { at: location.hash === '#/you' ? 'known' : location.hash === '#/lessons' ? 'lessons' : 'start', id: null }; };

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  /** They read or watch by themselves, with the teacher beside them. */
  const [study, setStudy] = useState<StudySession | null>(null);
  const [route, setRoute] = useState(here);
  const [problem, setProblem] = useState(() => (new URLSearchParams(location.search).get('login') === 'failed' ? 'You could not be logged in. Please try again.' : ''));
  const [last, setLast] = useState<Ask | null>(null), [said, setSaid] = useState<Said | null>(null);
  const [open, setOpen] = useState(false), [visit, setVisit] = useState(0), wide = useWide();
  // Someone new sees the page on its own. The side bar comes once there is a lesson to keep in it.
  const { user, google } = useAccount(), some = useSyncExternalStore(watch, lessons).length > 0, bar = wide && (some || !!user || route.at !== 'start');
  const [asking, setAsking] = useState<{ ask: Ask | null; on: () => void } | null>(null), [kept, setKept] = useState(false);
  const stop = useRef<() => void>(() => {}), run = useRef(0), live = useRef<string | null>(null);

  /** Ends the open lesson: its voice, its microphone and anything it was still waiting for. */
  const leave = useCallback(() => { run.current++; live.current = null; stop.current(); setSession(null); setStudy(null); }, []);
  const arrive = useCallback(() => {
    const r = here();
    setRoute(r); setProblem(''); setSaid(null); setAsking(null);
    if (r.at !== 'lesson' || r.id !== live.current) leave();
  }, [leave]);
  const go = useCallback((to: string) => { if (location.hash !== to) history.pushState(null, '', to); arrive(); }, [arrive]);
  useEffect(() => { addEventListener('hashchange', arrive); return () => removeEventListener('hashchange', arrive); }, [arrive]);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname + location.hash); start(); }, []);
  // Back from logging in, or from changing their mind: what they had asked for is still there.
  useEffect(() => { void takeAsk().then((a) => { if (!a || live.current || run.current) return; setLast(a); setKept(true); setVisit((n) => n + 1); }); }, []);
  useEffect(() => paint(session?.who ?? study?.who ?? localStorage.getItem('samjhao:teacher')), [session?.who, study?.who]);
  // Lessons begun before there was a list are added to it once.
  useEffect(() => { unlisted().forEach((id) => api.lesson(id).then((l) => add(l, 0), () => {})); }, []);

  /** They said no to logging in, so the lesson begins without asking again. */
  const passing = useRef(false), pass = (f: () => void) => () => { passing.current = true; try { f(); } finally { passing.current = false; } };
  /** Asks them to log in, and `on` begins the lesson when they would rather not. Someone in danger is told who to call instead, and is asked for nothing. */
  const invite = useCallback((ask: Ask | null, voice: Voice | null, on: () => void) => {
    if (!ask?.text.trim() || ask.voice || !voice) { voice?.close(); setAsking({ ask, on }); void load(); return; }
    const mine = run.current, gone = () => mine !== run.current;
    let cared = false;
    const wall = () => { if (!cared && !gone()) setAsking({ ask, on }); }, late = setTimeout(wall, LOOK);
    setProblem(''); setSaid(null);
    api.care(ask.text, ask.lang, ask.teacher, ({ line, help }) => {
      if (gone() || !help?.length) return;
      if (!cared) { cared = true; setAsking(null); setLast({ ...ask, text: '' }); setVisit((n) => n + 1); }
      setSaid({ line, help, voice });
    }).catch(() => {}).finally(() => { clearTimeout(late); wall(); if (!cared) voice.close(); void load(); });
  }, []);

  /** The same for reading or watching by oneself. `film` says which of the two. */
  const beginSelf = useCallback((lang: string, who: TeacherId, ask: Ask | null, id: string | null, film: boolean) => {
    // Only a tap can allow sound, so the voice for an answer on the start page is made ready here too.
    const aside = ask ? new Voice(lang, who) : null; aside?.unlock();
    if (!passing.current && invited(id ?? ask?.from ?? null)) { leave(); invite(ask, aside, pass(() => beginSelf(lang, who, ask, id, film))); return; }
    leave(); setKept(false); setProblem(''); setSaid(null);
    const mine = run.current, gone = () => mine !== run.current;
    const s = beginStudy(mine, lang, who, ask, film, {
      ready: (l) => { aside?.close(); if (gone()) return; void load(); live.current = l.id; history.pushState(null, '', `#/lesson/${l.id}`); setRoute(here()); },
      failed: (e) => { if (gone()) return; leave(); aside?.close(); setProblem(e.message); },
      asked: (p) => { if (gone()) return; leave(); setSaid({ line: p.line, help: p.help, voice: aside! }); setLast({ ...ask!, text: '' }); setVisit((n) => n + 1); },
    });
    const quiet = api.net(() => {});
    stop.current = () => { quiet(); s.stop(); stop.current = () => {}; };
    live.current = id; setStudy(s.session);
    if (id) api.lesson(id).then((l) => { if (!gone()) s.open(l); }, () => { if (!gone()) leave(); });
  }, [leave, invite]);

  /** Everything that needs a tap (sound and the microphone) starts here, inside the tap. */
  const begin = useCallback(async (lang: string, who: TeacherId, ask: Ask | null, id: string | null, idea?: number) => {
    const kept = id ? lessons().find((x) => x.id === id) : undefined;
    if (ask?.how === 'self') return beginSelf(lang, who, ask, null, !!videoIn(ask.text));
    if (kept?.self) return beginSelf(lang, who, null, id, kept.kind === 'video');
    if (!passing.current && invited(id)) { leave(); const v = ask ? new Voice(lang, who) : null; v?.unlock(); invite(ask, v, pass(() => void begin(lang, who, ask, id, idea))); return; }
    leave(); setKept(false);
    const mine = run.current, gone = () => mine !== run.current;
    setProblem(''); setSaid(null);
    const voice = new Voice(lang, who), files = new Files(ask?.files ?? []);
    voice.unlock();
    // Only a tap can allow sound, so the voice for an answer on the start page is made ready here too.
    const aside = id ? null : new Voice(lang, who); aside?.unlock();
    let letIn = () => {}; const allowed = new Promise<void>((y) => { letIn = y; });
    const loud = { set: (_: number) => {} };
    const tutor = new Tutor(voice, api);
    const mic = new Mic(lang, {
      start: () => tutor.onStart(), partial: (t) => tutor.onPartial(t), final: (t) => tutor.onFinal(t),
      level: (p) => { loud.set(p); tutor.onLevel(p); }, lost: (why) => tutor.setMic(why), back: () => tutor.setMic('on'),
    });
    tutor.subscribe(() => { if (mic.muted !== tutor.state.muted) mic.mute(tutor.state.muted); });
    let spoken = lang;
    tutor.subscribe(() => { const to = tutor.state.lesson?.lang; if (to && to !== spoken) { spoken = to; voice.speak(to); mic.speak(to); } });
    tutor.onMenu = () => menu.current();
    const abort = new AbortController();
    const quiet = api.net((n) => tutor.setNet(n));
    stop.current = () => { quiet(); abort.abort(); mic.close(); tutor.close(); files.close(); stop.current = () => {}; };
    live.current = id;
    setSession({ n: mine, who: teacher(who).id, tutor, files, loud, names: ask?.files.map((f) => f.name) ?? [], text: ask?.text ?? '', voice: !!ask?.voice, mouth: () => voice.mouth });

    // They were in the middle of it, so nothing is said that belongs to the beginning of a lesson.
    const words = id ? null : ask?.over ? Promise.resolve(ask.over) : Promise.all([takeWords(lang, teacher(who).id), allowed]).then(([x]) => { if (x) voice.adopt(x.line.say, x.live, x.sound); return x?.line ?? null; });
    const heard = mic.open(), first = !id && isNew(teacher(who).id);
    let from = 0;
    if (id) {
      try {
        const lesson = await api.lesson(id), before = lessons().find((x) => x.id === id);
        if (gone()) return;
        add(lesson); touch(id);
        from = idea ?? placeOf(id); tutor.progress({ type: 'read', lesson }); tutor.progress({ type: 'ready', lesson });
        if (before && (!before.done || idea !== undefined)) tutor.remember(before.marks);
        if (idea !== undefined) tutor.aim(idea);
        heard.then((ok) => ok && mic.terms([...lesson.keyterms, lesson.title]));
      } catch { if (!gone()) leave(); return; } // The page for this lesson says why.
    } else {
      const arrived = (p: Parameters<Tutor['progress']>[0]) => {
        if (p.type === 'in') { if (first) met(teacher(who).id); letIn(); }
        if (p.type === 'ask') { const words = ask!.text; leave(); if (p.line || p.help) setSaid({ line: p.line, help: p.help, voice: aside! }); else setProblem(NO_TOPIC); setLast({ ...ask!, text: p.line || p.help ? '' : words }); setVisit((n) => n + 1); }
        if (p.type === 'read') files.lesson = p.lesson.id;
        if (p.type === 'title') heard.then((ok) => ok && mic.terms([...p.keyterms, p.title]));
        // The address changes only once the lesson is saved, so a reload never lands on something unfinished.
        if (p.type === 'ready') { void load(); add(p.lesson); if (live.current !== p.lesson.id) { live.current = p.lesson.id; history.pushState(null, '', `#/lesson/${p.lesson.id}`); setRoute(here()); } }
        if (p.type === 'error' && !tutor.state.lesson?.steps.some((s) => s?.state === 'slide' || s?.state === 'full')) { leave(); setProblem(p.message); }
      };
      tutor.onAnew = arrived;
      api.create(ask!, (p) => { tutor.progress(p); arrived(p); }, abort.signal).catch((e: Error) => { if (e.name === 'AbortError' || gone()) return; leave(); setProblem(e.message); });
    }
    let step = -1;
    tutor.subscribe(() => { const s = tutor.state; if (s.lesson && !s.building && !gone() && (step >= 0 || s.view.kind === 'done')) keep(s.lesson, step, s.outcomes, s.view.kind === 'done'); });
    tutor.run(from, (i) => { step = i; }, first, words);
  }, [leave, beginSelf, invite]);

  // Tells the server now and then that they are still in the lesson. A pause or another tab doesn't count.
  useEffect(() => {
    if (!session && !study) return;
    const t = setInterval(() => {
      const id = live.current, x = id ? lessons().find((l) => l.id === id) : undefined;
      if (id && !document.hidden && !session?.tutor.state.paused) api.here(id, { n: x?.n, of: x?.of, done: !!x && (x.done || (!!x.self && x.of > 1 && x.n >= x.of)) });
    }, BEAT * 1000);
    return () => clearInterval(t);
  }, [session, study]);

  // The teacher waits while the side bar covers the lesson, and carries on when it closes.
  const tutor = session?.tutor ?? null, held = useRef<Tutor | null>(null), menu = useRef(() => {});
  menu.current = () => { study?.study.hold(); if (tutor && !tutor.state.paused) { tutor.togglePause(true); held.current = tutor; } setOpen(true); };
  const shut = () => { setOpen(false); const t = held.current; held.current = null; if (t && t === tutor && t.state.paused) t.togglePause(); };
  useEffect(() => { if (open && tutor) return tutor.subscribe(() => { if (!tutor.state.paused) { held.current = null; setOpen(false); } }); }, [open, tutor]);
  useEffect(() => { setOpen(false); }, [route.at, route.id]);

  const home = () => { shut(); setLast(null); setSaid(null); setKept(false); setVisit((n) => n + 1); go('#/'); scrollTo(0, 0); };
  const all = () => { shut(); setLast(null); setKept(false); go('#/lessons'); };
  const side: SideProps = {
    at: route.at, id: session || study ? live.current : route.id, tutor, reading: !!study, fresh: home, all, about: () => { held.current = null; setOpen(false); go('#/you'); },
    idea: (i) => { held.current = null; setOpen(false); tutor?.goTo(i); },
    open: (l, i) => {
      if (study && live.current === l.id) return shut();
      if (tutor && live.current === l.id) return i === undefined ? shut() : side.idea(i);
      held.current = null; setOpen(false);
      go(`#/lesson/${l.id}`); begin(l.lang, l.teacher, null, l.id, i);
    },
  };
  const ask1 = (a: Ask) => { setLast(a); begin(a.lang, a.teacher, a, null); };
  const drawer = <Drawer open={open && (!!session || !!study || !bar)} close={shut} side={side} />;
  if (study) return <>{drawer}<Study key={study.n} session={study} home={home} menu={() => menu.current()} teach={(at) => { const l = study.study.state.lesson; if (l) begin(l.lang, teacher(l.teacher).id, { text: '', files: [], lang: l.lang, teacher: teacher(l.teacher).id, from: l.id, at, over: study.study.sayOf('over') }, null); }} /></>;
  if (session) return <>{drawer}<Live key={session.n} session={session} home={home} menu={() => menu.current()} self={(l, at) => beginSelf(l.lang, teacher(l.teacher).id, { text: '', files: [], lang: l.lang, teacher: teacher(l.teacher).id, from: l.id, how: 'self', ...(at ? { at } : {}) }, null, l.kind === 'video')} /></>;
  return (
    <div className="shell">
      {bar ? <Side {...side} /> : <>{drawer}<header className="top"><button className="menu" aria-label="Your lessons" title="Your lessons" onClick={() => menu.current()}><Menu /></button><button className="name" aria-label="Samjhao, home page" onClick={home}>Samjhao</button><button className="to-all" aria-current={route.at === 'lessons' ? 'page' : undefined} onClick={all}>Lessons</button>{google && !user && <button className="enter" onClick={() => enter()}>Log in</button>}</header></>}
      <div className="pane">
        {route.at === 'lesson' ? <Resume key={route.id} id={route.id} begin={(l, lang, who) => { if (l.self) { if (lang === l.lang && who === teacher(l.teacher).id) beginSelf(lang, who, null, l.id, l.kind === 'video'); else beginSelf(lang, who, { text: '', files: [], lang, teacher: who, from: l.id, how: 'self' }, null, l.kind === 'video'); } else if (lang === l.lang && who === teacher(l.teacher).id) begin(lang, who, null, l.id); else begin(lang, who, { text: '', files: [], lang, teacher: who, from: l.id }, null); }} problem={problem} />
          : route.at === 'known' ? <Known />
          // A lesson that could not begin says why at the chat box, with the question still in it.
          : route.at === 'lessons' && !problem && !said && !kept ? <Library begin={ask1} ask={(text) => { home(); setLast({ text, files: [], lang: localStorage.getItem('samjhao:lang') ?? 'hinglish', teacher: teacher(localStorage.getItem('samjhao:teacher') ?? '').id }); }} />
          : <Start key={visit} problem={problem} said={said} first={last} back={kept && !!user} all={all} begin={ask1} />}
      </div>
      {asking && !user && <LogIn ask={asking.ask} problem={problem} close={() => { setAsking(null); asking.on(); }} />}
    </div>
  );
}

/** After a reload the browser needs one tap before it allows sound. */
function Resume({ id, begin, problem }: { id: string; begin: (l: Lesson, lang: string, who: TeacherId) => void; problem: string }) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [lang, setLang] = useState(''), [who, setWho] = useState<TeacherId>('meera'), [picking, setPicking] = useState(false);
  const [lost, setLost] = useState('');
  useEffect(() => { let on = true; api.lesson(id).then((l) => { if (on) { setLesson(l); setLang(l.lang); setWho(teacher(l.teacher).id); } }, (e: Error) => on && setLost(e.message)); return () => { on = false; }; }, [id]);
  if (picking) return <Teachers value={who} lang={lang} pick={setWho} close={() => setPicking(false)} />;
  const t = words(lang || (localStorage.getItem('samjhao:lang') ?? 'hinglish'));
  const by = lesson?.kind === 'voice' ? noteName(lesson.sources[0], t) : '', entry = lessons().find((x) => x.id === id);
  const other = !!lesson && (lang !== lesson.lang || who !== teacher(lesson.teacher).id);
  return (
    <div className="start">
      <main lang={langTag(lang)}>
        <h1 className="lesson-name" lang={langTag(lesson?.lang ?? lang)}>{lost ? t.gone : entry?.name ?? lesson?.title ?? ''}</h1>
        {by && <p className="from">{fill(t.madeFrom, { name: by })}</p>}
        {(lost || problem) && <p>{lost || problem}</p>}
        {lesson && <>
          <div className="choices">
            <button className="big" onClick={() => begin(lesson, lang, who)}>{other && !lesson.self ? t.makeNew : lesson.self ? (lesson.kind === 'video' ? 'Watch it myself' : 'Read it myself') : entry && !entry.done && entry.n > 1 ? fill(t.carryFrom, { n: entry.n, of: entry.of }) : t.startShort}</button>
            <button className="plain" onClick={() => setPicking(true)}>{fill(t.teacher, { name: t.named(who) })}</button>
            <Language value={lang} pick={setLang} />
          </div>
          <p className="note" aria-live="polite">{other && !lesson.self ? t.makesNew : ''}</p>
        </>}
      </main>
    </div>
  );
}
