import { useEffect, useRef, useSyncExternalStore } from 'react';
import { api } from '../lib/api.ts';
import { Eyes } from '../lib/eyes.ts';
import type { Tutor } from '../lib/tutor.ts';
import './eyes.css';

/** The button and the small picture share one camera for each lesson. */
const all = new WeakMap<Tutor, Eyes>();
const eyesOf = (t: Tutor) => { let e = all.get(t); if (!e) all.set(t, (e = new Eyes(t, api.look))); return e; };
const useEyes = (t: Tutor) => { const e = eyesOf(t); return [e, useSyncExternalStore(e.subscribe, e.snapshot)] as const; };

const Icon = ({ off }: { off: boolean }) => <svg width="29" height="29" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="13" height="12" rx="3" /><path d="M15 11L21.5 7.5V16.5L15 13Z" />{off && <path d="M3 2L20 22" strokeWidth="2.8" />}</svg>;

/** Off until the learner turns it on, and off again when they leave the lesson. */
export function CameraButton({ tutor }: { tutor: Tutor }) {
  const [eyes, s] = useEyes(tutor), on = s === 'on' || s === 'asking';
  useEffect(() => () => eyes.off(), [eyes]);
  return (
    <>
      <button aria-label="Camera" title={on ? 'Turn the camera off' : 'Let your teacher see you. Pictures leave your device, and we don’t save them.'} aria-pressed={on} onClick={() => eyes.toggle()}><Icon off={!on} /></button>
      {s !== 'off' && <p className="camera-note" aria-live="polite">{s === 'blocked' ? 'Camera blocked. Allow it in your browser.' : s === 'missing' ? 'No working camera was found.' : 'Pictures leave your device. We don’t save them.'}</p>}
    </>
  );
}

/** The learner as the teacher sees them, turned round like a mirror. */
export function SelfView({ tutor }: { tutor: Tutor }) {
  const [eyes, s] = useEyes(tutor), video = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (video.current) video.current.srcObject = eyes.stream; }, [eyes, s]);
  return s === 'on' ? <video ref={video} className="self" aria-label="You, on camera" autoPlay muted playsInline /> : null;
}
