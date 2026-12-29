import type { Step } from '../../shared/types.ts';
import type { words } from '../lib/words.ts';
import './path.css';

/** What is coming, on the teacher's desk. It is only to look at, so it never seems to be a choice of answers. */
export const Ahead = ({ chapters, t }: { chapters: Step[]; t: ReturnType<typeof words> }) => (
  <section className={chapters.length > 5 ? 'ahead many' : 'ahead'}>
    <h2>{t.ahead(chapters.length)}</h2>
    <ol>{chapters.map((x) => <li key={x.id}><b>{x.idea}</b>{x.where && <span>{t.where(x.where)}</span>}</li>)}</ol>
  </section>
);

/** The same chapters during the lesson: what is done, where they are, and what is left. Where there is no room, the header says it in words. */
export const Along = ({ chapters, at, place }: { chapters: Step[]; at: number; place: string }) => (
  <ol className={chapters.length > 5 ? 'along many' : 'along'} role="img" aria-label={place}>
    {chapters.map((x, i) => <li key={x.id} title={x.idea} className={i + 1 < at ? 'past' : i + 1 === at ? 'here' : ''}><i>{i + 1}</i>{i + 1 === at && <b>{x.idea}</b>}</li>)}
  </ol>
);

/** Tells them that the question is answered by talking. Its place is kept, so nothing moves when it comes. */
export const Say = ({ on, children }: { on: boolean; children: string }) => (
  <p className={on ? 'say on' : 'say'} aria-hidden={!on}><svg viewBox="0 0 34 24" width="34" height="24" aria-hidden><path d="M3 9v6M10 5v14M17 2v20M24 6v12M31 9v6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>{children}</p>
);
