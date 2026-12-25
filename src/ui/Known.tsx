import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.ts';
import type { Known as Fact } from '../lib/student.ts';
import type { FactType } from '../../shared/student.ts';
import { Cross } from './icons.tsx';
import './known.css';

const KINDS: [FactType, string][] = [['goal', 'Why you are learning'], ['interest', 'What you enjoy'], ['learning', 'How you like to learn'], ['plan', 'Coming up'], ['life', 'About you']];
const day = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });

/** Everything the teacher remembers about this learner, in plain sight, and each thing can be deleted. */
export function Known() {
  const [facts, setFacts] = useState<Fact[] | null>(null), [problem, setProblem] = useState(''), [asking, setAsking] = useState(false), [said, setSaid] = useState('');
  const keep = useRef<HTMLButtonElement>(null), head = useRef<HTMLHeadingElement>(null);
  const load = () => { setProblem(''); api.known().then((k) => setFacts(k.facts), () => setProblem('This can’t be shown right now. Check that the tutor is running.')); };
  useEffect(load, []);
  useEffect(() => { if (asking) keep.current?.focus(); }, [asking]);
  const drop = (f: Fact) => { setSaid(''); api.forget(f.id).then(() => { setFacts((all) => all!.filter((x) => x.id !== f.id)); setSaid('Deleted.'); head.current?.focus(); }, () => setProblem('That could not be deleted. Please try again.')); };
  const dropAll = () => { api.forgetAll().then(() => { setFacts([]); setAsking(false); setSaid('Everything is deleted.'); head.current?.focus(); }, () => setProblem('That could not be deleted. Please try again.')); };
  return (
    <div className="start known">
      <main>
        <h1 ref={head} tabIndex={-1}>What I know about you</h1>
        <p className="lead">Your teacher remembers what you tell them, to teach you in the way that suits you. You can also say “forget that” in a lesson.</p>
        {problem && <p className="wrong" role="alert">{problem} {!facts && <button className="plain" onClick={load}>Try again</button>}</p>}
        <p className="sr" aria-live="polite">{said}</p>
        {facts?.length === 0 && <p className="empty">Nothing yet. As you talk in lessons, what helps your teacher will show up here.</p>}
        {KINDS.map(([type, name]) => {
          const mine = facts?.filter((f) => f.type === type) ?? [];
          return mine.length > 0 && (
            <section key={type} aria-labelledby={`k-${type}`}>
              <h2 id={`k-${type}`}>{name}</h2>
              <ul>{mine.map((f) => (
                <li key={f.id}><div><p>{f.fact}</p><small>{f.about ? `Around ${day(f.about)}` : `You said this on ${day(f.at)}`}</small></div>
                  <button className="dot" aria-label={`Delete: ${f.fact}`} title="Delete" onClick={() => drop(f)}><Cross /></button></li>
              ))}</ul>
            </section>
          );
        })}
        {facts && !asking && <button className="all" onClick={() => setAsking(true)}>Delete everything</button>}
        {asking && (
          <div className="sure" role="group" aria-label="Delete everything?" onKeyDown={(e) => { if (e.key === 'Escape') setAsking(false); }}>
            <p>Delete everything your teacher knows about you, and how your lessons went? This can’t be undone. Your lessons stay in the list.</p>
            <div><button className="danger" onClick={dropAll}>Delete everything</button><button ref={keep} onClick={() => setAsking(false)}>Keep it</button></div>
          </div>
        )}
      </main>
    </div>
  );
}
