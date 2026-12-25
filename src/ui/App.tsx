import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.ts';
import { Mic } from '../lib/mic.ts';
import { Tutor } from '../lib/tutor.ts';
import { Voice } from '../lib/voice.ts';
import { Files } from '../lib/pdf.ts';
import type { Lesson } from '../../shared/types.ts';
import { Live } from './Live.tsx';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { Teachers, TEACHERS_READY } from './Teachers.tsx';
import { LANGUAGES } from '../../shared/languages.ts';
import { Start, type Ask } from './Start.tsx';

export interface Session { tutor: Tutor; files: Files; loud: { set: (x: number) => void }; names: string[]; text: string }
const at = () => location.hash.match(/^#\/lesson\/([\w-]+)$/)?.[1] ?? null;
const placeKey = (id: string) => `samjhao:place:${id}`;

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [link, setLink] = useState(at);
  const [problem, setProblem] = useState('');
  const [last, setLast] = useState<Ask | null>(null);
  const stop = useRef<() => void>(() => {});

  /** Everything that needs a tap (sound and the microphone) starts here, inside the tap. */
  const begin = useCallback(async (lang: string, who: TeacherId, ask: Ask | null, id: string | null) => {
    stop.current();
    setProblem('');
    const voice = new Voice(lang, who), files = new Files(ask?.files ?? []);
    voice.unlock();
    const loud = { set: (_: number) => {} };
    let tutor: Tutor;
    try { tutor = new Tutor(voice, api, await api.phrases(lang, who)); } catch (e) { setProblem((e as Error).message); return; }
    const mic = new Mic(lang, {
      start: () => tutor.onStart(), partial: (t) => tutor.onPartial(t), final: (t) => tutor.onFinal(t),
      level: (p) => loud.set(p), lost: (why) => tutor.setMic(why), back: () => tutor.setMic('on'),
    });
    tutor.subscribe(() => { if (mic.muted !== tutor.state.muted) mic.mute(tutor.state.muted); });
    const abort = new AbortController();
    stop.current = () => { abort.abort(); mic.close(); tutor.close(); files.close(); stop.current = () => {}; };
    setSession({ tutor, files, loud, names: ask?.files.map((f) => f.name) ?? [], text: ask?.text ?? '' });

    const heard = mic.open();
    const practised = localStorage.getItem('samjhao:practised') === '1';
    let from = 0;
    if (id) {
      try { const lesson = await api.lesson(id); from = Number(localStorage.getItem(placeKey(id))) || 0; tutor.progress({ type: 'read', lesson }); tutor.progress({ type: 'ready', lesson }); heard.then((ok) => ok && mic.terms(lesson.keyterms)); }
      catch (e) { tutor.setError((e as Error).message); return; }
    } else {
      api.create(ask!, (p) => {
        tutor.progress(p);
        if (p.type === 'read') files.lesson = p.lesson.id;
        if (p.type === 'title') heard.then((ok) => ok && mic.terms(p.keyterms));
        // The link is set only once the lesson is saved, so a reload never lands on something unfinished.
        if (p.type === 'ready') { history.replaceState(null, '', `#/lesson/${p.lesson.id}`); setLink(p.lesson.id); }
        if (p.type === 'error' && !tutor.state.lesson?.steps.some((s) => s?.state === 'slide' || s?.state === 'full')) { stop.current(); setSession(null); setProblem(p.message); }
      }, abort.signal).catch((e: Error) => { if (e.name === 'AbortError') return; stop.current(); setSession(null); setProblem(e.message); });
    }
    tutor.run(from, !id && !practised, (i) => { const l = tutor.state.lesson; if (l) localStorage.setItem(placeKey(l.id), String(i)); })
      .then(() => { const l = tutor.state.lesson; if (l && tutor.state.view.kind === 'done') localStorage.removeItem(placeKey(l.id)); });
    if (!practised) { const un = tutor.subscribe(() => { if (tutor.state.view.kind === 'slide') { localStorage.setItem('samjhao:practised', '1'); un(); } }); }
  }, []);

  useEffect(() => {
    const moved = () => { const id = at(); setLink(id); if (!id) { stop.current(); setSession(null); } };
    addEventListener('hashchange', moved);
    return () => { removeEventListener('hashchange', moved); };
  }, []);

  const home = () => { stop.current(); setSession(null); setLink(null); setLast(null); history.replaceState(null, '', location.pathname); };
  if (session) return <Live key={session.tutor.state.lesson?.id ?? 'new'} session={session} home={home} />;
  if (link) return <Resume id={link} begin={(l, lang, who) => (lang === l.lang && who === teacher(l.teacher).id ? begin(lang, who, null, link) : begin(lang, who, { text: '', files: [], lang, teacher: who, from: link }, null))} home={home} problem={problem} />;
  return <Start problem={problem} first={last} begin={(a) => { setLast(a); begin(a.lang, a.teacher, a, null); }} />;
}

/** After a reload the browser needs one tap before it allows sound. */
function Resume({ id, begin, home, problem }: { id: string; begin: (l: Lesson, lang: string, who: TeacherId) => void; home: () => void; problem: string }) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  // Another language or teacher makes a new lesson from the same material.
  const [lang, setLang] = useState(''), [who, setWho] = useState<TeacherId>('meera'), [picking, setPicking] = useState(false);
  const [lost, setLost] = useState('');
  useEffect(() => { api.lesson(id).then((l) => { setLesson(l); setLang(l.lang); setWho(teacher(l.teacher).id); }, (e: Error) => setLost(e.message)); }, [id]);
  if (picking) return <Teachers value={who} lang={lang} pick={setWho} close={() => setPicking(false)} />;
  const by = lesson?.kind === 'voice' ? lesson.sources[0].name : '';
  return (
    <div className="start">
      <header>
        <b>Samjhao</b>
        {lesson && <div className="choices">{TEACHERS_READY && <button className="plain" onClick={() => setPicking(true)}>{teacher(who).name}</button>}<label>Teach me in
          <select value={lang} onChange={(e) => setLang(e.target.value)}>{LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        </label></div>}
      </header>
      <main>
        <h1>{lost ? 'This lesson is gone.' : lesson?.title ?? ''}</h1>
        {by && <p>From {by}’s recording</p>}
        {(lost || problem) && <p>{lost || problem}</p>}
        <div className="row" style={{ display: 'flex', gap: 28, alignItems: 'center' }}>
          {lesson && <button className="big" onClick={() => begin(lesson, lang, who)}>Start</button>}
          <button className="plain" onClick={home}>Learn something else</button>
        </div>
      </main>
    </div>
  );
}
