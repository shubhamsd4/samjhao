/** The owner's page: who used Samjhao, for what, and how it went. The server answers only the owner. */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { enter } from '../lib/account.ts';
import { about, again, checked, dayName, dayOf, endings, inGroup, inPeriod, inWay, levelOf, middle, mins, nameOf, retention, some, studied, sum, usd, when, type Cell, type Group, type Period, type View, type Way } from '../lib/dash.ts';
import { ENDS, type Dash as All, type End, type How, type Person, type Said, type Taken } from '../../shared/dash.ts';
import { TEACHERS, teacher } from '../../shared/teachers.ts';
import { Google } from './icons.tsx';
import './dash.css';

type State = { is: 'loading' | 'closed' | 'failed' } | { is: 'in'; all: All };
const HOW: Record<How, string> = { first: 'Right first time', second: 'Right on the second try', missed: 'Got it wrong', skipped: 'Skipped', known: 'Already knew it', asked: 'No answer', later: 'Not reached' };
const MANNER = { meera: 'Patient and calm', kabir: 'Like a friend', zoya: 'Straight to the point', rao: 'Strict and exact', dadi: 'Teaches with stories' };
const BARS = 90, PAGE = 40;

const watchHash = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
const link = (id: string) => `#/dashboard/people/${id}`;

export default function Dash() {
  const hash = useSyncExternalStore(watchHash, () => location.hash), [state, setState] = useState<State>({ is: 'loading' });
  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/owner/dash');
      setState(r.status === 404 ? { is: 'closed' } : r.ok ? { is: 'in', all: await r.json() as All } : { is: 'failed' });
    } catch { setState({ is: 'failed' }); }
  }, []);
  useEffect(() => { document.title = 'Samjhao dashboard'; void load(); return () => { document.title = 'Samjhao'; }; }, [load]);
  // Another screen starts at its top.
  useEffect(() => { scrollTo(0, 0); }, [hash]);

  const people = hash.startsWith('#/dashboard/people'), one = hash.match(/^#\/dashboard\/people\/([\w-]+)$/)?.[1];
  return (
    <div className="dash">
      <div className="dash-in">
        <header className="dash-top">
          <a className="dash-brand" href="#/"><img src="/icon.svg" width="32" height="32" alt="" />Samjhao</a>
          {state.is === 'in' && <>
            <nav aria-label="Dashboard"><a href="#/dashboard" aria-current={people ? undefined : 'page'}>Overview</a><a href="#/dashboard/people" aria-current={people ? 'page' : undefined}>People</a></nav>
            <button className="dash-now" onClick={() => void load()} title="Get the newest numbers">{when(state.all.now, state.all.now)}<span>Refresh</span></button>
          </>}
        </header>
        {state.is === 'in' ? (one ? <One key={one} all={state.all} id={one} /> : people ? <People all={state.all} /> : <Overview all={state.all} />) : <Door state={state.is} again={load} />}
      </div>
    </div>
  );
}

function Door({ state, again }: { state: 'loading' | 'closed' | 'failed'; again: () => void }) {
  if (state === 'loading') return <p className="dash-door" role="status">Loading…</p>;
  if (state === 'failed') return <div className="dash-door"><h1>The numbers could not be loaded</h1><button className="dash-go" onClick={again}>Try again</button></div>;
  return <div className="dash-door"><h1>This page is private</h1><p>Log in with the owner’s Google account to open it.</p><button className="dash-go" onClick={() => enter('#/dashboard')}><Google />Log in with Google</button></div>;
}

/** What is shown of the lessons, and what changing it starts anew. */
const PERIODS: [Period, string][] = [['all', 'All time'], ['week', '7 days'], ['today', 'Today']];
const GROUPS: [Group, string][] = [['all', 'Everyone'], ['in', 'Signed in'], ['guest', 'Guests']];
const WAYS: [Way, string][] = [['all', 'Both'], ['teach', 'Teach me'], ['study', 'Study with me']];
function Pick<T extends string>({ label, of, value, pick }: { label: string; of: [T, string][]; value: T; pick: (x: T) => void }) {
  return <div className="dash-seg" role="group" aria-label={label}>{of.map(([id, name]) => <button key={id} aria-pressed={id === value} onClick={() => pick(id)}>{name}</button>)}</div>;
}

function Overview({ all }: { all: All }) {
  const [period, setPeriod] = useState<Period>('all'), [group, setGroup] = useState<Group>('all'), [way, setWay] = useState<Way>('all');
  const by = useMemo(() => new Map(all.people.map((p) => [p.id, p])), [all]);
  const ls = all.lessons.filter((l) => inPeriod(l.at, period, all.now) && inGroup(by.get(l.who), group) && inWay(l, way));
  const people = new Set(ls.map((l) => l.who)).size;
  return <>
    <div className="dash-head"><h1>How people use Samjhao</h1><Pick label="How" of={WAYS} value={way} pick={setWay} /><Pick label="When" of={PERIODS} value={period} pick={setPeriod} /><Pick label="Who" of={GROUPS} value={group} pick={setGroup} /></div>
    <Hero key={period + group + way} ls={ls} all={all} by={by} />
    <Facts of={[['People', people, 'You and family left out'], ...numbers(ls, way)]} />
    <Lessons key={`l${period}${group}${way}`} ls={ls} all={all} by={by} />
    <Back all={all} period={period} group={group} way={way} />
    <Teachers ls={ls} everyone />
    <p className="dash-note">${all.spent.toFixed(2)} of the ${all.limit} limit spent, your own lessons included.{all.reply !== null && ` The teacher writes a typical reply in ${(all.reply / 1000).toFixed(1)} seconds.`}</p>
  </>;
}

function Hero({ ls, all, by }: { ls: Taken[]; all: All; by: Map<string, Person> }) {
  const top = ls.reduce<Taken | null>((a, b) => (!a || b.minutes > a.minutes ? b : a), null), [at, setAt] = useState<string | null>(null), look = ls.find((l) => l.id === at) ?? top;
  const shown = ls.slice(-BARS), total = Math.round(sum(ls, (l) => l.minutes)), most = Math.max(1, ...shown.map((l) => l.minutes));
  const more = (l: Taken) => `${when(l.at, all.now)}. ${l.spoke ? `Spoke ${some(l.spoke, 'time')}` : 'Never spoke'}. ${ENDS[l.end]}. ${nameOf(by.get(l.who), all.lessons)}`;
  return (
    <section className="dash-hero" aria-label="Time spent learning">
      <div className="dash-total"><b>{total}</b><span>{total === 1 ? 'minute' : 'minutes'} in {some(ls.length, 'lesson')}</span><p>{top && top.minutes >= 0.05 ? `${ls.length === 1 ? 'The only lesson was' : 'The longest single lesson was'} ${mins(top.minutes)}, on “${top.title}”` : ''}</p></div>
      <div className="dash-wave">
        <div className="dash-key"><h2>{ls.length > BARS ? `The latest ${BARS} lessons` : 'Every lesson'}, in order. Taller is longer</h2><p><span><i />Left early</span><span><i className="gold" />Reached the end</span></p></div>
        <div className="dash-bars">{shown.map((l) => <button key={l.id} aria-label={`${mins(l.minutes)}, ${l.title} ${more(l)}`} onMouseEnter={() => setAt(l.id)} onFocus={() => setAt(l.id)} onClick={() => setAt(l.id)}><i className={l.end === 'end' ? 'gold' : ''} style={{ height: `${(100 * l.minutes) / most}%` }} /></button>)}</div>
        <div className="dash-look"><b>{look ? `${mins(look.minutes)}, ${look.title}` : 'No lessons here'}</b><span>{look ? more(look) : 'Pick another time or group.'}</span></div>
      </div>
    </section>
  );
}

/** The numbers beside the first one. Reading or watching with the teacher near is about other things than a lesson is. */
function numbers(ls: Taken[], way: Way): [string, ReactNode, string][] {
  const n = ls.length, q = checked(ls), long = ls.map((l) => l.minutes), of = `of ${some(n, 'lesson')}`;
  const typical: [string, ReactNode, string] = [n === 1 ? 'Lesson length' : 'Typical lesson', n ? mins(middle(long)) : 'None', n > 1 ? 'Half are shorter than this' : n ? 'The only lesson here' : 'No lesson in this time'];
  if (way !== 'study') return [typical, ['Left in 30 seconds', long.filter((m) => m < 0.5).length, of], ['Right first time', q.first, q.all ? `of ${some(q.all, 'idea')} checked` : 'None checked yet'], ['Reached the end', ls.filter((l) => l.end === 'end').length, of]];
  const s = studied(ls);
  return [typical, ['Got through', s.far === null ? 'Unknown' : `${Math.round(100 * s.far)}%`, s.far === null ? 'No pages or minutes kept yet' : 'Of the PDF or video, typically'], ['Asked for help', s.asked, `${of}, ${some(s.questions, 'question')}`],
    ['Took an offer of help', s.took, s.offered ? `of ${s.offered} the teacher made` : 'None noted yet'], ['Quiz answers right', q.first, q.all ? `of ${q.all}` : 'No quiz answered yet']];
}

function Facts({ of }: { of: [string, ReactNode, string][] }) {
  return <section className="dash-facts" aria-label="Key numbers">{of.map(([label, value, more]) => <div key={label}><span>{label}</span><b>{value}</b><span>{more}</span></div>)}</section>;
}

const Down = () => <svg className="dash-down" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** `by` is there when the lessons are of more than one person. */
function Lessons({ ls, all, by }: { ls: Taken[]; all: All; by?: Map<string, Person> }) {
  const [end, setEnd] = useState<End | 'all'>('all'), [open, setOpen] = useState<string | null>(null), [n, setN] = useState(PAGE);
  const rows = ls.filter((l) => end === 'all' || l.end === end).reverse(), chips: [End | 'all', string, number][] = [['all', 'All', ls.length], ...endings(ls).map((x): [End, string, number] => [x.id, ENDS[x.id], x.n])];
  return (
    <section className="dash-part">
      <div><h2>Lessons</h2><p>Newest first. Open one to see how it went.</p></div>
      {!!ls.length && <div className="dash-chips" role="group" aria-label="How it ended">{chips.map(([id, name, k]) => <button key={id} aria-pressed={id === end} onClick={() => { setEnd(id); setOpen(null); }}>{name} <b>{k}</b></button>)}</div>}
      {rows.length ? <div className="dash-lessons">
        <div className="dash-lh" aria-hidden="true"><span>Lesson</span><span>{by ? 'Person' : 'Activity'}</span><span>When</span><span>Teacher</span><span>Minutes</span><span>How it ended</span><span /></div>
        {rows.slice(0, n).map((l) => { const on = open === l.id; return (
          <div key={l.id} className={on ? 'on' : ''}>
            <button className="dash-lr" aria-expanded={on} onClick={() => setOpen(on ? null : l.id)}>
              <span><b>{l.title}</b><small>{about(l)}</small></span><span>{by ? nameOf(by.get(l.who), all.lessons) : l.spoke ? `Spoke ${some(l.spoke, 'time')}` : 'Never spoke'}</span><span>{when(l.at, all.now)}</span><span>{teacher(l.teacher).name}</span><span>{l.minutes.toFixed(1)}</span><span>{ENDS[l.end]}</span><Down />
            </button>
            {on && <Detail l={l} now={all.now} person={!!by} />}
          </div>
        ); })}
        {rows.length > n && <button className="dash-more" onClick={() => setN(n + PAGE)}>Show {Math.min(PAGE, rows.length - n)} more</button>}
      </div> : <p>No lessons here yet.</p>}
    </section>
  );
}

function Detail({ l, now, person }: { l: Taken; now: number; person: boolean }) {
  const [said, setSaid] = useState<Said[] | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let on = true;
    fetch(`/api/owner/said/${l.id}`).then(async (r) => { if (!r.ok) throw new Error(); const x = await r.json() as { said: Said[] }; if (on) setSaid(x.said); }).catch(() => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [l.id]);
  const got = l.ideas.filter((i) => ['first', 'second', 'missed'].includes(i.how)).length, skipped = l.ideas.filter((i) => i.how === 'skipped').length;
  const title = l.self ? (l.ideas.length ? 'Questions they tried' : 'No questions tried') : !l.ideas.length ? 'No ideas were planned' : got ? `Answered ${got} of ${some(l.ideas.length, 'idea')}${skipped ? `, skipped ${skipped}` : ''}` : `${some(l.ideas.length, 'idea')} planned, none answered`;
  return (
    <div className="dash-ld">
      <div>
        <h3>{title}</h3>
        <ul>{l.ideas.map((i, k) => <li key={k} className={i.how}><i /><span>{i.text}</span><span>{HOW[i.how]}</span></li>)}</ul>
        {l.typed && <p>They typed: {l.typed}</p>}
        {!!l.study?.offered && <p>The teacher offered help {some(l.study.offered, 'time')}. They took it {some(l.study.took, 'time')}.</p>}
        {l.n && l.of && <p>Got to {l.kind === 'video' ? 'minute' : 'page'} {l.n} of {l.of}.</p>}
        <p>{levelOf(l)}</p>
        {person && <a href={link(l.who)}>See this person</a>}
      </div>
      <div>
        <h3>What was said</h3>
        {failed ? <p>The conversation could not be loaded.</p> : !said ? <p role="status">Loading…</p> : said.length ? <ol className="dash-said" tabIndex={0} aria-label="What was said">{said.map((s, k) => <li key={k} className={s.who} title={when(s.at, now)}>{s.who !== 'note' && <small>{s.who === 'them' ? 'Learner' : teacher(l.teacher).name}</small>}<span dir="auto">{s.text}</span></li>)}</ol> : <p>There is no conversation to show.</p>}
      </div>
    </div>
  );
}

const shade = (p: number) => (p >= 0.6 ? 's5' : p >= 0.38 ? 's4' : p >= 0.25 ? 's3' : p >= 0.1 ? 's2' : 's1');
const pct = (c: Cell) => `${Math.round(100 * c.share)}%`;

function Back({ all: every, period, group, way }: { all: All; period: Period; group: Group; way: Way }) {
  const all = useMemo(() => ({ ...every, lessons: every.lessons.filter((l) => inWay(l, way)) }), [every, way]);
  const [view, setView] = useState<View>('day'), next = view === 'week' ? 'week' : 'day';
  const k = useMemo(() => {
    const first = new Map<string, number>(); for (const l of all.lessons) if (!first.has(l.who)) first.set(l.who, l.at);
    return retention(all.people.filter((p) => first.has(p.id) && inGroup(p, group) && inPeriod(first.get(p.id)!, period, all.now)), all.lessons, view, all.now);
  }, [all, period, group, view]);
  const key = k.average[1], there = key.kind === 'share', dots = k.average.map((c, i) => ({ c, i, x: (100 * (i + 0.5)) / k.cols.length, y: 100 - 100 * c.share })).filter((d) => d.c.kind === 'share');
  const cell = (c: Cell, i: number) => (c.kind === 'share' ? <td key={i} className={shade(c.share)}><b>{pct(c)}</b><small>{c.n} of {c.of}</small></td> : <td key={i} className={c.kind}>{{ now: view === 'week' ? 'This week' : 'Today', unknown: 'Unknown', later: <span className="sr">Still to come</span>, empty: <span className="sr">Nothing finished yet</span> }[c.kind]}</td>);
  const people = (n: number) => some(n, 'person', 'people');
  return (
    <section className="dash-part">
      <div className="dash-head"><div><h2>Do they come back?</h2><p>People who started another lesson{way === 'study' ? ' this way' : ''} {view === 'week' ? 'in that week' : 'on that day'}, or later</p></div><Pick label="Count by" of={[['day', 'By day'], ['week', 'By week']]} value={view} pick={setView} /></div>
      {k.rows.length ? <div className="dash-back">
        <div>
          <div className="dash-big">{there ? pct(key) : 'Not yet'}</div><b>{there ? `came back the next ${next} or later` : k.ready ? `the first number is ready on ${k.ready}` : 'these guests can’t be matched to a later visit'}</b>
          <div className="dash-line" role="img" aria-label={`Share who came back. ${dots.map((d) => `${k.cols[d.i]} ${pct(d.c)}`).join(', ')}`}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={dots.map((d) => `${d.x},${d.y}`).join(' ')} /></svg>
            {dots.map((d) => <span key={d.i} className={d.i === 1 ? 'next' : ''} style={{ left: `${d.x}%`, top: `${d.y}%` }}><i /><b>{pct(d.c)}</b></span>)}
          </div>
          <div className="dash-cols" aria-hidden="true">{k.cols.map((c) => <span key={c}>{c}</span>)}</div>
        </div>
        <div className="dash-grid" tabIndex={0} role="region" aria-label="Who came back, by the day of their first lesson">
          <table>
            <thead><tr><th scope="col">First lesson</th><th scope="col">People</th>{k.cols.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
            <tbody>
              <tr className="mean"><th scope="row">Average</th><td>{k.average[0].of}</td>{k.average.map(cell)}</tr>
              {k.rows.map((r) => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.size}</td>{r.cells.map(cell)}</tr>)}
            </tbody>
          </table>
          <p>{[k.sameDay && `${people(k.sameDay)} came back later on their first day, which still counts as ${view === 'week' ? 'Week' : 'Day'} 0.`, k.unknown && `${people(k.unknown)} can’t be matched to a later visit, so they are left out of the average.`, `A ${next} that is not over is left out too.`].filter(Boolean).join(' ')}</p>
        </div>
      </div> : <p>Nobody started here yet.</p>}
    </section>
  );
}

function Teachers({ ls, everyone = false }: { ls: Taken[]; everyone?: boolean }) {
  const shown = TEACHERS.filter((t) => everyone || ls.some((l) => l.teacher === t.id));
  if (!shown.length) return null;
  return (
    <section className="dash-card">
      <div><h2>Teachers</h2><p>{everyone ? 'Who people learned from, and how long they stayed' : 'Who they learned from, and for how long'}</p></div>
      <div className="dash-teachers">{shown.map((t) => {
        const g = ls.filter((l) => l.teacher === t.id), m = sum(g, (l) => l.minutes), q = checked(g), n = new Set(g.map((l) => l.who)).size;
        return <div key={t.id}>
          <div><i aria-hidden="true" style={{ background: t.bg }}>{t.name[0]}</i><p><b>{t.name}</b><span>{MANNER[t.id]}</span></p></div>
          <strong>{g.length ? some(g.length, 'lesson') : 'None yet'}</strong>
          {!!g.length && <p><span>{everyone ? `${some(n, 'person', 'people')}, ${mins(m)}` : `${mins(m)} in all`}</span><span>{g.length > 1 ? 'Typical lesson' : 'It lasted'} {mins(middle(g.map((l) => l.minutes)))}</span><span>{q.all ? `${q.first} of ${q.all} right first time` : 'No questions settled'}</span></p>}
        </div>;
      })}</div>
    </section>
  );
}

function People({ all }: { all: All }) {
  const [group, setGroup] = useState<Group>('all'), [sort, setSort] = useState<'min' | 'late'>('min');
  const rows = useMemo(() => all.people.map((p) => {
    const ls = all.lessons.filter((l) => l.who === p.id);
    return { p, ls, m: sum(ls, (l) => l.minutes), first: Math.min(p.signed ?? Infinity, ...ls.map((l) => l.at)), last: Math.max(p.signed ?? 0, ...ls.map((l) => l.last)), q: checked(ls) };
  }), [all]);
  const shown = rows.filter((r) => inGroup(r.p, group)).sort((a, b) => (sort === 'min' ? b.m - a.m || b.last - a.last : b.last - a.last)), guests = all.people.some((p) => !p.signed);
  return <>
    <div className="dash-head"><div><h1>People</h1><p>{guests ? 'Guests are counted by browser, so one person can be here twice.' : 'Everyone here has logged in.'}</p></div><Pick label="Who" of={GROUPS} value={group} pick={setGroup} /><Pick label="Sort by" of={[['min', 'Most minutes'], ['late', 'Most recent']]} value={sort} pick={setSort} /></div>
    {shown.length ? <div className="dash-grid" tabIndex={0} role="region" aria-label="People"><table className="dash-people">
      <thead><tr><th scope="col">Person</th><th scope="col">Lessons</th><th scope="col">Minutes</th><th scope="col">Right first time</th><th scope="col">First seen</th><th scope="col">Last here</th><th scope="col">Cost</th></tr></thead>
      <tbody>{shown.map(({ p, ls, m, first, last, q }) => <tr key={p.id}><th scope="row"><a href={link(p.id)}><b>{nameOf(p, all.lessons)}</b><small>{p.signed ? p.email : 'Never signed in'}</small></a></th><td>{ls.length}</td><td>{m.toFixed(1)}</td><td>{q.all ? `${q.first} of ${q.all}` : 'None asked'}</td><td>{when(first, all.now)}</td><td>{when(last, all.now)}</td><td>{usd(p.usd)}</td></tr>)}</tbody>
    </table></div> : <p>Nobody here yet.</p>}
  </>;
}

function One({ all, id }: { all: All; id: string }) {
  const [period, setPeriod] = useState<Period>('all'), [way, setWay] = useState<Way>('all'), title = useRef<HTMLHeadingElement>(null), p = all.people.find((x) => x.id === id);
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);
  const low = (at: number) => when(at, all.now).replace(/^(Today|Yesterday)/, (x) => x.toLowerCase());
  const back = <a className="dash-all" href="#/dashboard/people">All people</a>;
  if (!p) return <div className="dash-head"><div>{back}<h1>This person was not found</h1><p>They may have deleted their account.</p></div></div>;
  const every = all.lessons.filter((l) => l.who === id), ls = every.filter((l) => inPeriod(l.at, period, all.now) && inWay(l, way)), came = again(every), by = new Map([[id, p]]);
  const last = every.length ? Math.max(...every.map((l) => l.last)) : 0, first = every[0];
  const [big, more] = !first ? ['No lesson yet', 'They logged in and have not started one.'] : came.days ? [`Yes, ${came.days === 1 ? 'the next day' : `${came.days} days later`}`, `Their last lesson was on ${dayName(dayOf(every.at(-1)!.at))}.`] : came.same ? ['Yes, the same day', 'They left and started another lesson later that day.'] : !p.known ? ['Unknown', 'This guest was not saved, so a return can’t be matched.'] : ['Not yet', every.length > 1 ? `All ${every.length} lessons were in one visit.` : 'They have taken one lesson.'];
  return <>
    <div className="dash-head">
      <div>{back}<h1 ref={title} tabIndex={-1}>{nameOf(p, all.lessons)}</h1><p>{p.signed ? `${p.email ? `${p.email}. ` : ''}Signed in ${low(p.signed)}` : 'Never signed in, so there is no name or email'}</p></div>
      {every.some((l) => l.self) && <Pick label="How" of={WAYS} value={way} pick={setWay} />}
      <Pick label="When" of={PERIODS} value={period} pick={setPeriod} />
      <span className="dash-select"><select aria-label="Person" value={id} onChange={(e) => { location.hash = link(e.target.value); }}>{all.people.map((x) => <option key={x.id} value={x.id}>{nameOf(x, all.lessons)}</option>)}</select><Down /></span>
    </div>
    <Hero key={period + way} ls={ls} all={all} by={by} />
    <Facts of={[...numbers(ls, way), ['Cost, all time', usd(p.usd), p.usd === null ? 'It was not kept' : every.length ? `${usd(p.usd / every.length)} a lesson` : 'No lesson yet']]} />
    <Lessons key={`l${period}${way}`} ls={ls} all={all} />
    <section className="dash-part"><h2>Did they come back?</h2><div><div className="dash-big">{big}</div>{first && <b>First lesson {low(first.at)}. Last here {low(last)}.</b>}<p>{more}</p></div></section>
    <Teachers ls={ls} />
  </>;
}
