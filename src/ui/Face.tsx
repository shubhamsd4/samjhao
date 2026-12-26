import { useEffect, useRef, type ReactNode } from 'react';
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
  zoya: { skin: '#d09a68', shade: '#b98150', brow: DARK, top: '#2f22c9', back: <path d="M-98 150 C-112 -40 -98 -130 0 -130 C98 -130 112 -40 98 150 Z" fill={DARK} />, hair: <path d="M-90 10 C-92 -92 -46 -112 0 -112 C46 -112 92 -92 90 10 C66 -52 30 -62 -20 -74 C-36 -52 -70 -40 -90 10 Z" fill={DARK} /> },
  rao: { skin: '#8d5632', shade: '#774526', brow: GREY, top: '#2b2745', back: <path d="M-90 24 C-100 -20 -96 -50 -80 -66 L80 -66 C96 -50 100 -20 90 24 Z" fill={GREY} />, over: GLASSES, stern: true },
  dadi: { skin: '#b9774a', shade: '#a06238', brow: SILVER, top: '#8c1f4f', back: bun(SILVER), hair: <path d={PARTED} fill={SILVER} />, over: GLASSES },
};

/** The mouth while a line is being told. It follows the voice, and shuts in the gaps between words. */
function Lips({ mouth, open, shut }: { mouth: () => number; open: ReactNode; shut: ReactNode }) {
  const a = useRef<SVGGElement>(null), b = useRef<SVGGElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    const move = () => {
      if (!a.current || !b.current) return;
      const x = mouth(), on = x > 0.06;
      a.current.style.visibility = on ? 'visible' : 'hidden'; b.current.style.visibility = on ? 'hidden' : 'visible';
      if (on) a.current.style.transform = `scaleY(${(0.25 + x).toFixed(2)})`;
      id = requestAnimationFrame(move);
    };
    move();
    return () => cancelAnimationFrame(id);
  }, [mouth]);
  return <><g ref={b} style={{ visibility: 'hidden' }}>{shut}</g><g ref={a} className="talk">{open}</g></>;
}

/** One teacher, drawn from the shoulders up. The head tips and the eyes move towards `at`. */
export function Portrait({ id, talking = false, mouth, at = 'learner', box }: { id: TeacherId; talking?: boolean; mouth?: () => number; at?: 'slide' | 'learner'; box: string }) {
  const k = LOOKS[id], line = { fill: 'none', strokeWidth: 7, strokeLinecap: 'round' } as const;
  // On Kabir's beard and dark lips alike, the open mouth needs its own edge to be seen.
  const edge = id === 'kabir' ? '#f0b9a0' : '#5a1a22';
  const shut = <path d={k.stern ? 'M-20 62 H20' : 'M-26 54 Q0 80 26 54'} stroke={edge} {...line} />;
  return (
    <svg className={`portrait ${at}`} viewBox={box} preserveAspectRatio="xMidYMin meet" aria-hidden>
      <g transform="translate(0 34)"><g className="head">{k.back}</g></g>
      <path d="M-230 640 C-230 260 -196 190 -96 176 L96 176 C196 190 230 260 230 640 Z" fill={k.top} />{k.collar}
      <path d="M-40 70 H40 V176 C30 214 -30 214 -40 176 Z" fill={k.shade} />
      <g transform="translate(0 34)"><g className="head">
        <circle cx="-84" cy="8" r="18" fill={k.shade} /><circle cx="84" cy="8" r="18" fill={k.shade} />
        <path d="M-84 -20 C-84 -84 -44 -104 0 -104 C44 -104 84 -84 84 -20 C84 64 48 116 0 116 C-48 116 -84 64 -84 -20 Z" fill={k.skin} />
        {k.hair}
        <g className="eyes"><g className="blink"><ellipse cx="-38" cy="1" rx="9" ry="11" fill="#17132e" /><ellipse cx="38" cy="1" rx="9" ry="11" fill="#17132e" /></g></g>
        <path d={k.stern ? 'M-56 -36 Q-38 -38 -22 -28 M22 -28 Q38 -38 56 -36' : 'M-56 -32 Q-38 -42 -22 -32 M22 -32 Q38 -42 56 -32'} stroke={k.brow} {...line} />
        <path d="M0 12 q10 18 -4 22" stroke={k.shade} {...line} strokeWidth={6} />
        {talking && mouth ? <Lips mouth={mouth} shut={shut} open={<path d="M-25 52 Q0 60 25 52 Q18 84 0 84 Q-18 84 -25 52 Z" fill="#5a1a22" stroke={edge} strokeWidth={id === 'kabir' ? 5 : 0} />} /> : shut}
        {k.over}
      </g></g>
    </svg>
  );
}

/** The teacher in a live lesson. `at` is where the eyes point: up at the slide, or out at the learner. */
export function Face({ name, id, talking, mouth, at }: { name: string; id: TeacherId; talking?: boolean; mouth?: () => number; at?: 'slide' | 'learner' }) {
  const t = teacher(id);
  return <div className="face" role="img" aria-label={name} style={{ background: t.bg }}><Portrait id={t.id} talking={talking} mouth={mouth} at={at} box="-150 -140 300 300" /></div>;
}
