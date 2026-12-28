/** A 3D model on a slide. The teacher moves it with each sentence; the learner can turn it with a finger, press a part to see its name, and take it away. */
import { useEffect, useRef, useState } from 'react';
import { fill, words } from '../lib/words.ts';
import { BODIES, nameOf } from '../../shared/play/bodies.ts';
import type { Lang } from '../../shared/languages.ts';
import type { Shown } from '../../shared/types.ts';
import { Heart3D } from '../play/heart3d.ts';
import './model.css';

interface Kept { canvas: HTMLCanvasElement; view: Heart3D; ready: Promise<void> }
/** One model for the whole visit: it moves from slide to slide without loading again. */
const kept = new Map<string, Kept>();
function keep(id: string): Kept {
  const had = kept.get(id); if (had) return had;
  const canvas = document.createElement('canvas'), view = new Heart3D(canvas, BODIES[id]), k = { canvas, view, ready: view.load() };
  kept.set(id, k); k.ready.catch(() => kept.delete(id)); return k;
}

export default function Model({ body, show, title, lang }: { body: string; show?: Shown; title: string; lang: Lang }) {
  const box = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null), line = useRef<SVGPathElement>(null), want = useRef<Record<string, number>>({}), [state, setState] = useState<'wait' | 'ready' | 'failed'>('wait');
  // What the learner pressed counts until the teacher's next sentence. What they took away stays away until the teacher hides or brings back something.
  const theirs = (show?.hide ?? []).join(' '), [picked, setPicked] = useState<{ on?: Shown; part: string } | null>(null), [mine, setMine] = useState<{ on: string; hide: string[] } | null>(null);
  const lit = picked && picked.on === show ? picked.part : show?.part ?? '', gone = (mine?.on === theirs ? mine.hide : show?.hide ?? []).filter((p) => p !== lit), away = gone.join(' ');
  const t = words(lang), b = BODIES[body], called = nameOf(b, lit, lang), part = b.parts.find((p) => p.id === lit), beat = show && Math.abs(show.at.beat - b.knobs.find((k) => k.id === 'beat')!.value) >= 1 ? Math.round(show.at.beat) : 0, slow = show && show.at.speed < 100;
  useEffect(() => {
    let on = true, there = false, was = performance.now(), frame = 0; const el = box.current!; let k: Kept;
    // A device without 3D still gets the lesson, in words.
    try { k = keep(body); } catch (e) { console.error('model:', e); setState('failed'); return; }
    const v = k.view;
    el.prepend(k.canvas); k.ready.then(() => { there = true; if (on) setState('ready'); }, (e) => { console.error('model:', e); if (on) setState('failed'); });
    const fit = () => v.size(el.clientWidth, el.clientHeight), seen = new ResizeObserver(fit); seen.observe(el); fit();
    const run = (t: number) => {
      frame = requestAnimationFrame(run); const dt = Math.min(0.05, (t - was) / 1000), e = 1 - Math.exp(-dt * 3); was = t;
      if (!there) return;
      const w = want.current; if (w.beat) { v.bpm += (w.beat - v.bpm) * e; v.speed += (w.speed / 100 - v.speed) * e; }
      v.frame(dt);
      const s = v.part ? v.spot(v.part) : null, n = tag.current;
      if (s && n) {
        // The name stands beside the model, on the side of its part, with a line to it.
        const right = s.x > el.clientWidth / 2, x = right ? el.clientWidth - n.offsetWidth - 4 : 4, y = Math.min(el.clientHeight - 60, Math.max(28, s.y - 70));
        n.style.transform = `translate(${x}px, ${y - n.offsetHeight / 2}px)`; line.current!.setAttribute('d', `M${right ? x - 4 : x + n.offsetWidth + 4} ${y} L${s.x} ${s.y}`);
      }
    };
    frame = requestAnimationFrame(run);
    return () => { on = false; cancelAnimationFrame(frame); seen.disconnect(); k.canvas.remove(); };
  }, [body]);
  useEffect(() => { if (!show || state !== 'ready') return; const k = keep(body); want.current = show.at; k.view.open = show.at.open / 100; k.view.show(show.part, true, show.at); }, [body, show, state]);
  useEffect(() => { if (state !== 'ready') return; const v = keep(body).view; v.hidden = new Set(away.split(' ').filter(Boolean)); v.show(lit, false); v.onPick = (p) => setPicked({ on: show, part: p === lit ? '' : p }); }, [body, show, state, lit, away]);
  return (
    <figure className={`model ${state}`}>
      <div ref={box} role="group" aria-label={`${title}, 3D${part ? `, ${called}` : ''}`}>
        <svg aria-hidden><path ref={line} style={{ display: part ? '' : 'none' }} /></svg>
        {part && <div className="tag" ref={tag} key={part.id}><span>{called}</span><button onClick={() => { setMine({ on: theirs, hide: [...gone, part.id] }); setPicked({ on: show, part: '' }); }}>{t.hidePart}</button></div>}
        {gone.length > 0 && <button className="all" onClick={() => setMine({ on: theirs, hide: [] })}>{t.showAll}</button>}
        {!!(beat || slow) && <div className="rate">{[beat && fill(t.beats, { n: beat }), slow && t.slow].filter(Boolean).join(', ')}</div>}
      </div>
      <figcaption>{state === 'failed' ? `${t.no3d} ` : ''}3D: <a href={b.source} target="_blank" rel="noopener noreferrer">{b.credit}</a>, CC BY 4.0. {t.added}</figcaption>
    </figure>
  );
}
