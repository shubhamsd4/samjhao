import { useRef, useState, type PointerEvent } from 'react';
import type { State, Tutor } from '../lib/tutor.ts';
import { boxOf } from '../lib/sketch.ts';
import type { words } from '../lib/words.ts';

type Guess = NonNullable<State['guess']>;

/** A clear sheet over the picture. The learner draws on it, and the drawing stays when the outcome appears. */
export function Board({ guess, svg, tutor, label }: { guess: Guess; svg: string; tutor: Tutor; label: string }) {
  const ref = useRef<SVGSVGElement>(null), line = useRef<string[]>([]), [now, setNow] = useState(''), [w, h] = boxOf(svg);
  const at = (e: PointerEvent) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ref.current!.getScreenCTM()!.inverse()); return `${Math.round(Math.min(w, Math.max(0, p.x)))} ${Math.round(Math.min(h, Math.max(0, p.y)))}`; };
  const down = (e: PointerEvent) => { if (!guess.open || !e.isPrimary || e.button) return; e.currentTarget.setPointerCapture(e.pointerId); line.current = [at(e)]; setNow(`M${at(e)}l0 0`); };
  const move = (e: PointerEvent) => { if (!line.current.length || !e.isPrimary) return; const p = at(e); if (p !== line.current.at(-1)) { line.current.push(p); setNow('M' + line.current.join('L')); } };
  const up = () => { if (!line.current.length) return; tutor.drew(line.current.length > 1 ? 'M' + line.current.join('L') : `M${line.current[0]}l0 0`); line.current = []; setNow(''); };
  const all = [...guess.marks, ...(now ? [now] : [])];
  return (
    <svg ref={ref} className={guess.open ? 'board open' : 'board'} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {all.map((d, i) => <path key={i} className="halo" d={d} />)}
      {all.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

/** Beside the picture: what to do while guessing, then what they guessed. */
export function GuessNote({ guess, tutor, t }: { guess: Guess; tutor: Tutor; t: ReturnType<typeof words> }) {
  if (guess.open) return guess.marks.length ? <div className="guess"><button className="done" onClick={() => tutor.guessDone()}>{t.drawn}</button><button className="plain" onClick={() => tutor.undraw()}>{t.erase}</button></div> : <div className="guess"><button className="plain" onClick={() => tutor.guessDone()}>{t.justShow}</button></div>;
  return <p className="guess mine">{guess.marks.length > 0 && <svg width="46" height="22" viewBox="0 0 46 22" aria-hidden><path d="M4 15C13 2 20 3 24 11S35 19 42 7" /></svg>}<span>{t.yourGuess}{guess.text && <b>{guess.text}</b>}</span></p>;
}
