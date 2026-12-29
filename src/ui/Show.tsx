import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { TeacherId } from '../../shared/teachers.ts';
import { api } from '../lib/api.ts';
import { SHUT } from '../lib/lips.ts';
import { Mouth } from '../lib/mouth.ts';
import { shown, type Page } from '../lib/page.ts';
import { words } from '../lib/words.ts';
import { Portrait } from './Face.tsx';
import type { Hello } from './hello.ts';
import { Pause } from './icons.tsx';
import './show.css';

/** In the order of `page.models`. */
const MODELS = ['engine', 'volcano', 'earth', 'butterfly'];
/** A 3D model turning, made ahead of time so that the page stays light. It stands still for those who asked for less motion. */
export const Turning = ({ of }: { of: string }) => <picture><source srcSet={`/moving/${of}-still.webp`} media="(prefers-reduced-motion: reduce)" /><img src={`/moving/${of}.webp`} alt="" loading="lazy" decoding="async" /></picture>;

/** The learner is a boy, so he always has a man's voice, and never the voice of the one teaching. Hindi and Hinglish have different speakers for Kabir, so each lends the other its own. */
const kidVoice = (who: TeacherId, lang: string): [lang: string, voice: TeacherId] => (who !== 'kabir' ? [lang, 'kabir'] : lang === 'hinglish' ? ['hi', 'kabir'] : lang === 'hi' ? ['hinglish', 'kabir'] : [lang, 'rao']);

/** A learner stops the teacher at a 3D model, and is answered. Four models to choose from, and all of it can be heard in the chosen teacher's voice. */
export function Show({ who, lang, page, hello }: { who: TeacherId; lang: string; page: Page; hello: Hello }) {
  const box = useRef<HTMLDivElement>(null), sound = useRef<HTMLAudioElement>(null), lips = useRef(new Mouth()), turn = useRef(0);
  const [of, setOf] = useState(0), [heard, setHeard] = useState(false), [at, setAt] = useState<'off' | 'wait' | 0 | 1>('off'), [failed, setFailed] = useState(false), [paused, setPaused] = useState(false);
  const shape = useCallback(() => (sound.current?.paused === false ? lips.current.shape() : SHUT), []);
  const t = words(lang), playing = typeof at === 'number', { ask, say } = page.models[of];
  const stop = () => { turn.current++; sound.current?.pause(); setPaused(false); setAt('off'); };
  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(); });
    eye.observe(box.current!);
    return () => { eye.disconnect(); turn.current++; };
  }, []);
  // Another choice, or a teacher saying hello, ends the talk.
  useEffect(() => { stop(); setHeard(false); setFailed(false); }, [who, lang, of]);
  useEffect(() => { if (hello.talking) stop(); }, [hello.talking]);

  const play = async () => {
    if (at === 'wait') return stop();
    // A pause keeps the place, even in the middle of a word.
    if (playing) { const a = sound.current!; if (paused) a.play().catch(stop); else a.pause(); return setPaused(!paused); }
    hello.hush(); setFailed(false); setAt('wait');
    const me = ++turn.current, a = sound.current!, urls: string[] = [];
    a.play().catch(() => {}); // Browsers allow sound only from inside a tap.
    const clips = [api.speech(ask, ...kidVoice(who, lang)), api.speech(say, lang, who)].map((x) => x.then((s) => s.whole).then((b) => { const u = URL.createObjectURL(b); urls.push(u); return u; }));
    clips.forEach((c) => c.catch(() => {}));
    try {
      for (const i of [0, 1] as const) {
        a.src = await clips[i];
        if (me !== turn.current) return;
        await a.play(); lips.current.follow(a); setHeard(true); setAt(i);
        await new Promise<void>((done) => { const look = () => { if (me !== turn.current || a.ended) done(); else setTimeout(look, 30); }; look(); });
        if (me !== turn.current) return;
      }
    } catch { if (me === turn.current) setFailed(true); }
    finally { Promise.allSettled(clips).then(() => urls.forEach((u) => URL.revokeObjectURL(u))); if (me === turn.current) setAt('off'); }
  };
  const label = at === 'wait' ? t.thinking : paused ? t.carryOn : playing ? t.pause : heard ? page.again : page.hear;
  return (
    <div className={`show${playing ? ` at-${at}` : ''}`} ref={box}>
      <div className="hear"><button type="button" aria-label={label} title={label} aria-busy={at === 'wait'} onClick={play}><Pause paused={!playing || paused} /></button><p aria-live="polite">{failed ? t.noSound : page.lead}</p></div>
      <audio ref={sound} hidden />
      <div className="turning"><Turning key={of} of={MODELS[of]} /></div>
      <div className="asked"><b>{page.wait}<i aria-hidden>{[10, 20, 14, 24, 12, 18].map((h, i) => <i key={i} style={{ '--i': i, height: h } as CSSProperties} />)}</i></b><p>{shown(ask, lang)}</p></div>
      <div className="told-back"><p>{shown(say, lang)}</p></div>
      <div className="teaches" aria-hidden><Portrait id={who} talking={at === 1 && !paused} mouth={shape} at={at === 1 ? 'learner' : 'slide'} box="-240 -150 480 520" /></div>
      <div className="models" role="group" aria-label="3D">{page.models.map((m, i) => <button type="button" key={i} aria-pressed={i === of} onClick={() => setOf(i)}><img src={`/moving/${MODELS[i]}-still.webp`} alt="" loading="lazy" />{m.name}</button>)}</div>
      <ul>{page.can.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}
