import { useEffect, useRef, useState } from 'react';
import type { Scope } from '../../shared/study.ts';
import type { Practice as State, Study, StudyState } from '../lib/study.ts';
import { clockOf } from '../lib/words.ts';
import { language } from '../../shared/languages.ts';
import { Picture } from './MadeSlide.tsx';
import { Dots, Making } from './Waiting.tsx';
import { Close, Down, Next, Tick } from './icons.tsx';

const NAMES = (video: boolean): Record<Scope, string> => ({ line: 'This selection', page: video ? 'This minute' : 'This page', read: video ? 'Watched so far' : 'Read so far', all: video ? 'Whole video' : 'Whole PDF' });
export const placeOf = (study: Study, x: { start?: number; label?: string; page?: number; sourceId: string; name: string }) => { if (x.start !== undefined) return clockOf(x.start); const n = study.pageOf({ ...x, blocks: [] }); return `Page ${n || (x.label ?? x.page)}`; };

function Scopes({ study, s, p }: { study: Study; s: StudyState; p: State }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), names = NAMES(study.video), n = s.read.length, first = Math.min(...s.read), last = Math.max(...s.read);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>('[role=menuitemradio]')?.focus();
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener('pointerdown', out);
    return () => removeEventListener('pointerdown', out);
  }, [open]);
  const about: Record<Scope, string> = { line: s.line?.shot ? `The frame at ${clockOf(s.line.time ?? 0)}` : s.line?.text ?? '', page: study.video ? `Around ${clockOf(s.time)}` : `Page ${s.page}`, read: study.video ? `Up to ${clockOf(s.time)}` : !n ? `Page ${s.page}` : n === 1 ? `Page ${first}` : last - first + 1 === n ? `Pages ${first} to ${last}` : `${n} pages`, all: study.video ? clockOf(s.length) : `${s.pages.length} ${s.pages.length === 1 ? 'page' : 'pages'}` };
  const list = (['line', 'page', 'read', 'all'] as const).filter((x) => (x !== 'line' || s.line) && !(x === 'page' && study.video));
  const move = (e: React.KeyboardEvent, by: number) => { e.preventDefault(); const all = [...box.current!.querySelectorAll<HTMLElement>('[role=menuitemradio]')], i = all.indexOf(document.activeElement as HTMLElement); all[(i + by + all.length) % all.length]?.focus(); };
  return (
    <div className="scopes" ref={box} onKeyDown={(e) => { if (!open) return; if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); box.current?.querySelector('button')?.focus(); } if (e.key === 'ArrowDown') move(e, 1); if (e.key === 'ArrowUp') move(e, -1); }}>
      <button className="pill" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{names[p.scope]}<Down /></button>
      {open && <div role="menu" aria-label="What the questions are about">{list.map((x) => <button key={x} role="menuitemradio" aria-checked={x === p.scope} onClick={() => { setOpen(false); study.start(p.kind, x); }}><b>{names[x]}</b><span>{about[x]}</span>{x === p.scope && <Tick size={20} color="#17132e" />}</button>)}</div>}
    </div>
  );
}

/** The quiz and the flashcards. They cover the page, so the answer isn't in sight. */
export function Practice({ study, s, p }: { study: Study; s: StudyState; p: State }) {
  const cards = p.kind === 'cards', item = p.items[p.i], shown = p.at === 'shown', panel = useRef<HTMLElement>(null), silent = s.text || s.muted || s.mic === 'blocked', right = p.right.filter((x) => x).length;
  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, [p.kind, p.at === 'done']);
  const source = item && <button className="from" onClick={() => study.show(item.cite)}><b>{placeOf(study, item.cite)}</b>{item.cite.quote && <q>{item.cite.quote}</q>}</button>;
  return (
    <section className="practice" ref={panel} tabIndex={-1} aria-label={cards ? 'Flashcards' : 'Quiz'}>
      <header><h2>{cards ? 'Flashcards' : 'Quiz'}</h2><Scopes study={study} s={s} p={p} />
        {item && p.at !== 'done' && <><span className="count">{p.i + 1} of {p.items.length}</span><div className="bars-row" aria-hidden>{p.items.map((x, i) => <i key={x.id} className={i < p.i || (i === p.i && shown) ? 'did' : i === p.i ? 'now' : ''} />)}</div></>}
        <button className="round" aria-label="Close" onClick={() => study.clear()}><Close /></button></header>
      {p.at === 'loading' && <Making key={p.kind + p.scope} cards={cards} from={(p.scope === 'line' && s.line?.text) || (study.video ? (s.lesson?.sources[0]?.moments ?? []).filter((m) => m.end > s.time - 20).slice(0, 4).map((m) => m.text).join(' ') : study.textOf(s.page))} />}
      {p.at === 'empty' && <div className="middle"><h3>{s.caption || 'No questions came from this part.'}</h3><div className="next-row"><button className="ink" onClick={() => study.again()}>Try again</button></div></div>}
      {item && !cards && (p.at === 'ask' || shown) && <div className={item.visual ? 'q seen' : 'q'} key={item.id}>
        <h3>{item.ask.caption}</h3>
        {item.visual && <div className="model-box"><Picture visual={item.visual} focus={[]} reached={shown ? 2 : 1} title={item.ask.caption} wait="Loading" lang={language(s.lesson?.lang ?? 'en').id} /></div>}
        <ol>{item.options.map((o, i) => { const good = shown && i === item.answer, mine = shown && i === p.picks[p.i] && !good; return <li key={i}><button disabled={shown} className={good ? 'right' : mine ? 'mine' : shown ? 'off' : ''} onClick={() => study.pick(i)}><b>{'ABC'[i]}</b><span>{o}</span>{good && <em><Tick size={24} color="#17132e" />Correct</em>}{mine && <em>Your answer</em>}</button></li>; })}</ol>
        {shown && <><p className="why">{item.back.caption}</p><div className="next-row">{source}<button className="ink" autoFocus onClick={() => study.next()}>{p.i + 1 < p.items.length ? 'Next' : 'See result'}</button></div></>}
      </div>}
      {item && cards && (p.at === 'ask' || p.at === 'marking' || shown) && <div className="q" key={item.id}>
        <div className={`stack${p.items.length - p.i > 1 ? ' two' : ''}${p.items.length - p.i > 2 ? ' three' : ''}`}><button className={shown ? 'flash turned' : 'flash'} disabled={p.at === 'marking'} onClick={() => (shown ? undefined : study.flip())}><small>{shown ? 'Answer' : 'Question'}</small>{shown && <em>{item.ask.caption}</em>}<span>{shown ? item.back.caption : item.ask.caption}</span></button></div>
        {!shown && <p className="tip" role="status">{p.at === 'marking' ? <>Checking your answer<Dots /></> : silent ? 'Think of the answer, then tap the card' : 'Say your answer, or tap the card'}</p>}
        {shown && <div className="next-row">{source}{p.self ? <div className="pair"><button className="white" onClick={() => study.knew(false)}>Show again</button><button className="ink" onClick={() => study.knew(true)}>I know this</button></div> : <button className="ink" autoFocus onClick={() => study.next()}>{p.i + 1 < p.items.length ? 'Next' : 'See result'}</button>}</div>}
      </div>}
      {p.at === 'done' && <div className="result">
        <h3><b>{right} of {p.items.length}</b>{cards ? 'cards you know' : 'correct'}</h3>
        {right < p.items.length && <><h4>Look again</h4><ul>{p.items.map((x, i) => p.right[i] ? null : <li key={x.id}><button onClick={() => study.show(x.cite)}><b>{placeOf(study, x.cite)}</b><span>{x.ask.caption}</span><Next /></button></li>)}</ul></>}
        <div className="next-row"><button className="ink" autoFocus onClick={() => study.clear()}>{study.video ? 'Back to video' : 'Back to page'}</button><button className="white" onClick={() => study.again()}>Try again</button></div>
      </div>}
    </section>
  );
}
