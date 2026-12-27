import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LANGUAGES } from '../../shared/languages.ts';
import { TEACHERS, teacher, type TeacherId } from '../../shared/teachers.ts';
import type { Visual } from '../../shared/types.ts';
import { usePage, type Page } from '../lib/page.ts';
import sample from '../lib/sample.json' with { type: 'json' };
import { fill, langTag, words } from '../lib/words.ts';
import { Portrait } from './Face.tsx';
import type { Hello } from './hello.ts';
import { Alone, Leads } from './How.tsx';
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
      <Lead {...all} />
      <Lesson {...all} />
      <Clips {...all} />
      <Talk {...all} />
      <Quiz key={now.lang} {...all} />
      <After {...all} />
    </div>
  );
}

/** Each part of the page is one step of the way. */
const Step = ({ n, id, children }: { n: number; id: string; children: string }) => <h2 id={id}><i>{n}</i>{children}</h2>;
const Said = ({ who, lang, children }: { who: TeacherId; lang: string; children: ReactNode }) => <div className="said"><i style={{ background: teacher(who).bg }}><Portrait id={who} box="-150 -140 300 300" /></i><div><span className="sr">{words(lang).named(who)}: </span>{children}</div></div>;

/** The two ways through a PDF or a video, with the pictures the real choice has. */
function Lead({ who, page }: Part) {
  return (
    <section className="lead" aria-labelledby="l-lead">
      <div className="in">
        <Step n={3} id="l-lead">{page.how}</Step>
        <p>{page.howSub}</p>
        <ul>{page.ways.map((x, i) => <li key={i}>{i ? <Alone who={who} film={false} /> : <Leads who={who} />}<div><b>{x}</b><p>{page.waysMore[i]}</p></div></li>)}</ul>
      </div>
    </section>
  );
}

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
          <Step n={4} id="l-draw">{page.lesson}</Step>
          <p>{page.lessonSub}</p>
          <ol className="lines">{lines.map((x, i) => <li key={i} className={i === n - 1 ? 'now' : i < n ? 'past' : ''}>{x}</li>)}</ol>
        </div>
        <ol className={n ? 'plan' : 'plan on'}>{page.ideas.map((x) => <li key={x}>{x}</li>)}</ol>
        <div className={n ? 'pic on' : 'pic'}><Picture visual={visual} focus={[]} reached={n} title={page.title} wait="" /></div>
      </div>
    </section>
  );
}

const COOKER = <g strokeLinecap="round" strokeLinejoin="round"><path d="M218 190 H422 V262 Q422 290 394 290 H246 Q218 290 218 262 Z" fill="#c9d3e6" stroke="#17132e" strokeWidth="7" /><path d="M206 190 Q210 150 320 146 Q430 150 434 190 Z" fill="#e6ebf5" stroke="#17132e" strokeWidth="7" /><path d="M422 206 H520" stroke="#17132e" strokeWidth="20" /><path d="M308 146 V124 H332 V146" fill="#ffc21a" stroke="#17132e" strokeWidth="6" /></g>;
/** A piece of the video, then the teacher's drawing of it, then the same piece again because they asked. It goes through once by itself, until something is tapped. */
function Clips({ who, page }: Part) {
  const [at, setAt] = useState(0), [auto, setAuto] = useState(true), [seen, setSeen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.6 }); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => {
    if (!auto || !seen || at === 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setAt(at + 1), 4000); return () => clearTimeout(t);
  }, [auto, seen, at]);
  const plays = at !== 1;
  return (
    <section className="clips" aria-labelledby="l-clip">
      <div className="in">
        <div className="top-words"><Step n={5} id="l-clip">{page.clip}</Step><p>{page.clipSub}</p></div>
        <div className={seen ? 'tv seen' : 'tv'} ref={box} aria-hidden>
          <svg key={at} viewBox="0 0 640 400">
            <rect width="640" height="400" fill={plays ? '#17132e' : '#fff'} />
            {plays ? <>
              <rect width="640" height="340" fill="#f7d98f" /><rect y="290" width="640" height="50" fill="#b5673a" />
              <g fill="#fff" stroke="#17132e" strokeWidth="6"><rect x="478" y="56" width="104" height="104" rx="8" /><path d="M530 56 V160 M478 108 H582" /></g>
              <g transform="translate(-68 0)">{COOKER}<g className="puff" fill="#fff"><circle cx="322" cy="106" r="12" /><circle cx="344" cy="88" r="16" /><circle cx="320" cy="68" r="14" /></g></g>
              <path d="M34 361 L52 372 L34 383 Z" fill="#fff" />
              <rect x="74" y="367" width="532" height="10" rx="5" fill="#5a5670" />
              {[[126, 54], [262, 96], [476, 62]].map(([x, w], i) => <rect key={x} x={x} y="367" width={w} height="10" rx="5" fill={i === 1 ? '#ffc21a' : '#a9a5bd'} />)}
              <circle className="head" cx="262" cy="372" r="11" fill="#fff" />
            </> : <>
              <g transform="translate(-68 40)">{COOKER}<path d="M225 236 Q250 226 272 236 T320 236 T368 236 T415 236 V262 Q415 283 394 283 H246 Q225 283 225 262 Z" fill="#9bd0ff" />
                <g fill="none" stroke="#c9372c" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"><path d="M264 178 V214 M253 203 L264 215 L275 203" /><path d="M320 178 V214 M309 203 L320 215 L331 203" /><path d="M376 178 V214 M365 203 L376 215 L387 203" /></g></g>
              <text x="252" y="112" textAnchor="middle" fontSize="54" fontWeight="700" fill="#2f22c9">120 °C</text>
            </>}
          </svg>
          {at === 2 && <p className="ask">{page.clipAsk}</p>}
          <i style={{ background: teacher(who).bg }}><Portrait id={who} mood="calm" box="-150 -140 300 300" /></i>
        </div>
        <ol>{page.clips.map((x, i) => <li key={i}><button aria-pressed={i === at} onClick={() => { setAuto(false); setAt(i); }}><b>{x}</b><span>{page.clipsMore[i]}</span></button></li>)}</ol>
      </div>
    </section>
  );
}

/** What learners say in the middle of a lesson, and what this teacher answers. */
function Talk({ who, lang, page }: Part) {
  return (
    <section className="talk" aria-labelledby="l-talk">
      <div className="in">
        <Step n={6} id="l-talk">{page.talk}</Step>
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
        <Step n={7} id="l-quiz">{q.quiz}</Step>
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
        <Step n={8} id="l-next">{page.next}</Step>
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
