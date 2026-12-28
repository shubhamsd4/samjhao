import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { roman } from '../../shared/roman.ts';
import { language } from '../../shared/languages.ts';
import type { StudySession } from '../lib/begin-study.ts';
import type { Study as Store, StudyState } from '../lib/study.ts';
import { langTag, words, clockOf } from '../lib/words.ts';
import { Face } from './Face.tsx';
import { Mirror } from './Eyes.tsx';
import { Helplines } from './Helplines.tsx';
import { CameraIcon, CardsIcon, Cross, EndCall, Menu, MicIcon, Next, QuizIcon, Send, Sound } from './icons.tsx';
import { Picture } from './MadeSlide.tsx';
import { Practice } from './Practice.tsx';
import { Reader } from './Reader.tsx';
import type { Mood } from './rig.ts';
import { Bars, Dots } from './Waiting.tsx';
import { Watch } from './Watch.tsx';
import { Edge } from './Wave.tsx';
import './study.css';

const CAMERA = import.meta.env.VITE_CAMERA !== 'off';
const moodOf = (s: StudyState): Mood => {
  const p = s.practice;
  if (s.mode === 'listen') return 'listening';
  if (s.mode === 'think' || p?.at === 'loading') return 'thinking';
  if (p?.at === 'shown' && !p.self) return p.right[p.i] ? 'delighted' : 'encouraging';
  if (p?.at === 'done') return p.right.every((x) => x) ? 'delighted' : 'encouraging';
  if (p) return 'asking';
  if (s.mode === 'speak') return s.offer ? 'asking' : s.answer ? 'explaining' : 'telling';
  return s.playing ? 'watching' : s.offer ? 'asking' : 'calm';
};

/** What can be tapped instead of typed. Only in writing: aloud, they just say it. */
function Prompts({ study, s, name }: { study: Store; s: StudyState; name: string }) {
  // Three taps are quicker than finding words for it, so these are there in Voice too.
  if (s.offer === 'level' && !s.practice && s.mode !== 'think' && s.mode !== 'listen') return <div className="prompts">{([['new', 'New to me'], ['some', 'Know the basics'], ['strong', 'Know it well']] as const).map(([k, label]) => <button key={k} onClick={() => study.chooseLevel(k)}>{label}</button>)}</div>;
  if (!s.text || s.practice || s.mode === 'think' || (s.answer && !s.answer.over)) return null;
  const reply = (label: string, text = label) => <button key={label} onClick={() => study.type(text)}>{label}</button>;
  const list = s.offer === 'clear' ? [reply('Got it'), reply('Explain another way')] : s.offer === 'last' ? [reply('Yes'), reply('Not yet', 'No')] : s.offer === 'stuck' || s.offer === 'fast' || s.offer === 'camera' ? [reply('Yes'), reply('Not now')]
    : s.line && !s.answer ? [<button key="e" onClick={() => study.suggest('explain', 'Explain this simply')}>Explain this simply</button>, <button key="x" onClick={() => study.suggest('example', 'Give an example')}>Give an example</button>, ...(study.foreign ? [<button key="t" onClick={() => study.suggest('translate', `Say it in ${name}`)}>Say it in {name}</button>] : [])] : [];
  return list.length ? <div className="prompts">{list}</div> : null;
}

export function Study({ session, home, menu, teach }: { session: StudySession; home: () => void; menu: () => void; /** The teacher takes over from this page or this second. */ teach: (at: number) => void }) {
  const { study, files, eyes, loud, who } = session, s = useSyncExternalStore(study.subscribe, study.snapshot), field = useRef<HTMLInputElement>(null), wave = useRef<HTMLDivElement>(null), [text, setText] = useState('');
  useSyncExternalStore(eyes.subscribe, eyes.snapshot);
  const lang = s.lesson?.lang ?? session.lang, tag = langTag(lang), p = s.practice, name = words(lang).named(who), noMic = s.mic === 'blocked', silent = s.text || s.muted || noMic, cam = eyes.state === 'on' || eyes.state === 'asking';
  study.onTeach = () => teach(study.video ? Math.floor(s.time) : s.page);
  study.onMenu = menu; study.onEnd = home;
  useEffect(() => { loud.set = (x) => { if (study.state.mode === 'listen') wave.current?.style.setProperty('--loud', String(Math.min(1, 0.35 + x * 2.2))); }; return () => { loud.set = () => {}; }; }, [loud, study]);
  const size = s.mode === 'speak' ? 0.7 : s.mode === 'listen' ? 0.6 : s.mode === 'think' ? 0.3 : 0.12;
  useEffect(() => { wave.current?.style.setProperty('--loud', String(size)); }, [size]);
  // Names on this page are told to the speech recogniser once they have settled on it.
  const minute = Math.floor(s.time / 60);
  useEffect(() => { const id = setTimeout(() => session.listenFor(study.video ? (s.lesson?.sources[0]?.moments ?? []).filter((m) => Math.abs(m.start - study.state.time) < 90).map((m) => m.text).join(' ') : study.textOf(s.page)), 3000); return () => clearTimeout(id); }, [s.page, minute, s.lesson, s.pages.length, s.text, session, study]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement, on = el.closest?.('button, a, input, [role=menu]'), s = study.state, p = s.practice;
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') { if (p) study.clear(); else if (s.line) study.choose(null); else if (s.answer) study.clear(); return; }
      if (el instanceof HTMLInputElement) return;
      if (p) {
        const o = 'abc'.indexOf(e.key.toLowerCase()) >= 0 ? 'abc'.indexOf(e.key.toLowerCase()) : '123'.indexOf(e.key);
        if (p.at === 'ask' && p.kind === 'quiz' && o >= 0) return study.pick(o);
        if (!on && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (p.at === 'ask') study.flip(); else if (p.at === 'shown' && !p.self) study.next(); }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const right = e.key === 'ArrowRight'; if (study.video) study.seek(s.time + (right ? 10 : -10)); else study.act({ act: right ? 'next' : 'back' }); return; }
      if (e.key === ' ' && study.video && !on) { e.preventDefault(); study.act({ act: s.playing ? 'pause' : 'play' }); return; }
      // Any letter starts typing.
      if (e.key.length === 1 && e.key !== ' ') field.current?.focus();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [study]);

  const a = p ? null : s.answer, svg = a?.slide ? s.pictures[a.slide.id] : undefined, art = !!a?.slide && svg !== null, focus = a && a.now >= 0 && a.shown !== 0 ? a.lines[a.now]?.focus ?? [] : [];
  const heard = s.mode === 'listen' || s.mode === 'think' ? (language(lang).roman ? roman(s.heard) : s.heard) : '', caption = heard || (p?.at === 'empty' ? '' : s.caption), written = !!a && s.text;
  const status = s.mode === 'think' ? (written && !a!.lines.length ? '' : 'Thinking') : p?.at === 'loading' || s.text ? '' : noMic ? 'Your microphone is off. You can type.' : s.mic === 'offline' ? 'No connection. You can keep reading.' : s.muted ? 'You are muted' : s.mic === 'asking' ? '' : 'Listening';
  const camera = eyes.state === 'blocked' ? 'Your camera is blocked. Allow it in the browser.' : eyes.state === 'missing' ? 'No camera was found.' : eyes.state !== 'off' ? 'Pictures leave your device. They are not saved.' : s.offer === 'camera' ? 'Pictures leave your device. They are not saved.' : '';
  const hint = p ? (p.kind === 'quiz' ? 'Type A, B or C' : 'Type your answer') : s.line ? (s.line.shot ? 'Ask about this frame' : 'Ask about this selection') : silent ? `Type to ${name}` : 'Or type here';
  const send = () => { const t = text.trim(); if (!t) return; setText(''); study.type(t); };
  return (
    <div className={`study${study.video ? ' film' : ''}${p ? ' practising' : ''}${art || written ? ' answering' : ''}${s.mode === 'think' ? ' thinking' : ''}`} lang="en">
      <header className="study-top">
        <button className="menu" aria-label="Your lessons" title="Your lessons" onClick={menu}><Menu /></button>
        <h1 lang={tag}>{s.lesson?.title || session.name || 'Samjhao'}</h1>
        <div className="switches">
          {!s.text && <button aria-label={s.muted ? 'Unmute' : 'Mute'} title={noMic ? 'Your microphone is blocked' : s.muted ? 'Unmute' : 'Mute'} aria-pressed={s.muted || noMic} disabled={noMic} className={s.muted || noMic ? 'off' : 'on'} onClick={() => study.setMuted(!s.muted)}><MicIcon off={s.muted || noMic} /></button>}
          {CAMERA && <button aria-label={cam ? 'Turn the camera off' : 'Turn the camera on'} title={cam ? 'Turn the camera off' : 'Turn the camera on'} aria-pressed={cam} className={cam ? 'on' : ''} onClick={() => eyes.toggle()}><CameraIcon off={!cam} /></button>}
        </div>
        <div className="talk" role="group" aria-label="How you talk to your teacher">
          <button aria-pressed={!s.text} onClick={() => s.text && study.setText(false)}>Voice</button><button aria-pressed={s.text} onClick={() => !s.text && study.setText(true)}>Text</button>
        </div>
        <button className="teach" aria-label={`Let ${name} teach from here`} disabled={!s.lesson} onClick={() => study.onTeach()}><span className="long">Let {name} teach from here</span><span className="short">Teach me</span><Next /></button>
        <button className="leave" aria-label="End session" title="End session" onClick={home}><EndCall /></button>
      </header>
      <div className="desk-wave" aria-hidden><div className="wave" ref={wave}><Edge still={s.mode === 'quiet' && s.playing} /></div><div className="floor-fill" /></div>
      <div className="left">
        {study.video ? <Watch study={study} s={s} videoId={session.videoId} /> : <Reader study={study} s={s} files={files} count={session.count} />}
        {p && <Practice study={study} s={s} p={p} />}
      </div>
      <aside className="beside" aria-label={name}>
        <div className="says">
          {(art || written) && <div className={`answer${written ? ' written' : ''}`} key={a!.ask + (a!.slide?.id ?? '')}>
            {written && a!.ask && <p className="asked" lang={tag}>{a!.ask}</p>}
            {written && <div className="lines" lang={tag} aria-live="polite">{a!.lines.map((l, i) => <p key={i}>{l.caption}</p>)}{!a!.lines.length && <div className="writes"><p className="dim">{name} is writing<Dots /></p><Bars n={3} /></div>}</div>}
            {art && <div className={a!.slide!.visual.type === 'model' ? 'drawing solid' : 'drawing'}><Picture visual={a!.slide!.visual} focus={focus} reached={a!.shown === undefined ? a!.now + 1 : Math.max(1, a!.shown)} svg={svg ?? undefined} photo={s.photos[a!.slide!.id]} title={a!.slide!.title} wait="Drawing" lang={language(lang).id} /></div>}
            {written && a!.cite && <button className="from" onClick={() => study.show(a!.cite!)}><b>{study.video ? clockOf(a!.cite.start ?? 0) : `Page ${study.pageOf(a!.cite) || a!.cite.page}`}</b>{a!.cite.quote && <q>{a!.cite.quote}</q>}</button>}
          </div>}
          {!written && caption && <p className={heard ? 'line heard' : 'line'} lang={tag} aria-live="polite">{caption}</p>}
          {!written && !heard && a?.cite && !study.video && study.pageOf(a.cite) > 0 && study.pageOf(a.cite) !== s.page && <button className="link" onClick={() => study.show(a.cite!)}>Page {study.pageOf(a.cite)}</button>}
          {s.help && <Helplines who={s.help} />}
          {s.saved && <p className="saved" role="status">Saved. {s.text ? 'Type' : 'Say'} “bhool jao” to remove it.</p>}
          {s.error ? <p className="status bad" role="alert">{s.error}</p> : status && <p className={`status${status === 'Listening' ? ' live-on' : ''}`} role="status">{status === 'Listening' ? <Sound /> : s.muted && status === 'You are muted' ? <MicIcon off /> : null}{status}{status === 'Thinking' && <Dots />}</p>}
          {camera && <p className="camera-line" role="status">{camera}</p>}
        </div>
        <div className="me"><Face name={name} id={who} mouth={session.mouth} mood={moodOf(s)} said={s.caption} talking={s.mode === 'speak' && !s.text} at={a?.cite || s.playing ? 'slide' : 'learner'} /></div>
        {eyes.state === 'on' && <div className="mirror"><Mirror stream={eyes.stream} label="You" /></div>}
        <Prompts study={study} s={s} name={language(lang).name} />
        <form className="chat" onSubmit={(e) => { e.preventDefault(); send(); }}>
          {s.line && !p && <div className="chip"><b>{study.video ? clockOf(s.line.time ?? 0) : `Page ${s.line.page}`}</b>{s.line.shot && <img src={s.line.shot} alt="" />}<span>{s.line.shot ? (s.line.text ? 'This frame' : <>Reading the frame<Dots /></>) : s.line.text}</span><button type="button" aria-label="Remove selected text" onClick={() => study.choose(null)}><Cross /></button></div>}
          <input ref={field} type="text" maxLength={1000} aria-label={hint} placeholder={hint} value={text} enterKeyHint="send" autoComplete="off" onChange={(e) => setText(e.target.value)} />
          <div className="tools">
            <button type="button" aria-pressed={p?.kind === 'quiz'} onClick={() => (p?.kind === 'quiz' ? study.clear() : study.start('quiz'))}><QuizIcon />Quiz me</button>
            <button type="button" aria-pressed={p?.kind === 'cards'} onClick={() => (p?.kind === 'cards' ? study.clear() : study.start('cards'))}><CardsIcon />Flashcards</button>
            <button type="submit" className="send" aria-label="Send" disabled={!text.trim()}><Send /></button>
          </div>
        </form>
      </aside>
    </div>
  );
}
