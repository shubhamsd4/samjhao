import { useEffect, useRef, useSyncExternalStore } from 'react';
import { api } from '../lib/api.ts';
import { Eyes } from '../lib/eyes.ts';
import { READS } from '../lib/notice.ts';
import type { Screen } from '../lib/words.ts';
import type { Tutor } from '../lib/tutor.ts';
import type { Glance } from '../../shared/types.ts';
import './eyes.css';

/** The button and the small picture share one camera for each lesson. */
const all = new WeakMap<Tutor, Eyes>();
const eyesOf = (t: Tutor) => { let e = all.get(t); if (!e) all.set(t, (e = new Eyes(t, api))); return e; };
const useEyes = (t: Tutor) => { const e = eyesOf(t); useSyncExternalStore(e.subscribe, e.snapshot); return [e, e.state] as const; };

const Icon = ({ off }: { off: boolean }) => <svg width="29" height="29" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="13" height="12" rx="3" /><path d="M15 11L21.5 7.5V16.5L15 13Z" />{off && <path d="M3 2L20 22" strokeWidth="2.8" />}</svg>;

/** What the last picture showed, in a word or two. Never how somebody seems to feel: that is only a guess. */
const seen = (g: Glance, t: Screen) => g.hand ? t.seenHand : g.good ? t.seenThumb : g.shows === 'page' && g.doing !== 'writing' ? t.seenPage : g.shows === 'object' ? t.seenObject : { lesson: t.seenHere, writing: t.seenWriting, phone: t.seenPhone, elsewhere: t.seenElsewhere, person: t.seenPeople, away: t.seenNobody, dark: t.seenDark }[g.doing];

/** Off until the learner turns it on, and off again when they leave the lesson. */
export function CameraButton({ tutor, t }: { tutor: Tutor; t: Screen }) {
  const [eyes, s] = useEyes(tutor), on = s === 'on' || s === 'asking';
  useEffect(() => () => eyes.off(), [eyes]);
  return (
    <>
      <button aria-label={t.camera} title={on ? t.cameraOff : t.cameraOn} aria-pressed={on} onClick={() => eyes.toggle()}><Icon off={!on} /></button>
      {s === 'on' && eyes.sees && <p className="camera-note seen">{seen(eyes.sees, t)}</p>}
      {s !== 'off' && <p className="camera-note" aria-live="polite">{s === 'blocked' ? t.cameraBlocked : s === 'missing' ? t.cameraMissing : eyes.closer && READS.includes(eyes.closer) ? t.cameraReading : t.cameraNote}</p>}
    </>
  );
}

/** The learner as the teacher sees them, turned round like a mirror. */
export function SelfView({ tutor, t }: { tutor: Tutor; t: Screen }) {
  const [eyes, s] = useEyes(tutor);
  return s === 'on' ? <Mirror stream={eyes.stream} label={t.you} /> : null;
}
export function Mirror({ stream, label }: { stream: MediaStream | null; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (video.current) video.current.srcObject = stream; }, [stream]);
  return <video ref={video} className="self" aria-label={label} autoPlay muted playsInline />;
}
