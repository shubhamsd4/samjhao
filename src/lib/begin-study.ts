import type { Lips } from './lips.ts';
import type { Lesson, Progress } from '../../shared/types.ts';
import { teacher, type TeacherId } from '../../shared/teachers.ts';
import type { Ask } from '../ui/Start.tsx';
import { api } from './api.ts';
import { Eyes, type Sight } from './eyes.ts';
import { READS } from './notice.ts';
import { Mic } from './mic.ts';
import { Files } from './pdf.ts';
import { add, lessons, reached, touch } from './shelf.ts';
import { terms } from './sentences.ts';
import { Study } from './study.ts';
import { Voice } from './voice.ts';

export interface StudySession { n: number; who: TeacherId; lang: string; study: Study; files: Files; eyes: Eyes; /** PDFs that are still on this computer. */ count: number; name: string; videoId?: string; loud: { set: (x: number) => void }; mouth: () => Lips; /** The text of the page they are on, so that its names are heard correctly. */ listenFor: (text: string) => void }
const TEXT = 'samjhao:text', CAMERA = import.meta.env.VITE_CAMERA !== 'off', ASKED = 'samjhao:camera-offered';
/** The same links that the server knows. */
export const videoIn = (text: string) => { const u = text.match(/\S*(?:youtube\.com|youtu\.be)\/\S+/i)?.[0]; return u?.match(/(?:v=|youtu\.be\/|\/(?:shorts|embed|live|v)\/)([\w-]{11})(?![\w-])/)?.[1]; };

/** Everything that needs a tap (sound and the microphone) starts here, inside the tap. */
export function beginStudy(n: number, lang: string, who: TeacherId, ask: Ask | null, video: boolean, on: { ready(l: Lesson): void; failed(e: Error): void; /** What they wrote needed an answer instead. */ asked(p: Extract<Progress, { type: 'ask' }>): void }): { session: StudySession; open(l: Lesson): void; stop(): void } {
  const voice = new Voice(lang, who), files = new Files(ask?.files ?? []), text = localStorage.getItem(TEXT) === '1', videoId = videoIn(ask?.text ?? '');
  voice.unlock();
  if (ask?.from) files.lesson = ask.from;
  const study = new Study(voice, api, video, text, undefined, undefined, () => { if (!CAMERA || localStorage.getItem(ASKED) || !navigator.mediaDevices?.getUserMedia) return false; localStorage.setItem(ASKED, '1'); return true; });
  const loud = { set: (_: number) => {} };
  let mic: Mic | null = null, words: string[] = [], over = false, spoken = lang;
  const hearing = () => {
    const s = study.state;
    if (over) return;
    if (s.text !== (localStorage.getItem(TEXT) === '1')) { if (s.text) localStorage.setItem(TEXT, '1'); else localStorage.removeItem(TEXT); }
    const to = s.lesson?.lang;
    if (to && to !== spoken) { spoken = to; voice.speak(to); mic?.speak(to); }
    if (!s.text && !mic) {
      const mine = mic = new Mic(spoken, { start: () => study.onStart(), partial: (t) => study.onPartial(t), final: (t) => study.onFinal(t), level: (p) => loud.set(p), lost: (why) => { if (mic === mine) study.setMic(why); }, back: () => { if (mic === mine) study.setMic('on'); } });
      mine.muted = s.muted;
      study.setMic('asking');
      void mine.open().then((ok) => { if (ok) mine.terms(words); });
    } else if (s.text && mic) { mic.close(); mic = null; study.setMic('on'); }
    if (mic && mic.muted !== s.muted) mic.mute(s.muted);
  };
  study.subscribe(hearing); hearing();

  const sight: Sight = { glance: (id, a) => api.glance(id, a), /** Only something held up is worth a closer look. For the rest there are words ready. */ look: async (id, a) => (a.why && READS.includes(a.why) ? api.look(id, a) : { sees: '', do: 'say', with: 'yes', seems: 'fine' }) };
  const eyes = new Eyes({
    get state() { return { lesson: study.state.lesson } as never; },
    place: () => (study.state.lesson && !study.state.practice ? { step: 0, stage: 'teach' } : null),
    moment: () => (study.state.mode !== 'quiet' || study.state.practice ? null : { step: 0, stage: 'teach', line: study.state.caption, quietFor: Math.round(study.quietFor), sinceSpoke: Math.round(study.quietFor), sinceAsked: 9999, holding: study.away, recent: [] }),
    glimpse: () => {}, reading: () => {}, setCamera: (x: boolean) => { if (x) localStorage.setItem(ASKED, '1'); study.setCamera(x); }, frame: () => undefined,
    notice: (l, why) => (why ? study.noticed(why, l) : false), talking: () => study.state.mode === 'listen',
  }, sight);
  study.onCamera = () => { void eyes.on(); };

  const open = (l: Lesson) => {
    files.lesson = l.id; add(l); touch(l.id); study.open(l);
    const tell = () => { const s = study.state; if (s.pages.length) reached(l.id, s.page, s.pages.length); else if (s.length) reached(l.id, Math.floor(s.time / 60) + 1, Math.ceil(s.length / 60)); };
    study.subscribe(tell);
  };
  const abort = new AbortController();
  if (ask) api.create({ ...ask, how: 'self' }, (p) => { if (over) return; if (p.type === 'ready') { open(p.lesson); on.ready(p.lesson); } else if (p.type === 'ask') on.asked(p); else if (p.type === 'error') on.failed(new Error(p.message)); }, abort.signal).catch((e: Error) => { if (e.name !== 'AbortError' && !over) on.failed(e); });
  const session: StudySession = { n, who: teacher(who).id, lang, study, files, eyes, count: ask?.files.length ?? 0, name: ask?.files[0]?.name.replace(/\.pdf$/i, '') ?? '', videoId, loud, mouth: () => voice.mouth, listenFor: (t) => { words = terms(t); mic?.terms(words); } };
  return { session, open, stop: () => { over = true; abort.abort(); eyes.off(); mic?.close(); const id = study.id; study.close(); files.close(); if (id) api.over(id); } };
}
export const isSelf = (id: string) => !!lessons().find((x) => x.id === id)?.self;
