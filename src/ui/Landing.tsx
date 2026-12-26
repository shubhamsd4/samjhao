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

/** Under the chat box: what happens to someone who uses it, in order, told with one question. The plan, the drawing, the answers and the quiz are from real lessons. */
export function Landing(p: Props) {
  return (
    <div className="landing">
      <Concept />
      <Bring ask={p.ask} />
      <People {...p} />
      <Lesson />
      <Talk />
      <Quiz />
      <After ask={p.ask} />
    </div>
  );
}

const QUESTION = 'Pressure cooker mein khana jaldi kyun pakta hai?';

/** Each part of the page is one step of the way. */
const Step = ({ n, id, children }: { n: number; id: string; children: string }) => <h2 id={id}><i>{n}</i>{children}</h2>;

/** The whole idea in one look: you ask, it draws and talks, you cut in. */
function Concept() {
  const c = sample.coin;
  return (
    <section className="concept" id="how" tabIndex={-1} aria-labelledby="l-what">
      <div className="card">
        <div className="say">
          <h2 id="l-what">A teacher you can talk to</h2>
          <p>Ask about anything and it becomes a live lesson. Your teacher talks, draws while explaining, and stops the moment you speak.</p>
        </div>
        <div className="scene" lang="hi-Latn">
          <p className="me"><span className="sr">You: </span>Inertia kya hai?</p>
          <div className="pic"><Picture visual={c.visual as Visual} focus={[]} reached={9} title={c.title} wait="" /></div>
          <div className="said"><i style={{ background: teacher('meera').bg }}><Portrait id="meera" box="-150 -140 300 300" /></i><p><span className="sr">Meera: </span>{c.line}</p></div>
          <p className="me"><span className="sr">You: </span>Ruko, coin kyun nahi gaya?</p>
        </div>
      </div>
    </section>
  );
}

/** The lesson moves on as the page is scrolled: first the plan, then one more sentence and one more part of the drawing each time. */
function Lesson() {
  const box = useRef<HTMLElement>(null), [n, setN] = useState(0), all = sample.lines.length + 1;
  useEffect(() => {
    const move = () => { const r = box.current!.getBoundingClientRect(); setN(Math.max(0, Math.min(all - 1, Math.floor((-r.top / Math.max(1, r.height - innerHeight)) * all)))); };
    move(); addEventListener('scroll', move, { passive: true }); addEventListener('resize', move);
    return () => { removeEventListener('scroll', move); removeEventListener('resize', move); };
  }, [all]);
  return (
    <section className="play" ref={box} aria-labelledby="l-draw">
      <div className="stage">
        <div className="say">
          <Step n={3} id="l-draw">It plans your lesson, then draws as it talks</Step>
          <p>Your question becomes a few small ideas. Keep scrolling to follow the first one.</p>
          <ol className="lines" lang="hi-Latn">{sample.lines.map((x, i) => <li key={i} className={i === n - 1 ? 'now' : i < n ? 'past' : ''}>{x}</li>)}</ol>
        </div>
        <ol className={n ? 'plan' : 'plan on'} lang="hi-Latn">{sample.ideas.map((x) => <li key={x}>{x}</li>)}</ol>
        <div className={n ? 'pic on' : 'pic'}><Picture visual={sample.visual as Visual} focus={[]} reached={n} title={sample.title} wait="" /></div>
      </div>
    </section>
  );
}

/** What learners said in the middle of lessons, and what the teacher answered, shortened. */
const SAID: { who: TeacherId; lang: string; heard: string; said: string }[] = [
  { who: 'meera', lang: 'hi-Latn', heard: 'Ek second, toh gas tez karne se chaay jaldi nahi banegi?', said: 'Ubal aane tak tez gas se chaay jaldi garam hogi. Ubalne ke baad temperature lagbhag 100 degree par hi rukta hai, isliye patti jaldi nahi pakti.' },
  { who: 'kabir', lang: 'hi-Latn', heard: 'Bas break chahiye do minute.', said: 'Theek hai yaar, do minute le lo. Lesson yahin ruka rahega, koi jaldi nahi hai.' },
  { who: 'kabir', lang: 'mr', heard: 'थांब थांब. Bijapur कुठं आहे?', said: 'अरे Bijapur हे दक्षिण भारतातलं एक जुनं शहर आहे यार. तिथूनच अफझलखान आपली फौज घेऊन निघाला होता.' },
];
function Talk() {
  return (
    <section className="talk" aria-labelledby="l-talk">
      <div className="in">
        <Step n={4} id="l-talk">You stop it whenever you like</Step>
        <p>Just speak, in the middle of a sentence. The teacher stops, answers you, and goes back to the lesson.</p>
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
        <Step n={5} id="l-quiz">It checks that you got it</Step>
        <p>This is the question from that same lesson. Try it.</p>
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
        <Step n={2} id="l-who">You pick a teacher and a language</Step>
        <p>Tap a face to hear them.</p>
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
    { of: 'topic', name: 'A question', more: `Try “${QUESTION}”`, go: () => ask({ text: QUESTION }) },
    { of: 'pdf', name: 'Your PDFs', more: 'Up to 5 at once. It teaches from the real pages and shows them.', go: () => ask({ file: true }) },
    { of: 'video', name: 'A YouTube video', more: 'Paste the link. It plays the part it is explaining.', go: () => ask() },
    { of: 'voice', name: 'A voice note', more: 'A recorded class or a friend’s explanation becomes a lesson.', go: () => ask({ file: true }) },
  ] as const;
  return (
    <section className="bring" aria-labelledby="l-bring">
      <div className="in">
        <Step n={1} id="l-bring">You bring something to understand</Step>
        <p>Tap one to start with it.</p>
        <ul>{rows.map((r) => <li key={r.of}><button onClick={r.go}><i><KindIcon of={r.of} /></i><span><b>{r.name}</b><span>{r.more}</span></span><Next /></button></li>)}</ul>
      </div>
    </section>
  );
}

/** Something the learner once told the teacher, and how it came back later. The answers are the teacher's own, shortened. */
const TOLD: { told: string; when: string; back: string; said: string }[] = [
  { told: 'Main spin bowler hoon.', when: 'Later, in a lesson on why a ball curves', back: 'Tumhari spin bowling mein', said: ' ball ki ubhri hui seam is hava ko pakadne mein aur madad kar sakti hai.' },
  { told: 'Main guitar bajata hoon.', when: 'Later, in a lesson on why the sky is blue', back: 'Wavelength ko guitar ki string se samajhte hain.', said: ' Khuli string chhedo, toh us par ek lambi wave banti hai.' },
  { told: 'Monday ko physics ka exam hai.', when: 'Later, when asked for more on inertia', back: 'Exam mein likho:', said: ' “Inertia is the property of a body by which it cannot by itself change its state of rest or uniform motion in a straight line.”' },
];

/** The next visit: what the teacher remembers, and the place they stopped at. */
function After({ ask }: Pick<Props, 'ask'>) {
  return (
    <section className="next" aria-labelledby="l-next">
      <div className="in">
        <Step n={6} id="l-next">Next time, it remembers you</Step>
        <p>Tell your teacher something once and later lessons can use it. You also carry on from the idea you stopped at.</p>
        <ul className="told">
          {TOLD.map((x) => (
            <li key={x.told}>
              <p className="heard" lang="hi-Latn"><span className="sr">You: </span>“{x.told}”</p>
              <div className="said">
                <i style={{ background: teacher('meera').bg }}><Portrait id="meera" box="-150 -140 300 300" /></i>
                <div><small>{x.when}</small><p lang="hi-Latn"><span className="sr">Meera: </span><mark>{x.back}</mark>{x.said}</p></div>
              </div>
            </li>
          ))}
        </ul>
        <button className="big" onClick={() => ask()}>Start a lesson</button>
        <footer>Samjhao is an AI teacher and can get things wrong, so check anything important. You can see and delete everything it remembers about you.</footer>
      </div>
    </section>
  );
}
