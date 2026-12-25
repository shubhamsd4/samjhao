import { useEffect, useRef, useState } from 'react';
import { LANGUAGES } from '../../shared/languages.ts';
import { TEACHERS, teacher, type TeacherId } from '../../shared/teachers.ts';
import type { Visual } from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import sample from '../lib/sample.json' with { type: 'json' };
import { Voice } from '../lib/voice.ts';
import { langTag, words } from '../lib/words.ts';
import { Portrait } from './Face.tsx';
import { KindIcon, Next, Tick } from './icons.tsx';
import { Picture } from './MadeSlide.tsx';
import './landing.css';

interface Props { who: TeacherId; lang: string; pickTeacher: (t: TeacherId) => void; pickLang: (l: string) => void; ask: (what?: { text?: string; file?: boolean }) => void }

/** Under the chat box: what a lesson is like, shown with pieces of real ones. The drawing, the lines and the quiz are from a lesson the tutor made. */
export function Landing(p: Props) {
  return (
    <div className="landing">
      <Lesson />
      <Talk />
      <Quiz />
      <People {...p} />
      <Bring ask={p.ask} />
    </div>
  );
}

/** The lesson moves on as the page is scrolled: one more sentence, one more part of the drawing. */
function Lesson() {
  const box = useRef<HTMLElement>(null), [n, setN] = useState(1), all = sample.lines.length;
  useEffect(() => {
    const move = () => { const r = box.current!.getBoundingClientRect(); setN(Math.max(1, Math.min(all, 1 + Math.floor((-r.top / Math.max(1, r.height - innerHeight)) * all)))); };
    move(); addEventListener('scroll', move, { passive: true }); addEventListener('resize', move);
    return () => { removeEventListener('scroll', move); removeEventListener('resize', move); };
  }, [all]);
  return (
    <section className="play" ref={box} id="how" tabIndex={-1} aria-labelledby="l-draw">
      <div className="stage">
        <div className="say">
          <h2 id="l-draw">It draws while it talks</h2>
          <p>This is from a real lesson on pressure cookers. Keep scrolling and it carries on.</p>
          <ol lang="hi-Latn">{sample.lines.map((x, i) => <li key={i} className={i === n - 1 ? 'now' : i < n ? 'past' : ''}>{x}</li>)}</ol>
        </div>
        <div className="pic"><Picture visual={sample.visual as Visual} focus={[]} reached={n} title={sample.title} wait="" /></div>
      </div>
    </section>
  );
}

/** What learners said in the middle of lessons, and what the teacher answered, shortened. */
const SAID: { who: TeacherId; lang: string; heard: string; said: string }[] = [
  { who: 'meera', lang: 'hi-Latn', heard: 'Book ruki kyon rehti hai?', said: 'Book par gravity ka force W neeche ki taraf lagta hai. Table ka normal force R upar ki taraf lagta hai.' },
  { who: 'kabir', lang: 'hi-Latn', heard: 'Bas break chahiye do minute.', said: 'Theek hai yaar, do minute le lo. Lesson yahin ruka rahega, koi jaldi nahi hai.' },
  { who: 'kabir', lang: 'mr', heard: 'थांब थांब. Bijapur कुठं आहे?', said: 'अरे Bijapur हे दक्षिण भारतातलं एक जुनं शहर आहे यार. तिथूनच अफझलखान आपली फौज घेऊन निघाला होता.' },
];
function Talk() {
  return (
    <section className="talk" aria-labelledby="l-talk">
      <div className="in">
        <h2 id="l-talk">Stop it any time. Just speak.</h2>
        <p>There is no button to press. The teacher stops, answers you, and goes back to the lesson.</p>
        <ul>{SAID.map((x) => (
          <li key={x.heard}>
            <p className="heard" lang={x.lang}><span className="sr">You: </span>“{x.heard}”</p>
            <div className="said"><i style={{ background: teacher(x.who).bg }}><Portrait id={x.who} box="-150 -140 300 300" /></i><p lang={x.lang}><span className="sr">{teacher(x.who).name}: </span>{x.said}</p></div>
          </li>
        ))}</ul>
      </div>
    </section>
  );
}

function Quiz() {
  const [mine, setMine] = useState<number | null>(null), q = sample.quiz, done = mine !== null;
  return (
    <section className="check" aria-labelledby="l-quiz">
      <div className="in">
        <h2 id="l-quiz">Then it checks that you got it</h2>
        <p>Try the question from that same lesson.</p>
        <div lang="hi-Latn">
          <h3>{q.ask}</h3>
          <div className="options">{q.options.map((o, i) => (
            <button key={i} disabled={done} className={done ? (i === q.answer ? 'right' : i === mine ? 'mine' : 'off') : ''} onClick={() => setMine(i)}><b>{o}</b><span>{'ABC'[i]}{done && i === q.answer && <Tick size={32} />}</span></button>
          ))}</div>
          <p className="after" role="status">{done && (mine === q.answer ? q.right : q.wrong)}</p>
        </div>
      </div>
    </section>
  );
}

/** Tapping a face chooses that teacher and lets them say hello, in the language chosen on this page. */
function People({ who, lang, pickTeacher, pickLang }: Props) {
  const t = words(lang), voice = useRef<Voice | null>(null), turn = useRef(0), [talking, setTalking] = useState(false), [line, setLine] = useState('');
  const hush = () => { turn.current++; voice.current?.close(); voice.current = null; setTalking(false); setLine(''); };
  useEffect(() => () => { turn.current++; voice.current?.close(); }, []);
  const meet = async (id: TeacherId) => {
    hush(); pickTeacher(id);
    const mine = turn.current, v = voice.current = new Voice(lang, id);
    v.unlock();
    try {
      const l = await api.hello(lang, id);
      if (mine !== turn.current) return;
      setLine(l.caption);
      await v.play(l.say, 1, () => { if (mine === turn.current) setTalking(true); });
    } catch { if (mine === turn.current) setLine(t.noSound); }
    if (mine === turn.current) setTalking(false);
  };
  return (
    <section className="people" aria-labelledby="l-who">
      <div className="in">
        <h2 id="l-who">Five teachers, twelve languages</h2>
        <p>Tap a face to choose your teacher and hear them.</p>
        <div className="faces" role="group" aria-label="Teachers" lang={langTag(lang)}>{TEACHERS.map((x) => (
          <button key={x.id} aria-pressed={x.id === who} style={{ background: x.bg }} onClick={() => meet(x.id)}>
            <span className="who"><b>{t.named(x.id)}</b><span>{t[x.id]}</span></span>
            <Portrait id={x.id} talking={x.id === who && talking} mouth={() => voice.current?.mouth ?? 0} box="-150 -150 300 420" />
            {x.id === who && <i><Tick size={14} /></i>}
          </button>
        ))}</div>
        <p className="line" lang={langTag(lang)} aria-live="polite">{line}</p>
        <div className="tongues" role="group" aria-label="Languages">{LANGUAGES.map((l) => <button key={l.id} lang={langTag(l.id)} aria-pressed={l.id === lang} onClick={() => { hush(); pickLang(l.id); }}>{l.name}</button>)}</div>
      </div>
    </section>
  );
}

function Bring({ ask }: Pick<Props, 'ask'>) {
  const rows = [
    { of: 'topic', name: 'A question', more: 'Try “Pressure cooker mein khana jaldi kyun pakta hai?”', go: () => ask({ text: 'Pressure cooker mein khana jaldi kyun pakta hai?' }) },
    { of: 'pdf', name: 'Your PDFs', more: 'Up to 5 at once. It teaches from the real pages and shows them.', go: () => ask({ file: true }) },
    { of: 'video', name: 'A YouTube video', more: 'Paste the link. It plays the part it is explaining.', go: () => ask() },
    { of: 'voice', name: 'A voice note', more: 'A recorded class or a friend’s explanation becomes a lesson.', go: () => ask({ file: true }) },
  ] as const;
  return (
    <section className="bring" aria-labelledby="l-bring">
      <div className="in">
        <h2 id="l-bring">Start with whatever you have</h2>
        <ul>{rows.map((r) => <li key={r.of}><button onClick={r.go}><i><KindIcon of={r.of} /></i><span><b>{r.name}</b><span>{r.more}</span></span><Next /></button></li>)}</ul>
        <footer>Samjhao is an AI teacher and can get things wrong, so check anything important. It remembers what you tell it about yourself, and you can delete any of it.</footer>
      </div>
    </section>
  );
}
