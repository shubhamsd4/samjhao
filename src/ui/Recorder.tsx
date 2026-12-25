import { useEffect, useRef, useState } from 'react';
import { MicIcon, Stop } from './icons.tsx';
import { clockOf, type Screen } from '../lib/words.ts';
import { LONGEST } from '../lib/note.ts';
import './recorder.css';

/** Records the microphone and hands over the finished recording. While it runs, it takes the whole row. */
export function Recorder({ t, done, fail }: { t: Screen; done: (f: File) => void; fail: (why: string) => void }) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const rec = useRef<MediaRecorder | null>(null), here = useRef(true), asking = useRef(false);
  // Leaving the screen throws the recording away and lets go of the microphone.
  useEffect(() => { here.current = true; return () => { here.current = false; rec.current?.stream.getTracks().forEach((x) => x.stop()); }; }, []);
  const on = seconds !== null;
  useEffect(() => {
    if (!on) return;
    const from = performance.now(), tick = setInterval(() => {
      const s = (performance.now() - from) / 1000;
      setSeconds(s);
      if (s >= LONGEST - 2) rec.current?.stop();
    }, 250);
    return () => clearInterval(tick);
  }, [on]);

  const start = async () => {
    if (asking.current) return;
    asking.current = true;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!here.current) { stream.getTracks().forEach((x) => x.stop()); return; }
      const r = new MediaRecorder(stream), parts: Blob[] = [], mine = stream;
      r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      r.onstop = () => {
        mine.getTracks().forEach((x) => x.stop());
        rec.current = null;
        if (!here.current) return;
        setSeconds(null);
        done(new File(parts, 'voice-note', { type: r.mimeType || 'audio/webm' }));
      };
      r.start();
      rec.current = r;
      fail('');
      setSeconds(0);
    } catch (e) {
      stream?.getTracks().forEach((x) => x.stop());
      if (here.current) fail((e as Error).name === 'NotFoundError' ? 'No microphone was found. You can add a recording with + instead.' : 'The microphone is blocked. Allow it in your browser, or add a recording with +.');
    } finally { asking.current = false; }
  };
  const label = on ? t.stopRecord : t.record;
  return (
    <div className={on ? 'recorder on' : 'recorder'}>
      {on && <><i /><p><b role="timer" aria-label={t.recording}>{clockOf(seconds)}</b>{t.anyLanguage}</p></>}
      <button type="button" className={on ? 'round go' : 'round'} aria-label={label} title={label} onClick={() => (on ? rec.current?.stop() : start())}>{on ? <Stop /> : <MicIcon off={false} />}</button>
    </div>
  );
}
