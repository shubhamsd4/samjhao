import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Lips } from '../lib/lips.ts';
import { draw, MOODS, poseOf, towards, type Mood, type Part, type Pose } from './rig.ts';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import './teachers.css';

const DARK = '#1d1730', GREY = '#6d6a7c', SILVER = '#e4e1ee';
const PARTED = 'M-90 0 C-92 -92 -46 -112 0 -112 C46 -112 92 -92 90 0 C70 -44 34 -62 4 -84 C-22 -58 -66 -44 -90 0 Z';
const bun = (color: string) => <><circle cx="8" cy="-128" r="44" fill={color} /><path d="M-92 20 C-104 -110 -50 -128 0 -128 C58 -128 104 -104 92 20 L80 60 H-80 Z" fill={color} /></>;
const GLASSES = <g fill="none" stroke="#17132e" strokeWidth="6"><rect x="-66" y="-24" width="54" height="44" rx="14" /><rect x="12" y="-24" width="54" height="44" rx="14" /><path d="M-12 -6 H12" /></g>;

/** What makes each face its own: skin and its shade, brows, clothes, and what is drawn behind the head, on it and over it. */
export const LOOKS: Record<TeacherId, { skin: string; shade: string; brow: string; top: string; back: ReactNode; hair?: ReactNode; over?: ReactNode; collar?: ReactNode; stern?: boolean }> = {
  meera: { skin: '#b9774a', shade: '#a06238', brow: DARK, top: '#c9372c', back: bun(DARK), hair: <path d={PARTED} fill={DARK} />, over: <circle cx="0" cy="-42" r="6" fill="#c8202f" />, collar: <path d="M-64 172 L0 262 L64 172" fill="none" stroke="#ffc21a" strokeWidth="16" /> },
  kabir: { skin: '#8d5632', shade: '#774526', brow: DARK, top: '#1f7a6c',
    back: <path d="M-90 6 L-106 -44 L-88 -62 L-94 -104 L-56 -106 L-40 -142 L-6 -120 L30 -146 L48 -110 L90 -108 L86 -64 L106 -40 L90 6 Z" fill={DARK} />,
    hair: <><path d="M-82 14 C-80 90 -44 118 0 118 C44 118 80 90 82 14 C72 44 52 40 34 38 C14 34 -14 34 -34 38 C-52 40 -72 44 -82 14 Z" fill={DARK} /><path d="M-90 0 C-92 -92 -46 -112 0 -112 C46 -112 92 -92 90 0 L58 -54 L40 -40 L18 -60 L-6 -38 L-28 -60 L-52 -36 L-70 -40 Z" fill={DARK} /></> },
  zoya: { skin: '#d09a68', shade: '#b98150', brow: DARK, top: '#5b4fe0', back: <path d="M-98 150 C-112 -40 -98 -130 0 -130 C98 -130 112 -40 98 150 Z" fill={DARK} />, hair: <path d="M-90 10 C-92 -92 -46 -112 0 -112 C46 -112 92 -92 90 10 C66 -52 30 -62 -20 -74 C-36 -52 -70 -40 -90 10 Z" fill={DARK} /> },
  rao: { skin: '#8d5632', shade: '#774526', brow: GREY, top: '#4a4580', back: <path d="M-90 24 C-100 -20 -96 -50 -80 -66 L80 -66 C96 -50 100 -20 90 24 Z" fill={GREY} />, over: GLASSES, stern: true },
  dadi: { skin: '#b9774a', shade: '#a06238', brow: SILVER, top: '#8c1f4f', back: bun(SILVER), hair: <path d={PARTED} fill={SILVER} />, over: GLASSES },
};

/** What they hold in the pictures of the ways of learning. */
const HOLDS: Partial<Record<Mood, ReactNode>> = {
  sip: <><path d="M-34 -112 H34 L25 6 H-25 Z" fill="#b5652b" /><path d="M-34 -112 H34 L32.5 -92 H-32.5 Z" fill="#fff4ef" /><path d="M-18 -88 L-14 0 M0 -88 V0 M18 -88 L14 0" stroke="#8f4c1d" strokeWidth="4" /><path d="M-12 -128 C-20 -142 -4 -152 -12 -168 M12 -128 C4 -142 20 -152 12 -168" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" /></>,
  timing: <><rect x="-10" y="-142" width="20" height="22" rx="4" fill="#17132e" /><path d="M38 -112 L50 -124" stroke="#17132e" strokeWidth="12" strokeLinecap="round" /><circle cy="-70" r="54" fill="#17132e" /><circle cy="-70" r="42" fill="#fff" /><path d="M0 -70 L0 -112 A42 42 0 0 1 36 -49 Z" fill="#c9372c" /><circle cy="-70" r="6" fill="#17132e" /></>,
  marking: <g transform="rotate(28)"><rect x="-9" y="-104" width="18" height="150" rx="7" fill="#c9372c" /><rect x="-9" y="-104" width="18" height="26" rx="7" fill="#17132e" /><path d="M-9 44 H9 L0 72 Z" fill="#17132e" /></g>,
};

const darker = (hex: string) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.78).toString(16).padStart(2, '0')).join('');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const camel = (a: Record<string, string | number>) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k === 'stroke-width' ? 'strokeWidth' : k, v]));

/** One teacher, drawn from the shoulders up. `live` keeps them moving between lines too, and `hands` gives them an arm to point and wave with. `said` is the line now: the hand moves again with each new one. */
export function Portrait({ id, talking = false, mouth, at = 'learner', mood = 'calm', live = false, hands = false, said = '', box }: { id: TeacherId; talking?: boolean; mouth?: () => Lips; at?: 'slide' | 'learner' | 'left'; mood?: Mood; live?: boolean; hands?: boolean; said?: string; box: string }) {
  const k = LOOKS[id], line = { fill: 'none', strokeLinecap: 'round' } as const, parts = useRef(new Map<Part, Element>()), now = useRef<Pose | null>(null);
  const want = useRef({ mood, at, talking, mouth, since: performance.now(), said }), moving = live || talking;
  if (want.current.said !== said || want.current.mood !== mood) want.current.since = performance.now();
  Object.assign(want.current, { mood, at, talking, mouth, said });
  // What React draws never changes, because everything that moves is set by hand below.
  const [first] = useState(() => draw(poseOf(mood, at, k.stern)));
  const set = (p: Pose, sway = 0, bob = 0) => { for (const [name, attrs] of Object.entries(draw(p, sway, bob))) { const e = parts.current.get(name as Part); if (e) for (const [a, v] of Object.entries(attrs)) if (e.getAttribute(a) !== String(v)) e.setAttribute(a, String(v)); } };
  const part = (name: Part) => ({ ...camel(first[name]), ref: (e: Element | null) => { if (e) parts.current.set(name, e); else parts.current.delete(name); } });
  useLayoutEffect(() => { if (!moving || calm()) set(now.current = poseOf(mood, at, k.stern)); });
  useEffect(() => {
    if (!moving || calm()) return;
    let frame = 0, last = 0;
    const step = (t: number) => {
      frame = requestAnimationFrame(step);
      if (t - last < 30) return;
      last = t;
      const w = want.current, age = t - w.since;
      // Nobody points for a whole minute. After a moment the hand comes down and talks along.
      const m = w.mood === 'explaining' && age > 3200 ? 'telling' : w.mood === 'delighted' && age > 2600 ? 'calm' : w.mood, to = poseOf(m, w.mood === 'explaining' ? 'slide' : w.at, k.stern, w.talking ? w.mouth?.() : undefined);
      if (m === 'telling') { to.hy += Math.sin(t / 420) * 16; to.hx += Math.sin(t / 610) * 9; }
      set(now.current = towards(now.current ?? to, to), Math.sin(t / 900) * 1.4 + (w.talking ? Math.sin(t / 310) * 1.2 : 0), Math.sin(t / 640) * 1.6);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [moving, k]);
  // On Kabir's beard and dark lips alike, the mouth needs its own edge to be seen.
  const edge = id === 'kabir' ? '#f0b9a0' : '#5a1a22';
  return (
    <svg className="portrait" data-mood={mood} data-at={at} viewBox={box} preserveAspectRatio="xMidYMin meet" aria-hidden>
      <g transform="translate(0 34)"><g {...part('back')}>{k.back}</g></g>
      <path d="M-230 640 C-230 260 -196 190 -96 176 L96 176 C196 190 230 260 230 640 Z" fill={k.top} />{k.collar}
      <path d="M-40 70 H40 V176 C30 214 -30 214 -40 176 Z" fill={k.shade} />
      <g transform="translate(0 34)"><g {...part('head')}>
        <circle cx="-84" cy="8" r="18" fill={k.shade} /><circle cx="84" cy="8" r="18" fill={k.shade} />
        <path d="M-84 -20 C-84 -84 -44 -104 0 -104 C44 -104 84 -84 84 -20 C84 64 48 116 0 116 C-48 116 -84 64 -84 -20 Z" fill={k.skin} />
        {k.hair}
        <g {...part('eyes')}><g className="blink"><ellipse {...part('left')} rx="10" fill="#17132e" /><ellipse {...part('right')} rx="10" fill="#17132e" /><circle {...part('shineL')} fill="#fff" /><circle {...part('shineR')} fill="#fff" /></g></g>
        <path {...part('joy')} d="M-54 6 Q-38 -14 -22 6 M22 6 Q38 -14 54 6" stroke="#17132e" strokeWidth="7" {...line} />
        <path {...part('brows')} stroke={k.brow} strokeWidth="8" {...line} />
        <path d="M0 12 q10 18 -4 22" stroke={k.shade} strokeWidth="6" {...line} />
        <path {...line} {...part('lips')} className={talking ? 'talk' : undefined} stroke={edge} strokeLinejoin="round" />
        <path {...part('tongue')} fill="#d9626a" /><path {...part('teeth')} fill="#fff" />
        {k.over}{mood === 'marking' && GLASSES}
      </g></g>
      {hands && <g strokeLinejoin="round">
        <path {...part('seam')} stroke={darker(k.top)} strokeWidth="86" {...line} /><path {...part('sleeve')} stroke={k.top} strokeWidth="76" {...line} />
        <path {...part('armEdge')} stroke={k.shade} strokeWidth="46" fill="none" /><path {...part('arm')} stroke={k.skin} strokeWidth="38" {...line} />
        {HOLDS[mood] && <g transform={`translate(${MOODS[mood].hx} ${MOODS[mood].hy})`}>{HOLDS[mood]}</g>}
        <g {...part('hand')}><path {...part('fingersEdge')} stroke={k.shade} strokeWidth="24" {...line} /><circle r="31" fill={k.shade} /><path {...part('fingers')} stroke={k.skin} strokeWidth="17" {...line} /><circle r="27" fill={k.skin} /></g>
      </g>}
    </svg>
  );
}

/** The teacher in a live lesson, standing behind the desk. */
export function Face({ name, id, ...how }: { name: string; id: TeacherId; talking?: boolean; mouth?: () => Lips; at?: 'slide' | 'learner'; mood: Mood; said?: string }) {
  return <div className="face" role="img" aria-label={name}><Portrait id={teacher(id).id} {...how} live hands box="-270 -180 640 600" /></div>;
}
