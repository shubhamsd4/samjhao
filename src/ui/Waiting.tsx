import { useEffect, useState, type CSSProperties } from 'react';
import { Tick } from './icons.tsx';
import './waiting.css';

const nth = (i: number) => ({ '--i': i }) as CSSProperties;
const WIDTHS = [96, 100, 92, 98, 64];
/** Lines of writing that are still to come. */
export const Bars = ({ n = 3 }: { n?: number }) => <span className="bars" aria-hidden>{WIDTHS.slice(-n).map((w, i) => <i key={i} style={{ ...nth(i), width: `${w}%` }} />)}</span>;
export const Dots = () => <span className="dots" aria-hidden><i style={nth(0)} /><i style={nth(1)} /><i style={nth(2)} /></span>;

/** Cards or questions are being made. Their own words are read out of the page, and turn into what they are waiting for. */
export function Making({ cards, from }: { cards: boolean; from: string }) {
  const [late, setLate] = useState(false), all = from.replace(/\s+/g, ' ').trim().replace(/^(?:(?:\p{Lu}{2,}|[\d.:]+) )+(?=\p{L})/u, '').split(' ').filter(Boolean), words = all.length > 30 ? [...all.slice(0, 29), `${all[29].replace(/[.,;:]$/, '')}…`] : all;
  useEffect(() => { const id = setTimeout(() => setLate(true), 14_000); return () => clearTimeout(id); }, []);
  return (
    <div className="making">
      {words.length > 2 && <p className="reads" aria-hidden>{words.map((w, i) => <span key={i} style={nth(i)}>{w} </span>)}</p>}
      {cards ? <div className="deal" aria-hidden>
        {[0, 1, 2].map((i) => <div key={i} className={`blank b${i}`} style={nth(i)}><div className="turns"><div className="front"><Bars n={3} /></div>{i === 2 && <div className="back"><Tick size={44} color="#17132e" /></div>}</div></div>)}
      </div> : <div className="asks" aria-hidden>
        <Bars n={2} />
        {['A', 'B', 'C'].map((x, i) => <div key={x} className={`row r${i}`} style={nth(i)}><b>{x}</b><i style={{ width: `${[58, 74, 46][i]}%` }} />{i === 1 && <Tick size={24} color="#17132e" />}</div>)}
      </div>}
      <h3 role="status">{late ? 'Still working on it' : cards ? 'Making your cards' : 'Making your questions'}<Dots /></h3>
    </div>
  );
}

/** The writing on a page that isn't drawn yet. */
export const Ghost = () => <div className="ghost" aria-hidden><i className="title" /><Bars n={5} /><i className="figure" /><Bars n={4} /><Bars n={5} /></div>;

/** The first page, before it is there. */
export const BlankPage = () => <div className="sheet empty paper" style={{ aspectRatio: '1 / 1.414' }} role="status"><Ghost /><span className="tag">Opening your PDF<Dots /></span></div>;

export const BlankScript = () => <div className="blank-script" role="status"><span className="tag">Getting the transcript<Dots /></span><div aria-hidden>{[0, 1, 2, 3, 4].map((i) => <p key={i} style={nth(i)}><i /><i style={{ width: `${[88, 72, 94, 60, 82][i]}%` }} /></p>)}</div></div>;
