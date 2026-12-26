import { useCallback, useEffect, useRef, useState } from 'react';
import type { TeacherId } from '../../shared/teachers.ts';
import { api } from '../lib/api.ts';
import { Voice } from '../lib/voice.ts';
import { SHUT } from '../lib/lips.ts';
import { words } from '../lib/words.ts';

/** A teacher's hello, said aloud in the chosen language. Only the latest one counts. */
export function useHello(lang: string) {
  const voice = useRef<Voice | null>(null), turn = useRef(0), [talking, setTalking] = useState(false), [line, setLine] = useState('');
  const hush = useCallback(() => { turn.current++; voice.current?.close(); voice.current = null; setTalking(false); setLine(''); }, []);
  useEffect(() => hush, [hush, lang]);
  const meet = async (id: TeacherId) => {
    hush();
    const mine = turn.current, v = voice.current = new Voice(lang, id);
    v.unlock();
    try {
      const l = await api.hello(lang, id);
      if (mine !== turn.current) return;
      setLine(l.caption);
      await v.play(l.say, 1, () => { if (mine === turn.current) setTalking(true); });
    } catch { if (mine === turn.current) setLine(words(lang).noSound); }
    if (mine === turn.current) setTalking(false);
  };
  /** Something the teacher answers on the start page. The voice was made ready in the tap that asked for it. */
  const answer = useCallback(async (v: Voice, say: string) => {
    hush();
    const mine = turn.current; voice.current = v;
    try { await v.play(say, 1, () => { if (mine === turn.current) setTalking(true); }); } catch { /* It can still be read. */ }
    if (mine === turn.current) setTalking(false);
  }, [hush]);
  return { talking, line, answer, meet, hush, mouth: () => voice.current?.mouth ?? SHUT };
}
export type Hello = ReturnType<typeof useHello>;
