import { useEffect, useRef, useState } from 'react';
import { Arrow, Cross, MicIcon, Paper, Plus } from './icons.tsx';
import { Wave } from './Wave.tsx';
import { Portrait } from './Face.tsx';
import { Teachers } from './Teachers.tsx';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { Recorder } from './Recorder.tsx';
import { isAudio, toWav, wavSeconds } from '../lib/note.ts';
import { clockOf, homeAsk } from '../lib/words.ts';

export interface Ask { text: string; files: File[]; lang: string; teacher: TeacherId; voice?: Blob; from?: string }
const MAX = 5;

export function Start({ begin, problem, first }: { begin: (a: Ask) => void; problem: string; first: Ask | null }) {
  const [text, setText] = useState(first?.text ?? ''), [files, setFiles] = useState<File[]>(first?.files ?? []), [over, setOver] = useState(false), [note, setNote] = useState('');
  const lang = localStorage.getItem('samjhao:lang') ?? 'hinglish';
  const ask = homeAsk(lang);
  const [who, setWho] = useState<TeacherId>(() => teacher(localStorage.getItem('samjhao:teacher') ?? '').id), [picking, setPicking] = useState(false);
  const [voice, setVoice] = useState<Blob | null>(first?.voice ?? null);
  const pick = useRef<HTMLInputElement>(null), field = useRef<HTMLInputElement>(null);
  useEffect(() => { if (voice) field.current?.focus(); }, [voice]);
  const ready = !!voice || files.length > 0 || text.trim().length > 1;

  const add = (list: FileList | File[]) => {
    const all = [...list], sound = all.find(isAudio);
    // The text box asks for the speaker's name next, so a topic typed before is cleared.
    if (sound) { setNote(''); toWav(sound).then((w) => { setVoice(w); setFiles([]); setText(''); }, (e: Error) => setNote(e.message)); return; }
    const pdfs = all.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    const fresh = pdfs.filter((f) => !files.some((x) => x.name === f.name && x.size === f.size));
    const big = fresh.find((f) => f.size > 25 * 1024 * 1024);
    setNote(all.length > pdfs.length ? 'Only PDFs and voice notes can be added.' : big ? `${big.name} is larger than 25 MB.` : files.length + fresh.length > MAX ? `Up to ${MAX} PDFs fit in one lesson.` : '');
    if (voice) { setVoice(null); setText(''); }
    setFiles([...files, ...fresh.filter((f) => f !== big)].slice(0, MAX));
  };
  useEffect(() => {
    const paste = (e: ClipboardEvent) => { if (e.clipboardData?.files.length) { e.preventDefault(); add(e.clipboardData.files); } };
    addEventListener('paste', paste);
    return () => removeEventListener('paste', paste);
  });

  const go = () => {
    if (!ready) return;
    if (voice && !text.trim()) { setNote('Add the name of the person speaking.'); field.current?.focus(); return; }
    begin({ text: text.trim(), files, lang, teacher: who, ...(voice ? { voice } : {}) });
  };
  if (picking) return <Teachers value={who} lang={lang} pick={(t) => { setWho(t); localStorage.setItem('samjhao:teacher', t); }} close={() => setPicking(false)} />;
  return (
    <div className="start" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.relatedTarget) setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
      <main>
        <h1 lang={ask.lang}>{ask.text}</h1>
        <form onSubmit={(e) => { e.preventDefault(); go(); }}>
          <div className={over ? 'box over' : 'box'}>
            {files.length > 0 && (
              <ul className="files">
                {files.map((f) => (
                  <li key={f.name + f.size}><div className="icon"><Paper /></div><span>{f.name}</span><button type="button" aria-label={`Remove ${f.name}`} title="Remove" onClick={() => { setFiles(files.filter((x) => x !== f)); setNote(''); }}><Cross /></button></li>
                ))}
              </ul>
            )}
            {voice && <ul className="files"><li><div className="note-icon"><MicIcon off={false} /></div><span>Voice note, {clockOf(wavSeconds(voice))}</span><button type="button" aria-label="Remove the voice note" title="Remove" onClick={() => { setVoice(null); setText(''); setNote(''); }}><Cross /></button></li></ul>}
            <div className="row">
              <button type="button" className="round" aria-label="Add PDFs or a voice note" title="Add PDFs or a voice note" onClick={() => pick.current!.click()}><Plus /></button>
              <input ref={pick} type="file" accept="application/pdf,.pdf,audio/*,.opus,.m4a" multiple hidden onChange={(e) => { add(e.target.files!); e.target.value = ''; }} />
              <input ref={field} type="text" autoFocus maxLength={voice ? 40 : 500} aria-label={voice ? 'Whose voice is it?' : 'What do you want to learn?'} placeholder={voice ? 'Whose voice is it?' : files.length ? 'Anything to focus on?' : 'Type a topic or paste a YouTube link'} value={text} onChange={(e) => { setText(e.target.value); setNote(''); }} />
              {!ready && <Recorder done={(f) => add([f])} fail={setNote} />}
              {ready && <button type="submit" className="round go" aria-label="Start the lesson" title="Start the lesson"><Arrow /></button>}
            </div>
          </div>
          {(note || problem) && <p className="problem" role="alert">{note || problem}</p>}
        </form>
        <button type="button" className="by" onClick={() => setPicking(true)}><i style={{ background: teacher(who).bg }}><Portrait id={who} box="-150 -140 300 300" /></i>Teacher: {teacher(who).name}</button>
      </main>
      <div className="wave" style={{ '--loud': 0.7 } as React.CSSProperties}><Wave color="#ffc21a" still /></div>
    </div>
  );
}
