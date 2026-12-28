/** A 3D model on a slide. The teacher moves it with each sentence; the learner can turn it with a finger, press a part to see its name, and take it away. */
import { useEffect, useRef, useState } from 'react';
import { fill, words } from '../lib/words.ts';
import { BODIES, nameOf } from '../../shared/play/bodies.ts';
import type { Lang } from '../../shared/languages.ts';
import type { Shown } from '../../shared/types.ts';
import { viewer, type Viewer } from '../play/viewer.ts';
import './model.css';

interface Kept { canvas: HTMLCanvasElement; view: Viewer; ready: Promise<void> }
/** One model for the whole visit: it moves from slide to slide without loading again. */
const kept = new Map<string, Kept>();
function keep(id: string): Kept {
  const had = kept.get(id); if (had) return had;
  // A browser allows only a few 3D pictures at a time.
  for (const [old, k] of kept) if (kept.size > 3 && !k.canvas.isConnected) { k.view.renderer.dispose(); k.view.renderer.forceContextLoss(); kept.delete(old); }
  const canvas = document.createElement('canvas'), view = viewer(canvas, BODIES[id]), k = { canvas, view, ready: view.load() };
  kept.set(id, k); k.ready.catch(() => kept.delete(id)); return k;
}

export default function Model({ body, show, title, lang }: { body: string; show?: Shown; title: string; lang: Lang }) {
  const box = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null), line = useRef<SVGPathElement>(null), [state, setState] = useState<'wait' | 'ready' | 'failed'>('wait');
  // What the learner pressed counts until the teacher's next sentence. What they took away stays away until the teacher hides or brings back something.
  const theirs = (show?.hide ?? []).join(' '), [picked, setPicked] = useState<{ on?: Shown; part: string } | null>(null), [mine, setMine] = useState<{ on: string; hide: string[] } | null>(null);
  const lit = picked && picked.on === show ? picked.part : show?.part ?? '', gone = (mine?.on === theirs ? mine.hide : show?.hide ?? []).filter((p) => p !== lit), away = gone.join(' ');
  const t = words(lang), b = BODIES[body], called = nameOf(b, lit, lang), part = b.parts.find((p) => p.id === lit), usual = b.knobs.find((k) => k.id === 'beat')?.value, beat = show && usual && Math.abs(show.at.beat - usual) >= 1 ? Math.round(show.at.beat) : 0, slow = show && show.at.speed > 0 && show.at.speed < 100 && show.at.moment === undefined;
  useEffect(() => {
    let on = true, there = false, was = performance.now(), frame = 0, right: boolean | null = null, low: boolean | null = null, at: { part: string; x: number; y: number } | null = null; const el = box.current!; let k: Kept;
    // A device without 3D still gets the lesson, in words.
    try { k = keep(body); } catch (e) { console.error('model:', e); setState('failed'); return; }
    const v = k.view;
    el.prepend(k.canvas); k.ready.then(() => { there = true; if (on) setState('ready'); }, (e) => { console.error('model:', e); if (on) setState('failed'); });
    const fit = () => v.size(el.clientWidth, el.clientHeight), seen = new ResizeObserver(fit); seen.observe(el); fit();
    const run = (t: number) => {
      frame = requestAnimationFrame(run); /* The first frame can carry a time from before the start. */ const dt = Math.max(0, Math.min(0.05, (t - was) / 1000)); was = t;
      if (!there) return;
      v.frame(dt);
      const s = v.part ? v.spot(v.part) : null, n = tag.current;
      if (s && n) {
        // The name stands beside its part, with a line to it. Where there is no room beside it, as on a phone, it goes above or below: a name must not cover what it names.
        const W = el.clientWidth, H = el.clientHeight, w = n.offsetWidth, h = n.offsetHeight / 2, room = 28;
        if (right === null || Math.abs(s.x - W / 2) > 24) right = s.x > W / 2;
        // A part that moves with every beat must not send its name up and down.
        if (low === null || at?.part !== v.part || Math.abs(s.y - H / 2) > H / 5) low = s.y > H / 2;
        const fits = right ? W - w - 4 - s.x > room : s.x - w - 4 > room, x = fits ? (right ? W - w - 4 : 4) : Math.min(W - w - 4, Math.max(4, s.x - w / 2)), y = fits ? Math.min(H - h - 8, Math.max(h + 8, s.y - 70)) : low ? h + 4 : H - h - 4;
        const ease = at && at.part === v.part ? 1 - Math.exp(-dt * 9) : 1; at = { part: v.part, x: (at?.x ?? 0) + (x - (at?.x ?? 0)) * ease, y: (at?.y ?? 0) + (y - (at?.y ?? 0)) * ease };
        n.style.transform = `translate(${at.x}px, ${at.y - h}px)`; line.current!.setAttribute('d', `M${Math.min(at.x + w, Math.max(at.x, s.x))} ${Math.min(at.y + h, Math.max(at.y - h, s.y))} L${s.x} ${s.y}`);
      }
    };
    frame = requestAnimationFrame(run);
    return () => { on = false; cancelAnimationFrame(frame); seen.disconnect(); k.canvas.remove(); };
  }, [body]);
  useEffect(() => { if (!show || state !== 'ready') return; const k = keep(body); k.view.set(show.at); k.view.show(show.part, true, show.at); }, [body, show, state]);
  useEffect(() => { if (state !== 'ready') return; const v = keep(body).view; v.hidden = new Set(away.split(' ').filter(Boolean)); v.show(lit, false); v.onPick = (p) => setPicked({ on: show, part: p === lit ? '' : p }); }, [body, show, state, lit, away]);
  return (
    <figure className={`model ${state}`}>
      <div ref={box} role="group" aria-label={`${title}, 3D${part ? `, ${called}` : ''}`}>
        <svg aria-hidden><path ref={line} style={{ display: part ? '' : 'none' }} /></svg>
        {part && <div className="tag" ref={tag} key={part.id}><span>{called}</span><button onClick={() => { setMine({ on: theirs, hide: [...gone, part.id] }); setPicked({ on: show, part: '' }); }}>{t.hidePart}</button></div>}
        {gone.length > 0 && <button className="all" onClick={() => setMine({ on: theirs, hide: [] })}>{t.showAll}</button>}
        {!!(beat || slow) && <div className="rate">{[beat && fill(t.beats, { n: beat }), slow && t.slow].filter(Boolean).join(', ')}</div>}
      </div>
      <figcaption>{state === 'failed' ? `${t.no3d} ` : ''}3D: <a href={b.source} target="_blank" rel="noopener noreferrer">{b.credit}</a>, {b.licence}.{b.changed ? ` ${b.changed === 'moves' ? t.added : t.adapted}` : ''}</figcaption>
    </figure>
  );
}
