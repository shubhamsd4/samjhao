import { useEffect, useRef, useState } from 'react';
import { TEACHERS, teacher, type TeacherId } from '../../shared/teachers.ts';
import { fill, langTag, words } from '../lib/words.ts';
import { Portrait } from './Face.tsx';
import type { Hello } from './hello.ts';
import { Down, Tick } from './icons.tsx';

/** The teacher, under the chat box. One is always chosen. Another is chosen right here, and says hello. */
export function Choose({ who, lang, hello, pick }: { who: TeacherId; lang: string; hello: Hello; pick: (t: TeacherId) => void }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), t = words(lang);
  const close = (back = true) => { setOpen(false); if (back) box.current?.querySelector('button')?.focus({ preventScroll: true }); };
  useEffect(() => {
    if (!open) return;
    box.current!.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('pointerdown', out); addEventListener('focusin', out); addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', out); removeEventListener('focusin', out); removeEventListener('keydown', key); };
  }, [open]);
  const face = (id: TeacherId, talking = false) => <i style={{ background: teacher(id).bg }}><Portrait id={id} talking={talking} mouth={hello.mouth} box="-150 -140 300 300" /></i>;
  return (
    <div className="choose" ref={box} lang={langTag(lang)}>
      <button type="button" className="by" aria-label={fill(t.teacher, { name: t.named(who) })} aria-expanded={open} onClick={() => setOpen(!open)}>{face(who, hello.talking)}<span className="by-full">{fill(t.teacher, { name: t.named(who) })}</span><span className="by-name">{t.named(who)}</span><Down /></button>
      {open && <div className="pick" role="group" aria-label={t.who}>{TEACHERS.map((x) => (
        <button type="button" key={x.id} aria-pressed={x.id === who} onClick={() => { pick(x.id); hello.meet(x.id); close(); }}>{face(x.id)}<span><b>{t.named(x.id)}</b><span>{t[x.id]}</span></span>{x.id === who && <Tick size={18} />}</button>
      ))}</div>}
    </div>
  );
}
