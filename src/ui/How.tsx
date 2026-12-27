import type { ReactNode } from 'react';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { Portrait } from './Face.tsx';
import { Next } from './icons.tsx';
import './study.css';

const Scene = ({ who, x, y, size, back, desk, children }: { who: TeacherId; x: number; y: number; size: number; back: string; desk: string; children: ReactNode }) => (
  <svg className="way" viewBox="0 0 300 156" preserveAspectRatio="xMidYMid slice" aria-hidden><rect width="300" height="156" fill={back} />
    <foreignObject x={x} y={y} width={size} height={size}><Portrait id={who} mood="calm" box="-170 -190 340 340" /></foreignObject>
    <path d="M0 126 C60 116 120 124 180 126 C230 128 270 124 300 120 V156 H0 Z" fill={desk} />{children}</svg>
);
/** The teacher leads: their face next to a slide. */
export const Leads = ({ who }: { who: TeacherId }) => <Scene who={who} x={10} y={12} size={116} back="#f7d98f" desk="#ffc21a"><g fill="#17132e"><rect x="124" y="24" width="144" height="11" rx="5.5" /><rect x="124" y="44" width="95" height="11" rx="5.5" /></g><path d="M144 91 H184 M172 79 L186 91 L172 103" fill="none" stroke="#c9372c" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><circle cx="222" cy="91" r="22" fill="#2f22c9" /></Scene>;
/** They read or watch by themselves, with the teacher small in the corner. */
export const Alone = ({ who, film }: { who: TeacherId; film: boolean }) => <Scene who={who} x={200} y={48} size={80} back="var(--room)" desk="var(--desk)">{film ? <><rect x="24" y="22" width="160" height="96" rx="10" fill="#17132e" /><path d="M92 52 L122 70 L92 88 Z" fill="#fff" /><rect x="36" y="104" width="136" height="4" rx="2" fill="#5a5670" /><rect x="36" y="104" width="54" height="4" rx="2" fill="#ffc21a" /></> : <><path d="M31 22 q0 -4 4 -4 H171 q4 0 4 4 V156 H31 Z" fill="#fff" /><rect x="49" y="66" width="108" height="28" fill="#ffc21a" /><g fill="#17132e"><rect x="49" y="33" width="64" height="9" rx="4.5" /><rect x="49" y="54" width="108" height="5" rx="2.5" /><rect x="54" y="72" width="98" height="5" rx="2.5" /><rect x="54" y="83" width="72" height="5" rx="2.5" /><rect x="49" y="102" width="108" height="5" rx="2.5" /><rect x="49" y="114" width="90" height="5" rx="2.5" /><rect x="49" y="126" width="108" height="5" rx="2.5" /><rect x="49" y="138" width="76" height="5" rx="2.5" /></g></>}</Scene>;
/** The one choice before a PDF or a video: the teacher leads, or they do. */
export function How({ who, name, film, pick }: { who: TeacherId; name: string; film: boolean; pick: (how: 'taught' | 'self') => void }) {
  const [they, them] = teacher(who).man ? ['He', 'him'] : ['She', 'her'];
  return (
    <section className="how-learn" lang="en" aria-label="How do you want to learn?">
      <h2>How do you want to learn?</h2>
      <div>
        <button type="button" onClick={() => pick('taught')}>
          <Leads who={who} />
          <b>{name} teaches<Next /></b><span>{film ? `${they} shows the parts that matter and explains.` : `${they} explains it on slides. Stop ${them} any time.`}</span>
        </button>
        <button type="button" onClick={() => pick('self')}>
          <Alone who={who} film={film} />
          <b>{film ? 'Watch it myself' : 'Read it myself'}<Next /></b><span>{film ? `You play the video. Ask ${name} when stuck.` : `You read the PDF. Ask ${name} when stuck.`}</span>
        </button>
      </div>
    </section>
  );
}
