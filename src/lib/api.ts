import type { Mode } from '../../shared/modes.ts';
import type { Cue, CueAsk } from '../../shared/cues.ts';
import type { TeacherId } from '../../shared/teachers.ts';
import { snapshots, type Guessed } from './sketch.ts';
import { student, type Known } from './student.ts';
import type { AskPart, Item, Marked, PracticeAsk, Say, Spot, Turn } from '../../shared/study.ts';
import type { Level, Skill } from '../../shared/level.ts';
import type { AskAt, FactType, Note, Outcome, Tried } from '../../shared/student.ts';
import type { Activity, Care, CheckPart, Glance, GlanceAsk, Judged, Learner, Lesson, Line, Look, LookAsk, Photo, Progress, ReplyPart } from '../../shared/types.ts';

/** The free lessons are used: they log in first. */
export class LogInFirst extends Error {}

async function check(res: Response): Promise<Response> {
  if (res.ok) return res;
  const body = await res.json().catch(() => null) as { error?: string; login?: boolean } | null;
  if (body?.login) throw new LogInFirst(body.error);
  throw new Error(body?.error ?? 'The tutor can’t be reached. Check that it is running, then try again.');
}
const me = () => ({ 'x-student': student() });
const post = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json', ...me() }, body: JSON.stringify(body) });

/** Calls `each` for every line of a reply as it arrives. */
async function read<T>(res: Response, each: (x: T) => void) {
  const from = (await check(res)).body!.getReader(), text = new TextDecoder();
  let rest = '';
  for (;;) {
    const { done, value } = await from.read();
    rest += text.decode(value, { stream: !done });
    const rows = rest.split('\n');
    rest = rows.pop()!;
    for (const r of rows) if (r) each(JSON.parse(r));
    if (done) { if (rest) each(JSON.parse(rest)); return; }
  }
}

export interface Where { step: number; stage: string; line: string; history: { heard: string; said: string }[]; /** The option they picked in the quiz about this idea. */ picked?: number; /** The activity they are trying at home. */ doing?: string; /** They spoke while the lesson was paused. */ paused?: boolean; /** The question about themselves they are answering before the lesson. */ meeting?: string; /** How they came across on camera just now. */ seems?: string; /** Their camera is on. */ camera?: boolean; /** What they are holding up right now. */ shows?: string; /** What was last read on their page. */ page?: string; /** The teacher tells the idea again by itself, like this. */ redo?: string }

export const api = {
  async create(input: { text: string; lang: string; teacher: TeacherId; files: File[]; voice?: Blob; from?: string; how?: 'self'; at?: number; mode?: Mode; model?: string }, each: (p: Progress) => void, signal: AbortSignal) {
    const form = new FormData();
    form.append('text', input.text);
    form.append('lang', input.lang);
    form.append('teacher', input.teacher);
    if (input.from) form.append('from', input.from);
    if (input.model) form.append('model', input.model);
    if (input.how) form.append('how', input.how);
    if (input.mode) form.append('mode', input.mode);
    if (input.at) form.append('at', String(input.at));
    if (input.voice) { form.set('text', ''); form.append('by', input.text); form.append('voice', input.voice, 'note.wav'); }
    input.files.forEach((f) => form.append('files', f));
    await read<Progress>(await fetch('/api/lessons', { method: 'POST', headers: me(), body: form, signal }), each);
  },
  /** Asked before someone is sent to log in. Calls `each` only when they may be in danger. */
  care: async (text: string, lang: string, teacher: TeacherId, each: (p: Care) => void) => read<Care>(await fetch('/api/care', post({ text, lang, teacher })), each),
  /** What was said to the chat box, written down. */
  async dictate(clip: Blob, lang: string) {
    const form = new FormData(); form.append('lang', lang); form.append('clip', clip);
    return ((await (await check(await fetch('/api/dictate', { method: 'POST', headers: me(), body: form, signal: AbortSignal.timeout(45_000) }))).json()) as { text: string }).text;
  },
  lesson: async (id: string) => (await check(await fetch(`/api/lessons/${id}`))).json() as Promise<Lesson>,
  /** How a teacher would greet someone, before there is a lesson. */
  begin: async (lang: string, teacher: TeacherId, first: boolean, fresh: boolean) => ((await (await check(await fetch('/api/begin', post({ lang, teacher, first, fresh })))).json()) as { line: Line | null }).line,
  hello: async (lang: string, teacher: TeacherId) => (await check(await fetch(`/api/hello/${lang}?teacher=${teacher}`))).json() as Promise<Line>,
  /** The rest of the lesson another way. */
  mode: async (id: string, step: number, mode: Mode) => (await check(await fetch(`/api/lessons/${id}/mode`, post({ step, mode })))).json() as Promise<{ mode: Mode; wishes: string[]; lang: Lesson['lang']; steps: Lesson['steps'] }>,
  /** Short words for this moment. Ones that couldn't be written are missing. */
  cues: async (id: string, keys: Cue[], ask: CueAsk) => (await check(await fetch(`/api/lessons/${id}/cues`, post({ keys, ...ask })))).json() as Promise<Partial<Record<Cue, Line>>>,
  async reply(id: string, heard: string, at: Where, each: (p: ReplyPart | { part: 'error' }) => void, signal: AbortSignal, frame?: string) {
    await read(await fetch(`/api/lessons/${id}/reply`, { ...post({ heard, ...at, frame }), signal }), each);
  },
  // ---------- Reading or watching by oneself ----------
  sayings: async (id: string) => (await check(await fetch(`/api/lessons/${id}/sayings`))).json() as Promise<Record<Say, Line>>,
  ask: async (id: string, heard: string, spot: Spot, history: Turn[], typed: boolean, each: (p: AskPart) => void, signal: AbortSignal) => read<AskPart>(await fetch(`/api/lessons/${id}/ask`, { ...post({ heard, spot, history, typed }), signal }), each),
  practice: async (id: string, a: PracticeAsk, signal: AbortSignal) => ((await (await check(await fetch(`/api/lessons/${id}/practice`, { ...post(a), signal }))).json()) as { items: Item[] }).items,
  mark: async (id: string, i: Item, heard: string) => (await check(await fetch(`/api/lessons/${id}/mark`, post({ heard, ask: i.ask.caption, back: i.back.caption, quote: i.cite.quote })))).json() as Promise<Marked>,
  practised: (id: string, i: Item, right: boolean) => { fetch(`/api/lessons/${id}/practised`, post({ ask: i.ask.caption, idea: i.idea, right })).catch(() => {}); },
  asksLevel: async (id: string) => ((await (await check(await fetch(`/api/lessons/${id}/level`, { headers: me() }))).json()) as { ask: boolean }).ask,
  saysLevel: async (id: string, x: { level: Level } | { asked: string; heard: string }) => ((await (await check(await fetch(`/api/lessons/${id}/level`, post(x)))).json()) as { told: boolean }).told,
  frame: async (id: string, frame: string) => ((await (await check(await fetch(`/api/lessons/${id}/frame`, post({ frame })))).json()) as { text: string }).text,
  translate: async (id: string, line: string) => ((await (await check(await fetch(`/api/lessons/${id}/translate`, post({ line })))).json()) as { line: Line }).line,

  log: (id: string, heard: string, did: string) => { fetch(`/api/lessons/${id}/log`, post({ heard, did })).catch(() => {}); },
  /** A question about the learner, when this is a good moment for one. */
  wonder: async (id: string, at: AskAt, w: { step: number; line: string; recent: string[]; heard?: string }) => (await (await check(await fetch(`/api/lessons/${id}/wonder`, post({ at, ...w })))).json() as { line: Line | null }).line,
  /** What they said about themselves before the lesson. It may bring a new lesson, piece by piece. */
  fit: async (id: string, said: { asked: string; heard: string }[], each: (p: Progress) => void, signal: AbortSignal) => read<Progress>(await fetch(`/api/lessons/${id}/fit`, { ...post({ said }), signal }), each),
  went: (id: string, step: string, outcome: Outcome, answer?: Learner['answers'][0], tried: Tried[] = []) => { fetch(`/api/lessons/${id}/went`, post({ step, outcome, answer, tried })).catch(() => {}); },
  /** The lesson is over or was left. It still arrives when the page is being closed. */
  over: (id: string, done = false) => { fetch(`/api/lessons/${id}/over`, { ...post({ done }), keepalive: true }).catch(() => {}); },
  /** They are still here, and how far they are. */
  here: (id: string, x: { n?: number; of?: number; done?: boolean }) => { fetch(`/api/lessons/${id}/here`, post(x)).catch(() => {}); },
  quiet: (id: string, at: Where) => { fetch(`/api/lessons/${id}/quiet`, post(at)).catch(() => {}); },
  /** What the teacher knows about this learner. */
  known: async () => (await check(await fetch('/api/student', { headers: me() }))).json() as Promise<{ facts: Known[]; notes: Omit<Note, 'used'>[]; skills: Skill[]; ideas: number }>,
  setLevel: async (id: number, level: Level) => { await check(await fetch(`/api/student/skills/${id}`, { ...post({ level }), method: 'PATCH' })); },
  forgetSkill: async (id: number) => { await check(await fetch(`/api/student/skills/${id}`, { method: 'DELETE', headers: me() })); },
  /** `days` from today, for something coming up. */
  tell: async (type: FactType, words: string, days?: number) => { await check(await fetch('/api/student/facts', post({ type, fact: words, days }))); },
  /** Gives back the words as they were kept. */
  rewrite: async (fact: number, words: string) => ((await (await check(await fetch(`/api/student/facts/${fact}`, { ...post({ fact: words }), method: 'PATCH' }))).json()) as { fact: string }).fact,
  forget: async (fact: number) => { await check(await fetch(`/api/student/facts/${fact}`, { method: 'DELETE', headers: me() })); },
  forgetNote: async (lesson: string) => { await check(await fetch(`/api/student/notes/${lesson}`, { method: 'DELETE', headers: me() })); },
  /** Asks for the next idea to be written for this learner. */
  next: async (id: string, after: number, learner: Learner, each: (p: Progress) => void, chosen = false) => read<Progress>(await fetch(`/api/lessons/${id}/next`, post({ after, learner, chosen })), each),
  /** Something to try at home in this lesson, or null. */
  home: async (id: string) => (await check(await fetch(`/api/lessons/${id}/home`, { method: 'POST' }))).json() as Promise<Activity | null>,
  /** What kind of moment one small picture shows. */
  glance: async (id: string, ask: GlanceAsk) => (await check(await fetch(`/api/lessons/${id}/glance`, post(ask)))).json() as Promise<Glance>,
  look: async (id: string, ask: LookAsk) => (await check(await fetch(`/api/lessons/${id}/look`, post(ask)))).json() as Promise<Look>,
  /** Whether they want something from the tutor, rather than answer its question. */
  asks: async (id: string, line: string, heard: string) => ((await (await check(await fetch(`/api/lessons/${id}/asks`, post({ line, heard })))).json()) as { asks: boolean }).asks,
  judge: async (id: string, step: number, heard: string, frame?: string) => (await check(await fetch(`/api/lessons/${id}/judge`, post({ step, heard, frame })))).json() as Promise<Judged>,
  /** Says how a guess compares with what really happened. */
  guess: async (id: string, step: number, g: Guessed) => (await (await check(await fetch(`/api/lessons/${id}/guess`, post({ step, heard: g.text, pictures: await snapshots(g) })))).json() as { line: Line | null }).line,
  /** After two misses: what may be missing, and one quick question to find out. */
  stuck: async (id: string, step: number, learner: Learner) => (await check(await fetch(`/api/lessons/${id}/stuck`, post({ step, learner })))).json() as Promise<{ think: Line; ask: Line } | null>,
  check: async (id: string, step: number, heard: string, each: (p: CheckPart | { part: 'error' }) => void) => read(await fetch(`/api/lessons/${id}/check`, post({ step, heard })), each),
  /** The picture arrives in pieces. Each call has everything drawn so far, and null means it couldn't be drawn. */
  draw: async (id: string, slide: string, each: (svg: string | null, photo?: Photo) => void) => read<{ svg: string | null; photo?: Photo }>(await fetch(`/api/lessons/${id}/draw/${slide}`, { method: 'POST' }), (x) => each(x.svg, x.photo)),
  /** The address answers at once, so a line can be played while the rest of it is still being made. */
  speech: async (text: string, lang: string, teacher: string) => { const r = await check(await fetch('/api/speech', post({ text, lang, teacher }))); return { live: `/api/speech/${r.headers.get('x-clip')}`, whole: r.blob() }; },
  /** How the internet is, as it changes. Losing our own server counts as no internet. */
  net: (tell: (n: 'ok' | 'slow' | 'down') => void) => {
    let s: EventSource, lost: ReturnType<typeof setTimeout> | undefined, again: ReturnType<typeof setTimeout> | undefined, over = false;
    const well = () => { clearTimeout(lost); lost = undefined; };
    const open = () => {
      s = new EventSource('/api/net');
      s.onmessage = (e) => { well(); tell(e.data); };
      s.onerror = () => {
        // It was answered, only not with this: that says nothing about the internet, so nothing is claimed.
        if (s.readyState === EventSource.CLOSED) { well(); tell('ok'); again = setTimeout(() => { if (!over) open(); }, 5000); } else /* The browser opens it again by itself, after a second. */ lost ??= setTimeout(() => tell('down'), 5000);
      };
    };
    open();
    return () => { over = true; well(); clearTimeout(again); s.close(); };
  },
  /** The learner may have finished: the answer to what they said so far is begun. */
  ahead: (id: string, heard: string, at: Where) => { fetch(`/api/lessons/${id}/ahead`, post({ heard, ...at })).catch(() => {}); },
};
