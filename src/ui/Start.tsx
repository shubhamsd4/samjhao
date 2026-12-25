import { useEffect, useRef, useState } from 'react';
import { LANGUAGES } from '../../shared/languages.ts';
import { Arrow, Cross, Paper, Plus } from './icons.tsx';
import { Wave } from './Wave.tsx';

export interface Ask { text: string; files: File[]; lang: string }
const MAX = 5;

export function Start({ begin, problem, first }: { begin: (a: Ask) => void; problem: string; first: Ask | null }) {
  const [text, setText] = useState(first?.text ?? ''), [files, setFiles] = useState<File[]>(first?.files ?? []), [over, setOver] = useState(false), [note, setNote] = useState('');
  const [lang, setLang] = useState(() => localStorage.getItem('samjhao:lang') ?? 'hinglish');
  const pick = useRef<HTMLInputElement>(null);
  const ready = files.length > 0 || text.trim().length > 1;

  const add = (list: FileList | File[]) => {
    const all = [...list], pdfs = all.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    const fresh = pdfs.filter((f) => !files.some((x) => x.name === f.name && x.size === f.size));
    const big = fresh.find((f) => f.size > 25 * 1024 * 1024);
    setNote(all.length > pdfs.length ? 'Only PDFs can be added.' : big ? `${big.name} is larger than 25 MB.` : files.length + fresh.length > MAX ? `Up to ${MAX} PDFs fit in one lesson.` : '');
    setFiles([...files, ...fresh.filter((f) => f !== big)].slice(0, MAX));
  };
  useEffect(() => {
    const paste = (e: ClipboardEvent) => { if (e.clipboardData?.files.length) { e.preventDefault(); add(e.clipboardData.files); } };
    addEventListener('paste', paste);
    return () => removeEventListener('paste', paste);
  });

  return (
    <div className="start" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.relatedTarget) setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
      <header>
        <b>Samjhao</b>
        <label>Teach me in
          <select value={lang} onChange={(e) => { setLang(e.target.value); localStorage.setItem('samjhao:lang', e.target.value); }}>
            {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
      </header>
      <main>
        <h1>Kya samajhna hai?</h1>
        <form onSubmit={(e) => { e.preventDefault(); if (ready) begin({ text: text.trim(), files, lang }); }}>
          <div className={over ? 'box over' : 'box'}>
            {files.length > 0 && (
              <ul className="files">
                {files.map((f) => (
                  <li key={f.name + f.size}><div className="icon"><Paper /></div><span>{f.name}</span><button type="button" aria-label={`Remove ${f.name}`} title="Remove" onClick={() => { setFiles(files.filter((x) => x !== f)); setNote(''); }}><Cross /></button></li>
                ))}
              </ul>
            )}
            <div className="row">
              <button type="button" className="round" aria-label="Add PDFs" title="Add PDFs" onClick={() => pick.current!.click()}><Plus /></button>
              <input ref={pick} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => { add(e.target.files!); e.target.value = ''; }} />
              <input type="text" autoFocus maxLength={500} aria-label="What do you want to learn?" placeholder={files.length ? 'Anything to focus on?' : 'Type a topic or paste a YouTube link'} value={text} onChange={(e) => setText(e.target.value)} />
              {ready && <button type="submit" className="round go" aria-label="Start the lesson" title="Start the lesson"><Arrow /></button>}
            </div>
          </div>
          {(note || problem) && <p className="problem" role="alert">{note || problem}</p>}
        </form>
      </main>
      <div className="wave" style={{ '--loud': 0.7 } as React.CSSProperties}><Wave color="#ffc21a" still /></div>
    </div>
  );
}
