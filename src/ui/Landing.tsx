import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LANGUAGES } from '../../shared/languages.ts';
import { TEACHERS, teacher, type TeacherId } from '../../shared/teachers.ts';
import type { Visual } from '../../shared/types.ts';
import { usePage, type Page } from '../lib/page.ts';
import sample from '../lib/sample.json' with { type: 'json' };
import { fill, langTag, words } from '../lib/words.ts';
import { Portrait } from './Face.tsx';
import type { Hello } from './hello.ts';
import { KindIcon, Next, Tick } from './icons.tsx';
import { Picture } from './MadeSlide.tsx';
import { Scene } from './Scene.tsx';
import './landing.css';

interface Props { who: TeacherId; lang: string; hello: Hello; pickTeacher: (t: TeacherId) => void; pickLang: (l: string) => void; ask: (what?: { text?: string; file?: boolean }) => void }
type Part = Props & { page: Page };

/** Under the chat box: what happens to someone who uses it, in order. All of it is in the chosen language and in the chosen teacher's way of talking. */
export function Landing(p: Props) {
  const now = usePage(p.lang);
  if (!now) return null;
  const all = { ...p, ...now };
  return (
    <div className="landing" lang={langTag(now.lang)}>
      <section className="concept" id="how" tabIndex={-1} aria-labelledby="l-what">
        <div className="card">
          <h2 id="l-what">{now.page.card}</h2>
          <Scene who={p.who} lang={now.lang} page={now.page} hello={p.hello} />
        </div>
      </section>
      <Bring {...all} />
      <People {...all} />
      <Lesson {...all} />
      <Talk {...all} />
      <Quiz key={now.lang} {...all} />
      <After {...all} />
    </div>
  );
}

/** Each part of the page is one step of the way. */
const Step = ({ n, id, children }: { n: number; id: string; children: string }) => <h2 id={id}><i>{n}</i>{children}</h2>;
const Said = ({ who, lang, children }: { who: TeacherId; lang: string; children: ReactNode }) => <div className="said"><i style={{ background: teacher(who).bg }}><Portrait id={who} box="-150 -140 300 300" /></i><div><span className="sr">{words(lang).named(who)}: </span>{children}</div></div>;

/** The lesson moves on as the page is scrolled: first the plan, then one more sentence and one more part of the drawing each time. */
function Lesson({ who, page }: Part) {
  const lines = page.by[who].lines, box = useRef<HTMLElement>(null), [n, setN] = useState(0), all = lines.length + 1;
  useEffect(() => {
    const move = () => { const r = box.current!.getBoundingClientRect(); setN(Math.max(0, Math.min(all - 1, Math.floor((-r.top / Math.max(1, r.height - innerHeight)) * all)))); };
    move(); addEventListener('scroll', move, { passive: true }); addEventListener('resize', move);
    return () => { removeEventListener('scroll', move); removeEventListener('resize', move); };
  }, [all]);
  const visual = useMemo(() => ({ ...sample.visual, labels: page.labels, svg: sample.visual.labels.reduce((svg, x, i) => svg.replace(`>${x}<`, () => `>${page.labels[i]}<`), sample.visual.svg) }) as Visual, [page]);
  return (
    <section className="play" ref={box} aria-labelledby="l-draw">
      <div className="stage">
        <div className="say">
          <Step n={3} id="l-draw">{page.lesson}</Step>
          <p>{page.lessonSub}</p>
          <ol className="lines">{lines.map((x, i) => <li key={i} className={i === n - 1 ? 'now' : i < n ? 'past' : ''}>{x}</li>)}</ol>
        </div>
        <ol className={n ? 'plan' : 'plan on'}>{page.ideas.map((x) => <li key={x}>{x}</li>)}</ol>
        <div className={n ? 'pic on' : 'pic'}><Picture visual={visual} focus={[]} reached={n} title={page.title} wait="" /></div>
      </div>
    </section>
  );
}

/** What learners say in the middle of a lesson, and what this teacher answers. */
function Talk({ who, lang, page }: Part) {
  return (
    <section className="talk" aria-labelledby="l-talk">
      <div className="in">
        <Step n={4} id="l-talk">{page.talk}</Step>
        <p>{page.talkSub}</p>
        <ul>{page.heard.map((x, i) => <li key={i}><p className="heard">“{x}”</p><Said who={who} lang={lang}><p>{page.by[who].said[i]}</p></Said></li>)}</ul>
      </div>
    </section>
  );
}

function Quiz({ page: q }: Part) {
  const [mine, setMine] = useState<number | null>(null), done = mine !== null, answer = sample.quiz.answer;
  return (
    <section className="check" aria-labelledby="l-quiz">
      <div className="in">
        <Step n={5} id="l-quiz">{q.quiz}</Step>
        <p>{q.quizSub}</p>
        <h3>{q.ask}</h3>
        <div className="options">{q.options.map((o, i) => (
          <button key={i} disabled={done} className={done ? (i === answer ? 'right' : i === mine ? 'mine' : 'off') : ''} onClick={() => setMine(i)}><b>{o}</b><span>{'ABC'[i]}{done && i === answer && <Tick size={32} />}</span></button>
        ))}</div>
        <p className="after" role="status">{done && (mine === answer ? q.right : q.wrong)}</p>
      </div>
    </section>
  );
}

/** Tapping a face chooses that teacher and lets them say hello. The choice under the chat box is the same one. */
function People({ who, lang, page, hello, pickTeacher, pickLang }: Part) {
  const t = words(lang);
  return (
    <section className="people" aria-labelledby="l-who">
      <div className="in">
        <Step n={2} id="l-who">{page.people}</Step>
        <p>{page.peopleSub}</p>
        <div className="faces" role="group" aria-label={t.who}>{TEACHERS.map((x) => (
          <button key={x.id} aria-pressed={x.id === who} style={{ background: x.bg }} onClick={() => { pickTeacher(x.id); hello.meet(x.id); }}>
            <span className="who"><b>{t.named(x.id)}</b><span>{t[x.id]}</span></span>
            <Portrait id={x.id} talking={x.id === who && hello.talking} mouth={hello.mouth} box="-150 -150 300 420" />
            {x.id === who && <i><Tick size={14} /></i>}
          </button>
        ))}</div>
        <p className="line" aria-live="polite">{hello.line}</p>
        <div className="tongues" role="group" aria-label="Languages">{LANGUAGES.map((l) => <button key={l.id} lang={langTag(l.id)} aria-pressed={l.id === lang} onClick={() => pickLang(l.id)}>{l.name}</button>)}</div>
      </div>
    </section>
  );
}

function Bring({ page, ask }: Part) {
  const go = { topic: () => ask({ text: page.question }), pdf: () => ask({ file: true }), video: () => ask(), voice: () => ask({ file: true }) };
  return (
    <section className="bring" aria-labelledby="l-bring">
      <div className="in">
        <Step n={1} id="l-bring">{page.bring}</Step>
        <p>{page.bringSub}</p>
        <ul>{(['topic', 'pdf', 'video', 'voice'] as const).map((of, i) => <li key={of}><button onClick={go[of]}><i><KindIcon of={of} /></i><span><b>{page.rows[i]}</b><span>{fill(page.more[i], { question: page.question })}</span></span><Next /></button></li>)}</ul>
      </div>
    </section>
  );
}

/** The next visit: what the teacher remembers, and the place they stopped at. */
function After({ who, lang, page, ask }: Part) {
  return (
    <section className="next" aria-labelledby="l-next">
      <div className="in">
        <Step n={6} id="l-next">{page.next}</Step>
        <p>{page.nextSub}</p>
        <ul className="told">{page.told.map((x, i) => (
          <li key={i}><p className="heard">“{x}”</p><Said who={who} lang={lang}><small>{page.when[i]}</small><p><mark>{page.by[who].back[i].mark}</mark> {page.by[who].back[i].rest}</p></Said></li>
        ))}</ul>
        <button className="big" onClick={() => ask()}>{page.start}</button>
        <footer>{page.footer}</footer>
      </div>
    </section>
  );
}
