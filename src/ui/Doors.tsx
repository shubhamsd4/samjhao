import type { Mode } from '../../shared/modes.ts';
import type { TeacherId } from '../../shared/teachers.ts';
import { fill, langTag, words } from '../lib/words.ts';
import { Portrait } from './Face.tsx';
import type { Hello } from './hello.ts';
import { POSE } from './Modes.tsx';
import './doors.css';

/** The two ways to learn. Their names stay in English in every language. */
export const TEACH = 'Teach me', STUDY = 'Study with me';

/** Light that bends in a block of glass, on the teacher's board. */
const BOARD = <svg className="door-board" viewBox="0 0 248 150"><rect width="248" height="150" rx="14" fill="#17132e" /><rect x="46" y="70" width="148" height="64" rx="4" fill="#93cbfa" /><path d="M120 36 V130" stroke="#fff" strokeWidth="4" strokeDasharray="8 7" /><path d="M62 20 L120 70 L144 134" fill="none" stroke="#ffc21a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const PAGE = <svg className="door-page" viewBox="0 0 190 230"><rect x="1.500" y="1.500" width="187" height="240" rx="14" fill="#fff" stroke="#17132e26" strokeWidth="3" /><path d="M28 34 H118" stroke="#17132e" strokeWidth="11" strokeLinecap="round" /><path d="M28 68 H162" stroke="#ffc21a" strokeWidth="28" strokeLinecap="round" /><path d="M30 68 H156 M30 102 H142 M30 130 H154 M30 158 H134 M30 186 H150 M30 214 H140" stroke="#17132e" strokeWidth="7" strokeLinecap="round" /></svg>;
const FILM = <svg className="door-page door-film" viewBox="0 0 230 150"><rect width="230" height="150" rx="14" fill="#17132e" /><path d="M94 42 L144 70 L94 98 Z" fill="#fff" /><path d="M22 128 H208" stroke="#6a6580" strokeWidth="7" strokeLinecap="round" /><path d="M22 128 H92" stroke="#ffc21a" strokeWidth="7" strokeLinecap="round" /></svg>;
const WHY = <svg className="door-why" viewBox="0 0 84 70"><path d="M16 0 H68 a16 16 0 0 1 16 16 V38 a16 16 0 0 1 -16 16 H26 L2 70 L6 50 a16 16 0 0 1 -6 -12 V16 a16 16 0 0 1 16 -16 Z" fill="#17132e" /><path d="M34 20 a9 9 0 1 1 13 9 q-5 3 -5 6 M42 43 v.5" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** The teacher leads at the board, holding the thing of the way that is picked, or sits beside someone who reads or watches. */
export function Doors({ who, lang, mode, self, film, hello, pick }: { who: TeacherId; lang: string; mode: Mode; self: boolean; film: boolean; hello: Hello; pick: (self: boolean) => void }) {
  const t = words(lang), name = t.named(who);
  const face = (on: boolean) => <Portrait id={who} mood={on ? 'listening' : POSE[mode]} at={on ? 'left' : 'learner'} live={on === self} hands talking={on === self && hello.talking} mouth={hello.mouth} box="-270 -180 640 600" />;
  return (
    <div className="doors" role="group" aria-label={t.howLearn} lang={langTag(lang)}>
      <button type="button" aria-pressed={!self} onClick={() => pick(false)}>
        <b lang="en">{TEACH}</b><small>{fill(t.teachMore, { name })}</small>
        <span className="door-scene" aria-hidden>{BOARD}{face(false)}</span>
      </button>
      <button type="button" className="door-self" aria-pressed={self} onClick={() => pick(true)}>
        <b lang="en">{STUDY}</b><small>{fill(t.studyMore, { name })}</small>
        <span className="door-scene mine" aria-hidden>{film ? FILM : PAGE}{WHY}{face(true)}</span>
      </button>
    </div>
  );
}
