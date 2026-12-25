import { useState } from 'react';
import { LANGUAGES } from '../../shared/languages.ts';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { Teachers, TEACHERS_READY } from './Teachers.tsx';

/** What new lessons start with. A lesson that already exists keeps its own language and teacher. */
export function Settings({ changed }: { changed: () => void }) {
  const [lang, setLang] = useState(() => localStorage.getItem('samjhao:lang') ?? 'hinglish'), [who, setWho] = useState<TeacherId>(() => teacher(localStorage.getItem('samjhao:teacher') ?? '').id), [picking, setPicking] = useState(false);
  if (picking) return <Teachers value={who} lang={lang} pick={(t) => { setWho(t); localStorage.setItem('samjhao:teacher', t); changed(); }} close={() => setPicking(false)} />;
  return (
    <div className="start settings">
      <main>
        <h1>Settings</h1>
        <div className="fields">
          <label>Teach me in
            <select value={lang} onChange={(e) => { setLang(e.target.value); localStorage.setItem('samjhao:lang', e.target.value); changed(); }}>{LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          </label>
          {TEACHERS_READY && <button className="plain" onClick={() => setPicking(true)}>Teacher: {teacher(who).name}</button>}
          <p>New lessons use this. To hear a lesson you already have in another language, open it and choose the language there.</p>
        </div>
      </main>
    </div>
  );
}
