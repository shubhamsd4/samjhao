import type { Line } from '../../shared/types.ts';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Arrow, Cross, Down, MicIcon, Paper, Plus } from './icons.tsx';
import { paint } from './Room.tsx';
import { Meaning, Modes } from './Modes.tsx';
import { Doors, STUDY, TEACH } from './Doors.tsx';
import type { Mode } from '../../shared/modes.ts';
import { Choose } from './Choose.tsx';
import { useHello } from './hello.ts';
import { getReady } from '../lib/begin.ts';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import { Recorder } from './Recorder.tsx';
import { isAudio, LONGEST, SAID, toWav, wavSeconds, written } from '../lib/note.ts';
import { clockOf, fill, langTag, words } from '../lib/words.ts';
import { Language } from './Language.tsx';
import { Landing } from './Landing.tsx';
import { Front, Sheet } from './Library.tsx';
import { videoIn } from '../lib/begin-study.ts';
import { Helplines } from './Helplines.tsx';
import type { Voice } from '../lib/voice.ts';
import type { HelpFor } from '../../shared/help.ts';

export interface Ask { text: string; files: File[]; lang: string; teacher: TeacherId; voice?: Blob; from?: string; /** They read or watch it by themselves. */ how?: 'self'; /** What the teacher says as they take over. */ over?: Line; /** The teacher begins at this page, or this second. */ at?: number; /** The way of learning they picked. */ mode?: Mode; /** The 3D model that goes with it, when it came from a ready lesson. */ model?: string }
/** What the teacher answered when it was nothing to make a lesson of. */
export interface Said { line: Line | null; help?: HelpFor[]; voice: Voice }
const MAX = 5;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Start({ begin, all, problem, said, first, back }: { begin: (a: Ask) => void; /** To the page with all the ready lessons. */ all: () => void; problem: string; said: Said | null; first: Ask | null; /** They have just logged in, and what they asked for is here again. */ back?: boolean }) {
  const [text, setText] = useState(first?.text ?? ''), [files, setFiles] = useState<File[]>(first?.files ?? []), [over, setOver] = useState(false), [note, setNote] = useState('');
  const [lang, setLang] = useState(() => localStorage.getItem('samjhao:lang') ?? 'hinglish'), t = words(lang);
  const [who, setWho] = useState<TeacherId>(() => teacher(localStorage.getItem('samjhao:teacher') ?? '').id), hello = useHello(lang);
  const [voice, setVoice] = useState<Blob | null>(first?.voice ?? null), [card, setCard] = useState('');
  // A ready lesson that could not begin is still the same lesson when it is sent again.
  const model = first?.model && text.trim() === first.text ? first.model : undefined;
  const [mode, setMode] = useState<Mode>(first?.mode ?? 'normal'), [self, setSelf] = useState(first?.how === 'self'), [lacks, setLacks] = useState(false);
  const pick = useRef<HTMLInputElement>(null), field = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => paint(who), [who]);
  useEffect(() => { if (voice) field.current?.focus(); }, [voice]);
  useEffect(() => { if (said?.line) void hello.answer(said.voice, said.line.say); }, [said, hello.answer]);
  const ready = !!voice || files.length > 0 || text.trim().length > 1, soon = ready || text.length > 0;
  useEffect(() => { if (soon) getReady(lang, who); }, [soon, lang, who]);

  /** What they said goes in the box, after anything that is there already. A long recording is a voice note, so that somebody's own words can be taught. */
  const heard = async (f: File, seconds: number) => {
    if (seconds > SAID + 1) return add([f]);
    try {
      const w = await written(f, lang);
      setText((had) => [had.trim(), w].filter(Boolean).join(' ').slice(0, 500));
      field.current?.focus();
    } catch (e) { setNote(e instanceof TypeError || (e as Error).name === 'TimeoutError' ? t.again : (e as Error).message); }
  };
  const add = async (list: FileList | File[]) => {
    const all = [...list], sound = all.find(isAudio);
    // The text box asks for the speaker's name next, so a topic typed before is cleared.
    if (sound) { setNote(''); await toWav(sound).then((w) => { setVoice(w); setFiles([]); setText(''); }, (e: Error) => setNote(e.message)); return; }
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

  // A PDF or a video can be taught, or they go through it themselves. A topic can only be taught.
  const film = !files.length && !voice && !!videoIn(text), own = files.length > 0 || film;
  useEffect(() => setLacks(false), [text, files, voice, self]);
  const go = () => {
    if (!ready) return;
    hello.hush();
    if (self && !own) { setLacks(true); return; }
    if (voice && !text.trim()) { setNote(t.whose); field.current?.focus(); return; }
    begin({ text: text.trim(), files, lang, teacher: who, ...(voice ? { voice } : {}), ...(self ? { how: 'self' as const } : { mode }), ...(model ? { model } : {}) });
  };
  const pickTeacher = (t: TeacherId) => { setWho(t); localStorage.setItem('samjhao:teacher', t); }, pickLang = (l: string) => { setLang(l); localStorage.setItem('samjhao:lang', l); };
  /** Back up to the chat box, with a topic already in it or the file window open. */
  const ask = (what: { text?: string; file?: boolean } = {}) => {
    if (what.text) { setText(what.text); setVoice(null); setFiles([]); setNote(''); }
    scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    field.current?.focus({ preventScroll: true });
    if (what.file) pick.current!.click();
  };
  const how = <a className="how" href="#how" onClick={(e) => { e.preventDefault(); const h = document.getElementById('how')!; h.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); }}><span lang={langTag(lang)}>{t.how}</span><Down /></a>;
  return (
    <>
    <div className="start hero" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.relatedTarget) setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
      <main>
        <h1 lang={langTag(lang)}>{t.ask}</h1>
        <p className="what" lang={langTag(lang)}>{t.what}</p>
        <Doors who={who} lang={lang} mode={mode} self={self} film={film} hello={hello} pick={setSelf} />
        <div className="bench">
        <form lang={langTag(lang)} onSubmit={(e) => { e.preventDefault(); go(); }}>
          <div className={over ? 'box over' : 'box'}>
            {files.length > 0 && (
              <ul className="files">
                {files.map((f) => (
                  <li key={f.name + f.size}><div className="icon"><Paper /></div><span>{f.name}</span><button type="button" aria-label={fill(t.remove_, { name: f.name })} title={fill(t.remove_, { name: f.name })} onClick={() => { setFiles(files.filter((x) => x !== f)); setNote(''); }}><Cross /></button></li>
                ))}
              </ul>
            )}
            {voice && <ul className="files"><li><div className="note-icon"><MicIcon off={false} /></div><span>{t.voiceNote}, {clockOf(wavSeconds(voice))}</span><button type="button" aria-label={t.removeNote} title={t.removeNote} onClick={() => { setVoice(null); setText(''); setNote(''); }}><Cross /></button></li></ul>}
            <textarea ref={field} rows={1} autoFocus maxLength={voice ? 40 : 500} aria-label={voice ? t.whose : t.ask} placeholder={voice ? t.whose : files.length ? t.focus : self ? t.link : t.topic} value={text} onChange={(e) => { setText(e.target.value.replace(/\n/g, ' ')); setNote(''); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); go(); } }} />
            <div className="row">
              <button type="button" className="round" aria-label={t.add} title={t.add} onClick={() => pick.current!.click()}><Plus /></button>
              <input ref={pick} type="file" accept="application/pdf,.pdf,audio/*,.opus,.m4a" multiple hidden onChange={(e) => { add(e.target.files!); e.target.value = ''; }} />
              <div className="with">
                <Choose who={who} lang={lang} hello={hello} pick={pickTeacher} />
                <Language value={lang} pick={pickLang} />
              </div>
              {!voice && <Recorder t={t} longest={ready ? SAID : LONGEST - 2} done={heard} fail={setNote} />}
              {ready && <button type="submit" className="round go" aria-label={t.start} title={t.start}><Arrow /></button>}
            </div>
          </div>
          {said && <div className="answer" role="status">
            {said.line && <p>{said.line.caption}</p>}
            {said.help && <Helplines who={said.help} />}
          </div>}
          {lacks && <p className="lacks" role="alert"><span>{fill(t.needsPdf, { name: t.named(who) })}</span><button type="button" lang="en" onClick={() => { setSelf(false); field.current?.focus(); }}>{TEACH}</button></p>}
          {(note || problem) && <p className="problem" role="alert">{note || t.told(problem)}</p>}
          {back && ready && !note && !problem && <p className="back" role="status">{t.loggedIn}</p>}
        </form>
        <section className="ways" aria-labelledby="ways">
          <h2 id="ways" lang="en">{self ? STUDY : TEACH}</h2>
          {self ? !own && <button type="button" className="open-pdf" lang={langTag(lang)} onClick={() => pick.current!.click()}><span><b>{t.openPdf}</b><small>{t.openPdfMore}</small></span><Paper /></button>
            : <><Modes lang={lang} on={mode} pick={setMode} /><Meaning lang={lang} on={mode} /></>}
        </section>
        {!own && !voice && <Front lang={lang} text={text} open={(id) => { hello.hush(); setCard(id); }} all={all} />}
        {how}
        </div>
      </main>
    </div>
    {card && <Sheet id={card} lang={lang} who={who} pick={pickTeacher} begin={(a) => { hello.hush(); begin({ ...a, mode }); }} close={() => setCard('')} />}
    <Landing who={who} lang={lang} hello={hello} pickTeacher={pickTeacher} pickLang={pickLang} ask={ask} />
    </>
  );
}
