import fs from 'node:fs';
import path from 'node:path';
import { getRequestListener } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createServer, type IncomingMessage } from 'node:http';
import { randomUUID } from 'node:crypto';
import { Hono, type Context } from 'hono';
import { stream } from 'hono/streaming';
import { bodyLimit } from 'hono/body-limit';
import { DATA, ROOT, env } from './env.ts';
import { carryOn, going, heard as noted, inLesson, request, told as noteTold, tracing, type Going } from './smith.ts';
import { LIMIT, payFor, spent } from './budget.ts';
import { addressOf } from './address.ts';
import { free, inviting, left, LOG_IN, take } from './free.ts';
import { dictate, hearRecording, readPdf, readSpeech, startSpeech, sarvamKey } from './sarvam.ts';
import { readVideo, videoId } from './youtube.ts';
import { activity } from './home.ts';
import { describe, isFrame, look, readWork } from './look.ts';
import { watch } from './watch.ts';
import { playRoutes } from './play.ts';
import { learnWays } from './ways.ts';
import { advance, buildLesson, diagramSlides, draw, MODE, newLesson, rebuild, replan, whoIs } from './lesson.ts';
import { modeOf } from '../shared/modes.ts';
import { allSkills, refit, skillsLine, skillsOn, type Asked } from './pitch.ts';
import { LEVELS } from '../shared/level.ts';
import { accounts } from './accounts.ts';
import { compare, guessOf, isGuess } from './guess.ts';
import { diagnose, mend, type Doubt } from './stuck.ts';
import { ahead, judge, relevant, reply, whichOption, type Ahead, type Moment } from './tutor.ts';
import { cues } from './cues.ts';
import { chose } from './pickup.ts';
import { studyRoutes } from './study-routes.ts';
import { atDoor, inDanger, welcome } from './door.ts';
import { rememberAddresses } from './lookup.ts';
import { net } from './net.ts';
import { CUES, type Cue } from '../shared/cues.ts';
import { teacher } from '../shared/teachers.ts';
import { PHOTO_FILE, photoAt } from './photos.ts';
import { listen } from './listen.ts';
import { language, type Lang } from '../shared/languages.ts';
import { sameWords } from '../shared/same.ts';
import { added } from '../shared/commands.ts';
import { alarm, alarmAbout, reachable, steady } from './guard.ts';
import { asksTutor, notAnExplanation } from './agent.ts';
import { teach, thinkAhead, FAST, type Thinking } from './fast.ts';
import { decide, quiet } from './deep.ts';
import { lookBack, NEVER, question } from './student.ts';
import { offer } from './offer.ts';
import { memory } from './memory.ts';
import { noteLesson } from './notes.ts';
import { forLesson, forPitch } from './context.ts';
import { dropPicture, forgetSessions, newTurn, session, trace } from './session.ts';
import { known, likes } from './lesson.ts';
import { guestOf, login, userOf } from './login.ts';
import { owner } from './owner.ts';
import { jot } from './jot.ts';
import { BODIES } from '../shared/play/bodies.ts';
import { ASK_AT, FACT_TYPES, MOST_WORDS, OUTCOMES, WAYS, type Tried } from '../shared/student.ts';
import type { Care, CheckPart, Learner, Lesson, Line, LookAsk, MadeSlide, Progress, ReplyPart, Source, Why } from '../shared/types.ts';

rememberAddresses();
const PORT = Number(process.env.PORT || 3210);
const LESSONS = path.join(DATA, 'lessons'), FILES = path.join(DATA, 'files');
fs.mkdirSync(LESSONS, { recursive: true });
fs.mkdirSync(FILES, { recursive: true });
const MAX_FILES = 5, MAX_BYTES = 25 * 1024 * 1024, MAX_PAGES = 40;
/** All the files of one lesson together. A small server has too little memory for more. */
const MAX_ALL = env('SAMJHAO_UPLOAD_MB') ? Number(env('SAMJHAO_UPLOAD_MB')) * 1024 * 1024 : MAX_FILES * MAX_BYTES;
/** Files are held in memory while they come in, so large ones are taken one after the other. */
let taking = false;
const inLine: (() => void)[] = [];
async function inTurn<T>(f: () => Promise<T>): Promise<T> {
  if (taking) await new Promise<void>((r) => inLine.push(r)); else taking = true;
  try { return await f(); } finally { const next = inLine.shift(); if (next) next(); else taking = false; }
}

const MAX_SPEECH = 10 * 60;
/** The browser turns every recording into the same simple format before sending it. */
function readWav(b: Buffer): Int16Array {
  if (b.length < 44 || b.toString('latin1', 0, 4) !== 'RIFF' || b.readUInt32LE(24) !== 16000 || b.readUInt16LE(22) !== 1 || b.readUInt16LE(34) !== 16) throw new Oops('That recording could not be read.');
  const pcm = new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + 44 + Math.floor((b.length - 44) / 2) * 2));
  if (pcm.length > MAX_SPEECH * 16000) throw new Oops('Recordings can be up to 10 minutes long.');
  if (pcm.length < 5 * 16000) throw new Oops('That recording is too short to teach from.');
  return pcm;
}

const ID = /^[\w-]{6,40}$/;
const open = new Map<string, Lesson>();
const file = (id: string) => path.join(LESSONS, id + '.json');
/** Finished pictures by lesson and slide. A slide's final text replaces its draft while the picture is being drawn, so the picture is put on whichever is there. */
const drawnFor = new Map<string, MadeSlide['visual']>();
const keepPictures = (l: Lesson) => { for (const s of diagramSlides(l)) { const v = drawnFor.get(`${l.id}/${s.id}`), had = s.visual; if (v && v !== had && !(had.type === 'diagram' && had.svg) && !(had.type === 'photo' && had.photo)) s.visual = v; } };
const save = (l: Lesson) => { keepPictures(l); open.set(l.id, l); fs.writeFileSync(file(l.id), JSON.stringify(l)); };
function load(id: string): Lesson {
  const l = ID.test(id) ? open.get(id) ?? (fs.existsSync(file(id)) ? JSON.parse(fs.readFileSync(file(id), 'utf8')) as Lesson : null) : null;
  if (!l) throw new Oops('That lesson was not found.', 404);
  open.set(id, l);
  return l;
}
/** An error whose message is safe and useful to show to the learner. */
class Oops extends Error { constructor(message: string, readonly status: 400 | 404 = 400) { super(message); } }

/** The new way: a fast and a deep teacher who know the learner. SAMJHAO_TEACHER=one brings back the old one. */
const TWO = env('SAMJHAO_TEACHER') !== 'one';
/** Someone who is logged in is the same learner everywhere. Anyone else is known by the id their browser made, which only that browser knows. Without one, nothing is remembered. */
const studentOf = (c: Context) => userOf(c)?.student ?? guestOf(c) ?? `nobody-${randomUUID()}`;
/** Has what is known about them ready for whoever writes this lesson. An interest is offered for every third idea at most, so the lesson isn't all about it. */
function knowing(l: Lesson, student: string, isNew = false) {
  if (!TWO) return;
  let n = 0;
  // What another teacher passed on is used straight away, once: the first words have just said that it is known.
  const told = isNew ? memory().handed(student, l.teacher) : null;
  if (told) { memory().told(student, told.id, l.teacher); likes.set(l.id, told.fact); }
  known.set(l.id, () => forLesson(student, l.title || l.topic || '', told && !n ? `They were just told that you know this: "${told.fact}" Teach the first idea through it, with that as its main example, unless the idea does not truly happen in it.` : '', memory(), n++ % 3 === (told ? 0 : 1)));
  const facts = known.get(l.id)!;
  // Before the subject is worked out all their subjects are given, so that the same one keeps its name. After that, only this one.
  known.set(l.id, () => (l.pitch ? skillsLine(skillsOn(student, l.pitch.subject)) : allSkills(student)) + facts());
  whoIs.set(l.id, () => forPitch(student));
  for (const m of [known, whoIs]) if (m.size > 300) m.delete(m.keys().next().value!);
}

const app = new Hono();
app.onError((e, c) => {
  if (e instanceof Oops) return c.json({ error: e.message }, e.status);
  console.error(e);
  return e.name === 'BudgetError' ? c.json({ error: e.message }, 429) : c.json({ error: 'Something went wrong. Please try again.' }, 500);
});

login(app); free(app);
/** Whoever sends a request pays for what it starts, up to their share of the day. */
app.use('/api/*', (c, next) => payFor({ visitor: userOf(c)?.student ?? guestOf(c) ?? undefined, address: addressOf((c.env as { incoming?: IncomingMessage }).incoming) }, next));
/** Every request is one trace. The camera's quick looks are left out, because there is one every few seconds. */
app.use('/api/*', (c, next) => {
  const [, , first, id, last] = c.req.path.split('/'), name = first === 'lessons' ? last ?? 'new lesson' : first === 'speech' ? 'voice' : first;
  return ['glance', 'health', 'net', 'here', 'owner'].includes(name) ? next() : request(name, studentOf(c), first === 'lessons' && last ? id : undefined, next);
});

app.get('/api/health', (c) => c.json({ ok: true, sarvam: !!sarvamKey(), claude: !!env('ANTHROPIC_API_KEY'), spent: +spent().toFixed(3), limit: LIMIT, langsmith: tracing(), teacher: TWO ? `two, fast: ${FAST()}` : 'one' }));
/** How a teacher greets someone who is choosing one. Written once for each teacher and language and then kept, so a tap is answered at once. */
const greeting = new Map<string, Promise<Line>>();
async function greet(lang: Lang, who: ReturnType<typeof teacher>['id']): Promise<Line> {
  const file = path.join(DATA, 'hellos', `${lang}-${who}.json`);
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* not written yet */ }
  const line = (await cues(null, ['hello'], { step: -1 }, { lang, teacher: who })).hello;
  if (!line) throw new Oops('The teacher can’t speak right now.');
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(line));
  return line;
}
app.get('/api/hello/:lang', async (c) => {
  const lang = language(c.req.param('lang')).id, who = teacher(c.req.query('teacher')).id, key = `${lang}-${who}`;
  if (!greeting.has(key)) greeting.set(key, greet(lang, who).finally(() => greeting.delete(key)));
  return c.json(await greeting.get(key)!);
});
/** Whether the internet is good enough for a lesson, told as it changes. */
app.get('/api/net', (c) => {
  let stop = () => {}, beat: ReturnType<typeof setInterval>;
  const end = () => { stop(); clearInterval(beat); };
  const body = new ReadableStream({ start(to) { const put = (x: string) => { try { to.enqueue(new TextEncoder().encode(x)); } catch { end(); } }; put('retry: 1000\n\n'); beat = setInterval(() => put(': here\n\n'), 15_000); stop = net.follow((n) => put(`data: ${n}\n\n`)); }, cancel: end });
  c.req.raw.signal.addEventListener('abort', end);
  return new Response(body, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
});
/** What a teacher may call whoever is logged in. */
const called = (c: Context) => { const name = accounts().callName(studentOf(c)); return name ? { name } : {}; };
/** The first words of a lesson that is about to be asked for. New ones every time. */
app.post('/api/begin', async (c) => {
  const b = await c.req.json<any>(), who = teacher(String(b.teacher)).id, told = TWO && b.fresh === true ? memory().handed(studentOf(c), who) : null;
  return c.json({ line: (await cues(null, ['begin'], { step: -1, first: b.first === true, ...called(c), ...(told ? { told: { from: teacher(told.from).name, fact: told.fact } } : {}) }, { lang: language(String(b.lang)).id, teacher: who })).begin ?? null });
});
/** Short words for a moment in the lesson. Ones that couldn't be made are missing. */
app.post('/api/lessons/:id/cues', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), keys = [...new Set<Cue>((Array.isArray(b.keys) ? b.keys : []).filter((k: Cue) => CUES.includes(k)))].slice(0, 6);
  if (!keys.length) return c.json({});
  // On the way to an answer that needs care, a cheerful "one moment" would be wrong.
  const bad = TWO && b.heard && keys.includes('moment') ? alarm(text(b.heard, 500)).catch(() => null) : null, out = await cues(l, keys, { guest: inviting(c), ...called(c), step: Number.isInteger(b.step) ? b.step : -1, line: text(b.line, 400), heard: text(b.heard, 500), recent: (Array.isArray(b.recent) ? b.recent : []).slice(-10).map((x: unknown) => text(x, 160)), ...(Number.isInteger(b.next) ? { next: b.next } : {}), ...(b.why === 'soon' || b.why === 'thinking' ? { why: b.why } : {}) });
  // Only the quick look is waited for. A slow one must not leave them in silence.
  if (await Promise.race([bad, new Promise((r) => setTimeout(r, 1200, null))])) { delete out.moment; delete out.still; delete out.back; }
  return c.json(out);
});
/** Who a lesson was written for is only a reading of them, so it isn't sent out. */
const shown = ({ pitch, ...l }: Lesson): Lesson => l;
app.get('/api/lessons/:id', (c) => c.json(shown(load(c.req.param('id')))));

app.get('/api/lessons/:id/files/:source', (c) => {
  const l = load(c.req.param('id')), s = l.sources.find((x) => x.id === c.req.param('source') && x.kind === 'pdf');
  const at = s && path.join(FILES, `${l.id}-${s.id}.pdf`);
  if (!at || !fs.existsSync(at)) throw new Oops('That file was not found.', 404);
  return c.body(fs.readFileSync(at), 200, { 'content-type': 'application/pdf', 'cache-control': 'private, max-age=86400' });
});

app.get('/api/photos/:file', (c) => {
  const f = c.req.param('file');
  if (!PHOTO_FILE.test(f) || !fs.existsSync(photoAt(f))) throw new Oops('That photo was not found.', 404);
  return c.body(fs.readFileSync(photoAt(f)), 200, { 'content-type': `image/${f.endsWith('jpg') ? 'jpeg' : f.split('.')[1]}`, 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=604800, immutable' });
});

/** Someone without a free lesson left still gets help when they are in danger. The numbers come first, the words when they are written. Nothing comes back for anything else. */
app.post('/api/care', async (c) => {
  const b: any = await c.req.json().catch(() => ({})), said = text(b.text, 500), lang = language(String(b.lang ?? '')).id as Lang, who = teacher(String(b.teacher ?? '')).id;
  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  c.header('cache-control', 'no-store');
  return stream(c, async (out) => {
    if (!await inDanger(said)) return;
    const tell = (p: Care) => out.write(JSON.stringify(p) + '\n');
    await tell({ line: null, help: ['mind', 'now'] });
    const { line, help } = await welcome('care', said, lang, who);
    await tell({ line, help: help ?? ['mind', 'now'] });
  });
});

app.post('/api/lessons', bodyLimit({ maxSize: MAX_ALL + 100_000, onError: (c) => c.json({ error: `Those files are too large. Add up to ${Math.round(MAX_ALL / 1024 / 1024)} MB at a time.` }, 413) }), async (c) => {
  if (left(c) === 0) return c.json({ error: LOG_IN, login: true }, 401);
  const form = await (Number(c.req.header('content-length') ?? Infinity) > 1_000_000 ? inTurn(() => c.req.formData()) : c.req.formData()), student = studentOf(c);
  const text = String(form.get('text') ?? '').trim().slice(0, 500);
  const lang = language(String(form.get('lang') ?? '')).id as Lang;
  const files = form.getAll('files').filter((f): f is File => f instanceof File);
  const who = teacher(String(form.get('teacher') ?? '')).id;
  // The same material taught again, in another language or by another teacher.
  const old = form.get('from') ? load(String(form.get('from'))) : null;
  const note = form.get('voice'), by = String(form.get('by') ?? '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Your teacher';
  const pcm = note instanceof File ? readWav(Buffer.from(await note.arrayBuffer())) : null;
  if (!text && !files.length && !pcm && !old) throw new Oops('Add a PDF, or type what you want to learn.');
  if (files.length > MAX_FILES) throw new Oops(`Add up to ${MAX_FILES} PDFs at a time.`);
  const pdfs = await Promise.all(files.map(async (f) => {
    if (f.size > MAX_BYTES) throw new Oops(`${f.name} is larger than 25 MB.`);
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (!Buffer.from(bytes.subarray(0, 1024)).includes('%PDF-')) throw new Oops(`${f.name} is not a PDF.`);
    return { name: f.name.slice(0, 120), bytes };
  }));
  const link = text.match(/\S*(?:youtube\.com|youtu\.be)\/\S+/i)?.[0], video = link ? videoId(link) : null;
  if (link && !video) throw new Oops('That YouTube link doesn’t point to a video.');
  if (!link && /^https?:\/\/\S+$/i.test(text)) throw new Oops('Only YouTube links work here. For a web page, save it as a PDF first.');
  if (pcm && (pdfs.length || video)) throw new Oops('Use a recording, a video or PDFs, one kind at a time.');
  if (video && pdfs.length) throw new Oops('Use a video or PDFs, one kind at a time.');

  // Only a PDF or a video can be read or watched by oneself. It is the same material, so changing over to that costs nothing.
  const self = form.get('how') === 'self' && (!!pdfs.length || !!video || old?.kind === 'pdf' || old?.kind === 'video'), at = Number(form.get('at') ?? NaN);
  const giveBack = self && old ? () => {} : take(c);
  if (!giveBack) return c.json({ error: LOG_IN, login: true }, 401);
  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  c.header('cache-control', 'no-store');
  return stream(c, async (out) => {
    // Writes are queued so that two steps finishing together can't mix their lines.
    let last: Promise<unknown> = Promise.resolve();
    // A lesson that will not be given is looked at while it is being prepared. Nothing of it is sent before that is known.
    let fit: Promise<unknown> = Promise.resolve();
    const tell = (p: Progress) => { last = last.then(() => (p.type === 'error' ? null : fit)).then((bad) => bad || out.write(JSON.stringify('lesson' in p ? { ...p, lesson: shown(p.lesson) } : p) + '\n')).catch(() => {}); };
    try {
      // A hello or a joke gets an answer. It is not made into a lesson, and it doesn't use up a free one.
      const focus = old ? old.topic ?? '' : link ? text.replace(link, '').trim() : text, kind = old || pcm ? null : await atDoor(focus, !!link || pdfs.length > 0);
      if (kind) { giveBack(); tell({ type: 'ask', ...await welcome(kind, focus, lang, who) }); await last; return; }
      tell({ type: 'in' });
      let sources: Source[] = [];
      if (old) sources = structuredClone(old.sources);
      else if (pcm) {
        const moments = (await hearRecording(pcm)).map((m, i) => ({ id: `m${i + 1}`, ...m }));
        if (moments.map((m) => m.text).join(' ').split(/\s+/).length < 15) throw new Oops('There wasn’t enough speech in that recording to teach from.');
        sources = [{ id: 's1', kind: 'voice', name: by, pages: [], moments }];
      } else if (video) sources = [await readVideo(video, 's1')];
      else if (pdfs.length) {
        // The page limit is shared, so many files don't make one endless lesson.
        const each = Math.floor(MAX_PAGES / pdfs.length);
        sources = await Promise.all(pdfs.map(async (f, i): Promise<Source> => {
          const { pages, total } = await readPdf(f.bytes, `s${i + 1}`, each).catch((e) => { if (e.name === 'BudgetError') throw e; console.error(e); throw new Oops(`${f.name} could not be read. It may be damaged or locked.`); });
          if (!pages.some((p) => p.blocks.length)) throw new Oops(`${f.name} has no readable text.`);
          return { id: `s${i + 1}`, kind: 'pdf', name: f.name, pages, moments: [], ...(total > pages.length ? { totalPages: total } : {}) };
        }));
      }
      const lesson = newLesson(sources, lang, who), mode = modeOf(form.get('mode') ?? old?.mode), model = old ? old.model : sources.length ? '' : String(form.get('model') ?? '');
      if (!self && mode !== 'normal') lesson.mode = mode;
      if (model && Object.hasOwn(BODIES, model)) lesson.model = model;
      // The first page or the first seconds are the beginning, so that is a lesson like any other.
      if (old && Number.isFinite(at) && at > (old.kind === 'pdf' ? 1 : 15)) lesson.from = Math.round(at);
      if (old) for (const s of sources) { const f = path.join(FILES, `${old.id}-${s.id}.pdf`); if (fs.existsSync(f)) fs.copyFileSync(f, path.join(FILES, `${lesson.id}-${s.id}.pdf`)); }
      const cut = sources.filter((s) => s.totalPages);
      if (cut.length) lesson.note = cut.map((s) => `${s.name}: this lesson covers the first ${s.pages.length} of ${s.totalPages} pages.`).join(' ');
      pdfs.forEach((f, i) => fs.writeFileSync(path.join(FILES, `${lesson.id}-s${i + 1}.pdf`), f.bytes));
      // The lesson is open from here on: questions work while later slides are still being written.
      open.set(lesson.id, lesson); inLesson(lesson.id);
      if (!student.startsWith('nobody-')) accounts().visit(lesson.id, student);
      knowing(lesson, student, true);
      const plan = lesson.steps, material = sources.flatMap((s) => (s.moments.length ? s.moments.map((x) => x.text) : s.pages.slice(0, 4).flatMap((p) => p.blocks.map((x) => x.text)))).join(' ').slice(0, 2500);
      // Typed words were looked at before this. Here it is about what a PDF, a video or a recording would teach.
      const about = TWO && !old && material ? alarmAbout(focus, material) : Promise.resolve(null);
      fit = about;
      const stopped = about.then(async (bad) => {
        if (!bad) return new Promise<never>(() => {});
        // Without its steps the lesson is no longer wanted, so the writing of it ends.
        lesson.steps = []; open.delete(lesson.id);
        throw new Oops((await steady({ lang, teacher: who }, bad, focus || lesson.title)).map((x) => x.caption).join(' ') || 'That can’t be taught here. Please choose another topic.');
      });
      if (self) {
        Object.assign(lesson, { self: true, title: sources[0].name.replace(/\.pdf$/i, ''), ...(focus ? { topic: focus } : {}), ...(old?.pitch ? { pitch: old.pitch } : {}) });
        await Promise.race([stopped, about.then((bad) => bad && stopped)]);
        save(lesson); tell({ type: 'read', lesson }); tell({ type: 'ready', lesson });
        await last;
        return;
      }
      await Promise.race([stopped, buildLesson(lesson, focus, (p) => {
        tell(p);
        // The first picture is started at once, because it is the only one the learner could be left waiting for.
        if (p.type === 'step' && p.index === 0 && !p.step.more && p.step.slide.kind === 'made') drawing(lesson, p.step.slide);
        // Whoever read it by themselves until here has shown or said how much they know.
      }, false, old?.self && old.pitch?.sure ? old.pitch : undefined)]);
      if (await about) await stopped;
      // It was made anew for what they said about themselves. That one is sent to them where they said it.
      if (lesson.steps !== plan) return;
      save(lesson);
      tell({ type: 'ready', lesson });
    } catch (e) {
      const err = e as Error;
      giveBack(); // A lesson that could not be made doesn't count.
      if (!(err instanceof Oops)) console.error(err);
      const own = err instanceof Oops || err.name === 'BudgetError' || /^(This video|Nothing in|The lesson|YouTube|Reading this)/.test(err.message);
      tell({ type: 'error', message: own ? err.message : 'The lesson could not be made. Please try again.' });
    }
    await last;
  });
});

interface Drawing { soFar: string; watchers: Set<(svg: string) => void>; done: Promise<unknown> }
const busy = new Map<string, Drawing>();
/** Draws a slide's diagram once, however many times it is asked for. */
function drawing(l: Lesson, s: MadeSlide): Drawing {
  const key = `${l.id}/${s.id}`;
  let d = busy.get(key);
  if (!d) {
    const mine: Drawing = d = { soFar: '', watchers: new Set(), done: Promise.resolve() };
    busy.set(key, mine);
    mine.done = draw(s, (svg) => { mine.soFar = svg; mine.watchers.forEach((w) => w(svg)); }, diagramSlides(l).flatMap((x) => (x.visual.type === 'photo' && x.visual.photo ? [x.visual.photo.page] : [])))
      .then(() => { if ((s.visual.type === 'diagram' && s.visual.svg) || (s.visual.type === 'photo' && s.visual.photo)) drawnFor.set(key, s.visual); keepPictures(l); if (l.steps.every((x) => x.state !== 'writing' && x.state !== 'slide')) save(l); })
      .finally(() => busy.delete(key));
    mine.done.catch(() => {});
  }
  return d;
}
const extras = new Map<string, MadeSlide>();

app.post('/api/lessons/:id/draw/:slide', async (c) => {
  const l = load(c.req.param('id')), id = c.req.param('slide');
  // The picture is drawn for all the sentences, so the last of them is waited for.
  for (let n = 0; n < 100 && l.steps.some((x) => x.more && x.slide.id === id); n++) await new Promise((r) => setTimeout(r, 100));
  keepPictures(l);
  const s = diagramSlides(l).find((x) => x.id === id) ?? extras.get(`${l.id}/${id}`);
  if (!s || (s.visual.type !== 'diagram' && s.visual.type !== 'photo')) throw new Oops('That picture was not found.', 404);
  const ready = () => (s.visual.type === 'photo' ? !!s.visual.photo : s.visual.type === 'diagram' && (!!s.visual.svg || !!s.visual.failed));
  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  return stream(c, async (out) => {
    const send = (svg: string | null) => out.write(JSON.stringify({ svg }) + '\n').catch(() => {});
    if (!ready()) {
      const d = drawing(l, s);
      if (d.soFar) send(d.soFar);
      d.watchers.add(send);
      await d.done.catch(() => {});
      d.watchers.delete(send);
    }
    // The slide may have become a drawing when no photo was suitable.
    if (s.visual.type === 'photo' && s.visual.photo) await out.write(JSON.stringify({ svg: null, photo: s.visual.photo }) + '\n').catch(() => {});
    else await send(s.visual.type === 'diagram' ? s.visual.svg ?? null : null);
  });
});

const heardIn = (b: any) => { const h = String(b.heard ?? '').trim().slice(0, 1000); if (!h) throw new Oops('Nothing was heard.'); return h; };
const stepIn = (l: Lesson, b: any) => { if (l.self) return 0; const n = Number(b.step); if (!Number.isInteger(n) || n < 0 || n >= l.steps.length) throw new Oops('That part of the lesson was not found.'); return n; };

const momentIn = (b: any, step: number): Moment => ({
  step, stage: b.stage, line: String(b.line ?? '').slice(0, 500),
  history: (Array.isArray(b.history) ? b.history : []).slice(-4).map((h: any) => ({ heard: String(h.heard).slice(0, 400), said: String(h.said).slice(0, 600) })),
  ...([0, 1, 2].includes(b.picked) && b.stage !== 'quiz' ? { picked: b.picked } : {}), ...(b.doing ? { doing: text(b.doing, 600) } : {}), ...(b.paused === true ? { paused: true } : {}), ...(b.meeting ? { meeting: text(b.meeting, 300) } : {}), ...(b.redo ? { redo: text(b.redo, 300) } : {}), ...(SEEMS.some((x) => x === b.seems) ? { seems: String(b.seems) } : {}), camera: isFrame(b.frame) || b.camera === true, ...(['page', 'object'].includes(b.shows) ? { shows: String(b.shows) } : {}), ...(b.page ? { page: text(b.page, 700) } : {}),
});
/** The learner has gone quiet but may go on. An answer to what they said so far is begun, and kept only if that was all. */
const begun = new Map<string, { heard: string; where: string; at: number; made?: Ahead; thinking?: Thinking; trace: Going }>();
app.post('/api/lessons/:id/ahead', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), heard = heardIn(b), m = momentIn(b, stepIn(l, b));
  if (TWO) void alarm(heard, m.history, m.line).catch(() => {});
  if (m.stage === 'teach' && !m.paused && !m.doing) begun.set(l.id, { heard, where: JSON.stringify([m, l.lang, l.wishes, l.mode]), at: Date.now(), trace: going(), ...(TWO ? { thinking: thinkAhead(l, m, heard, session(l.id, studentOf(c))) } : { made: ahead(l, m, heard) }) });
  return c.json({});
});
app.post('/api/lessons/:id/reply', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), heard = heardIn(b), step = TWO && !l.steps.length ? 0 : stepIn(l, b);
  const m = momentIn(b, step), early = begun.get(l.id);
  begun.delete(l.id);
  const use = early && !(TWO ? m.shows : m.camera) && Date.now() - early.at < 10_000 && early.where === JSON.stringify([m, l.lang, l.wishes, l.mode]) && sameWords(early.heard, heard) && relevant(l, l.steps[step], early.heard) === relevant(l, l.steps[step], heard) ? early : undefined;
  if (use) carryOn(use.trace);
  noted({ heard, moment: m.stage, idea: step + 1 });
  if (process.env.SHOW_INTENT) console.log('ahead:', use ? 'used' : early ? 'not used' : 'none', early?.heard ?? '', '|', heard);
  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  return stream(c, async (out) => {
    let last: Promise<unknown> = Promise.resolve();
    const tell = (p: ReplyPart | { part: 'error' }) => { if (p.part === 'line') noteTold('said', p.line.caption); else noteTold('gave', p.part === 'end' ? p.reply.do : p.part); last = last.then(() => out.write(JSON.stringify(p) + '\n')).catch(() => {}); };
    try {
      // The two teachers look when they need to. Only something held up right now is read before they answer.
      const sees = isFrame(b.frame) && (!TWO || m.shows) ? describe(l, b.frame, heard) : undefined;
      sees?.catch((e) => console.error('camera:', e.message));
      // "A, and where is this used?" is an answer and a question, so it isn't taken for only one of them.
      const more = m.stage === 'quiz' && added(heard, l.steps[step].quiz.options) === 'more';
      const bad = TWO && !m.redo ? alarm(heard, m.history, m.line) : null;
      const guess = more || !l.steps.length || (m.paused && m.stage !== 'quiz') ? null : m.stage === 'quiz' ? await whichOption(l, step, heard) : (m.stage === 'guess' || m.stage === 'check') && await isGuess(m.stage === 'guess' ? guessOf(l, step)?.ask.caption : doubts.get(`${l.id}/${step}`)?.ask.caption, heard) ? { do: 'guess' as const } : null;
      const pick = (await bad) ? null : guess;
      const was = JSON.stringify([l.wishes, l.lang, l.steps.map((s) => [s.id, s.state])]);
      let told = false;
      const say = (p: ReplyPart) => {
        told = true;
        if (p.part === 'slide') { extras.set(`${l.id}/${p.slide.id}`, p.slide); if (p.slide.visual.type === 'diagram' || p.slide.visual.type === 'photo') drawing(l, p.slide); }
        tell(p);
      };
      // If the answer begun early went wrong, it is made again from the start.
      const mine = session(l.id, studentOf(c));
      mine.frame = isFrame(b.frame) ? b.frame : undefined;
      mine.sees = TWO ? await sees?.catch(() => '') : undefined;
      // Telling the idea again was already decided when the teacher looked, so nobody has to decide it once more.
      const full = () => TWO && m.redo ? reply(l, m, heard, say) : TWO ? teach(l, m, heard, say, mine) : reply(l, m, heard, say, sees, more ? { both: Promise.resolve({ want: 'ask', web: false, fresh: false, brief: false, odd: true }) } : undefined);
      tell({ part: 'end', reply: pick ?? reachable(await (use?.thinking ? teach(l, m, heard, say, session(l.id, studentOf(c)), use.thinking) : use?.made ? reply(l, m, heard, say, sees, use.made).catch((e) => { if (told || e.name === 'BudgetError') throw e; return full(); }) : full())) });
      if (was !== JSON.stringify([l.wishes, l.lang, l.steps.map((s) => [s.id, s.state])])) save(l);
    } catch (e) { console.error(e); tell({ part: 'error' }); }
    // A camera picture is used for this one answer and then let go of.
    finally { dropPicture(session(l.id, studentOf(c)), b.frame); }
    await last;
  });
});

/** Whether they want something, while the tutor waits for an answer. */
app.post('/api/lessons/:id/asks', async (c) => {
  load(c.req.param('id')); const b = await c.req.json<any>();
  // Words that need a careful answer are never marked as one.
  const [asks, bad] = await Promise.all([asksTutor(text(b.line, 400), heardIn(b)), TWO ? alarm(heardIn(b)) : null]);
  return c.json({ asks: asks || !!bad });
});
app.post('/api/lessons/:id/judge', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>();
  const step = stepIn(l, b), heard = heardIn(b);
  let alarmed = false;
  const other = Promise.all([notAnExplanation(l.steps[step].explain.ask.caption, heard), TWO ? alarm(heard) : null]).then(([x, bad]) => { if (bad) alarmed = true; return x || !!bad; }), r = await judge(l, step, heard, isFrame(b.frame) ? await describe(l, b.frame, heard).catch(() => '') : '');
  await other;
  if (alarmed) return c.json({ ...r, verdict: 'no', other: true });
  return c.json(r.verdict !== 'yes' && r.verdict !== 'aside' && (await other) ? { ...r, other: true } : r);
});

/** Compares the learner's guess with what really happened. Their drawing is used once and never saved. */
app.post('/api/lessons/:id/guess', bodyLimit({ maxSize: 700_000 }), async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), step = stepIn(l, b), heard = text(b.heard, 400).trim(), pictures = (Array.isArray(b.pictures) ? b.pictures : []).filter(isFrame).slice(0, 2);
  if (!heard && !pictures.length) throw new Oops('There was no guess.');
  return c.json({ line: await compare(l, step, heard, pictures) });
});

const doubts = new Map<string, Doubt>();
/** After two misses: what the tutor thinks is missing, and one question to check it. */
app.post('/api/lessons/:id/stuck', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), step = stepIn(l, b), d = await diagnose(l, step, learnerIn(b));
  if (d) doubts.set(`${l.id}/${step}`, d);
  return c.json(d && { think: d.think, ask: d.ask });
});
/** Their answer to that question, and what is taught because of it. */
app.post('/api/lessons/:id/check', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), step = stepIn(l, b), heard = heardIn(b), d = doubts.get(`${l.id}/${step}`);
  if (!d) throw new Oops('That question was not found.');
  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  return stream(c, async (out) => {
    let last: Promise<unknown> = Promise.resolve();
    const tell = (p: CheckPart | { part: 'error' }) => { last = last.then(() => out.write(JSON.stringify(p) + '\n')).catch(() => {}); };
    try {
      await mend(l, step, d, heard, (p) => {
        if (p.part === 'steps') save(l);
        if (p.part === 'slide') { extras.set(`${l.id}/${p.slide.id}`, p.slide); if (!p.more && (p.slide.visual.type === 'diagram' || p.slide.visual.type === 'photo')) drawing(l, p.slide); }
        tell(p);
      });
    } catch (e) { console.error(e); tell({ part: 'error' }); }
    await last;
  });
});

const text = (x: unknown, n: number) => String(x ?? '').slice(0, n);
const learnerIn = (b: any): Learner => ({
    answers: (Array.isArray(b.learner?.answers) ? b.learner.answers : []).slice(-6).map((a: any) => ({ idea: text(a.idea, 100), skipped: !!a.skipped, ...(a.quiz === 'right' || a.quiz === 'wrong' ? { quiz: a.quiz } : {}), ...(a.picked ? { picked: text(a.picked, 120) } : {}), ...(a.explained ? { explained: text(a.explained, 400), verdict: a.verdict } : {}), ...(a.missing ? { missing: text(a.missing, 100) } : {}) })),
    seemed: (Array.isArray(b.learner?.seemed) ? b.learner.seemed : []).slice(-4).map((x: any) => ({ idea: text(x.idea, 100), how: ['puzzled', 'bored', 'tired', 'drifting'].find((w) => w === x.how) ?? 'fine', times: Math.min(20, Number(x.times) || 1) })),
    said: (Array.isArray(b.learner?.said) ? b.learner.said : []).slice(-6).map((x: unknown) => text(x, 300)),
});
const writing = new Map<string, Promise<void>>();
/** Writes the next idea, now that the learner has shown something about how they are doing. */
app.post('/api/lessons/:id/next', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), after = Number(b.after);
  if (!Number.isInteger(after) || after < -1 || after >= l.steps.length) throw new Oops('That part of the lesson was not found.');
  const w = learnerIn(b), s = session(l.id, studentOf(c));
  if (!known.has(l.id)) knowing(l, s.student);
  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  return stream(c, async (out) => {
    let last: Promise<unknown> = Promise.resolve();
    const tell = (p: Progress) => {
      last = last.then(() => out.write(JSON.stringify(p) + '\n')).catch(() => {});
      if (p.type === 'step' && !p.step.more && p.step.state === 'slide' && p.step.slide.kind === 'made') drawing(l, p.step.slide);
    };
    try {
      await writing.get(l.id);
      const mine = advance(l, after, w, tell, b.chosen === true, TWO ? (x, a, y) => decide(x, a, y, s) : undefined).finally(() => writing.delete(l.id));
      writing.set(l.id, mine.catch(() => {}));
      const was = l.pitch?.level;
      await mine;
      // What they said or asked in the lesson showed it.
      if (l.pitch && was && l.pitch.level !== was && !s.student.startsWith('nobody-')) memory().learn(s.student, l.pitch.subject, { level: l.pitch.level });
      save(l);
    } catch (e) { console.error(e); tell({ type: 'error', message: (e as Error).name === 'BudgetError' ? (e as Error).message : 'The next part could not be written.' }); }
    await last;
  });
});

// ---------- The learner ----------

/** What the teacher knows about whoever is asking. */
app.get('/api/student', (c) => { const id = studentOf(c); return c.json({ facts: memory().facts(id).map(({ id, type, fact, quote, at, about, source }) => ({ id, type, fact, at, about, edited: quote === fact, ...(source ? { noticed: true } : {}) })), notes: memory().notes(id).map(({ used, ...n }) => n), skills: memory().skills(id), ideas: memory().record(id).length }); });
/** Something the learner writes about themselves. */
function factIn(b: any): string {
  const fact = String(b?.fact ?? '').replace(/\s+/g, ' ').trim();
  if (!/[\p{L}\p{N}]/u.test(fact)) throw new Oops('Write something first.');
  if (fact.length > MOST_WORDS) throw new Oops(`Keep it under ${MOST_WORDS} letters.`);
  if (NEVER.test(fact)) throw new Oops('That looks private, such as health, money, religion or a phone number, so it isn’t kept here.');
  return fact;
}
app.post('/api/student/facts', async (c) => {
  const b = await c.req.json<any>(), fact = factIn(b), type = FACT_TYPES.find((t) => t === b?.type), days = Number(b?.days), id = userOf(c)?.student ?? guestOf(c);
  if (!type) throw new Oops('Choose what it is about.');
  if (type === 'plan' && !(b.days !== null && Number.isInteger(days) && days >= 0 && days <= 400)) throw new Oops('Choose a day from today up to a year from now.');
  if (!id) throw new Oops('This browser could not be recognised, so nothing was kept.');
  // Written on purpose, so it is its own quote, like something put right.
  memory().save(id, { type, fact, quote: fact, ...(type === 'plan' ? { days } : {}) });
  return c.json({ ok: true });
});
app.patch('/api/student/facts/:fact', async (c) => {
  const fact = factIn(await c.req.json<any>());
  if (!memory().edit(studentOf(c), Number(c.req.param('fact')), fact)) throw new Oops('That was not found.', 404);
  return c.json({ fact });
});
app.delete('/api/student/facts/:fact', (c) => { if (!memory().forget(studentOf(c), [Number(c.req.param('fact'))])) throw new Oops('That was not found.', 404); return c.json({ ok: true }); });
app.delete('/api/student/notes/:lesson', (c) => { if (!memory().unnote(studentOf(c), c.req.param('lesson'))) throw new Oops('That was not found.', 404); return c.json({ ok: true }); });
app.patch('/api/student/skills/:skill', async (c) => { const b = await c.req.json<any>(), level = LEVELS.find((x) => x === b?.level); if (!level || !memory().setLevel(studentOf(c), Number(c.req.param('skill')), level)) throw new Oops('That was not found.', 404); return c.json({ ok: true }); });
app.delete('/api/student/skills/:skill', (c) => { if (!memory().unlearn(studentOf(c), Number(c.req.param('skill')))) throw new Oops('That was not found.', 404); return c.json({ ok: true }); });
app.delete('/api/student', (c) => { memory().forgetAll(studentOf(c)); forgetSessions(studentOf(c)); return c.json({ ok: true }); });
/** Questions for the start page that fit this learner. Empty when nothing is known about them. */
app.get('/api/asks/:lang', async (c) => c.json({ asks: TWO ? await offer(studentOf(c), language(c.req.param('lang')).id) : [] }));
/** One question about the learner, when this is a good moment for it. Mostly null. */
app.post('/api/lessons/:id/wonder', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), at = ASK_AT.find((x) => x === b.at);
  if (!TWO || !at) return c.json({ line: null });
  return c.json({ line: await question(l, session(l.id, studentOf(c)), at, { step: Number.isInteger(b.step) ? b.step : -1, line: text(b.line, 400), recent: (Array.isArray(b.recent) ? b.recent : []).slice(-6).map((x: unknown) => text(x, 160)), ...(b.heard ? { heard: text(b.heard, 500) } : {}) }) });
});
/** What they said about themselves before the lesson. When it calls for another lesson, that one is sent, piece by piece like the first. */
/** Another way of learning in the middle: what is still to come is planned anew for it. */
app.post('/api/lessons/:id/mode', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), step = stepIn(l, b), mode = modeOf(b.mode);
  if (mode !== modeOf(l.mode)) {
    l.mode = mode;
    const anew = await replan(l, step, MODE[mode] || 'They want the usual lesson again: the rest of the topic, step by step.');
    trace({ turn: newTurn(), lesson: l.id, who: 'tool', what: `mode ${mode}`, ok: anew, ms: 0 });
    save(l);
  }
  return c.json({ mode: modeOf(l.mode), wishes: l.wishes ?? [], lang: l.lang, steps: l.steps });
});

app.post('/api/lessons/:id/fit', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), student = studentOf(c), said = (Array.isArray(b.said) ? b.said : []).slice(0, 2).map((x: any) => ({ asked: text(x?.asked, 300), heard: text(x?.heard, 500) })).filter((x: Asked) => x.heard);
  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  return stream(c, async (out) => {
    let last: Promise<unknown> = Promise.resolve();
    const tell = (p: Progress) => {
      last = last.then(() => out.write(JSON.stringify('lesson' in p ? { ...p, lesson: shown(p.lesson) } : p) + '\n')).catch(() => {});
      if (p.type === 'step' && p.index === 0 && !p.step.more && p.step.slide.kind === 'made') drawing(l, p.step.slide);
    };
    try {
      if (!TWO || !l.pitch || !said.length || (await Promise.all(said.map((x: Asked) => alarm(x.heard)))).some(Boolean)) return;
      if (l.from !== undefined) {
        const choice = await Promise.race([chose(said[0].asked, said[0].heard), new Promise<'on'>((ok) => setTimeout(() => ok('on'), 6000))]);
        if (choice === 'on' || c.req.raw.signal.aborted) return;
        if (choice !== 'other') {
          if (choice === 'recap') l.recap = true; else delete l.from;
          await rebuild(l, l.pitch, tell); save(l); tell({ type: 'ready', lesson: l });
          return;
        }
      }
      const r = await Promise.race([refit(l.topic || l.title || l.sources[0]?.name || '', l.steps.map((s) => s.idea), l.pitch, said), new Promise<null>((ok) => setTimeout(() => ok(null), 6000))]);
      if (!r) return;
      const keep = (x: string[]) => x.filter((t) => !NEVER.test(t));
      if (!student.startsWith('nobody-') && (r.said || r.knows.length || r.gaps.length)) memory().learn(student, r.pitch.subject, { ...(r.said ? { level: r.pitch.level, said: true } : {}), knows: keep(r.knows), gaps: keep(r.gaps) });
      trace({ turn: newTurn(), lesson: l.id, who: 'fast', what: 'refit', ok: true, ms: 0, more: `${l.pitch.level} ${l.pitch.age} to ${r.pitch.level} ${r.pitch.age}, ${r.changed ? 'made anew' : 'kept'}` });
      // The lesson begins meanwhile, and its second idea waits for the new plan.
      const wish = () => { if (r.rest) replan(l, 0, `The learner asked for it before the lesson began: ${r.rest}`).then((anew) => { if (anew) save(l); }).catch((e) => console.error('replan:', e.message)); };
      // They have left, or the first idea is already being taught.
      if (c.req.raw.signal.aborted) return wish();
      if (!r.changed) { l.pitch = r.pitch; return wish(); }
      await rebuild(l, r.pitch, tell); wish();
      save(l);
      tell({ type: 'ready', lesson: l });
    } catch (e) { console.error('refit:', e); tell({ type: 'error', message: (e as Error).name === 'BudgetError' ? (e as Error).message : 'The lesson could not be made. Please try again.' }); }
    finally { await last; }
  });
});
const triedIn = (x: unknown): Tried[] => (Array.isArray(x) ? x : []).slice(0, 12).flatMap((t: any) => { const way = WAYS.find((w) => w === t?.way); return way ? [{ way, ...(typeof t.ok === 'boolean' ? { ok: t.ok } : {}), ...(Number.isFinite(t.n) ? { n: Math.min(600, Math.max(0, Math.round(t.n))) } : {}), ...(typeof t.detail === 'string' ? { detail: text(t.detail, 90) } : {}) }] : []; });
/** How an idea went, for the lessons that come after this one. */
app.post('/api/lessons/:id/went', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), st = l.steps.find((x) => x.id === b.step), tried = triedIn(b.tried), how = OUTCOMES.find((x) => x === b.outcome), who = studentOf(c);
  if (st && how) { const s = session(l.id, who), a = b.answer ? learnerIn({ learner: { answers: [b.answer] } }).answers[0] : null; s.went.set(st.id, how); if (a) s.answers.set(st.id, a); s.news = true; if (!who.startsWith('nobody-')) memory().went(who, { lesson: l.id, step: st.id, title: l.title, idea: st.idea, outcome: how }); if (!who.startsWith('nobody-') && l.pitch) memory().practised(who, l.pitch.subject, st.idea, how, l.pitch.level); if (!who.startsWith('nobody-')) learnWays(who, l.id, st.id, how, tried); }
  return c.json({ ok: true });
});
/** The lesson is over or was left: the deep teacher looks back at it, with nobody waiting. */
app.post('/api/lessons/:id/over', async (c) => { const l = load(c.req.param('id')), who = studentOf(c); if ((await c.req.json<any>().catch(() => null))?.done === true && !who.startsWith('nobody-')) accounts().here(l.id, who, { done: true }); if (TWO) { const s = session(l.id, studentOf(c)); void noteLesson(l, s); void lookBack(l, s); } return c.json({ ok: true }); });
/** They are still in the lesson, and how far they are. */
app.post('/api/lessons/:id/here', async (c) => {
  const id = load(c.req.param('id')).id, who = studentOf(c), b = await c.req.json<any>().catch(() => null), n = (x: unknown) => (Number.isInteger(x) && Number(x) > 0 && Number(x) < 100_000 ? Number(x) : undefined);
  if (!who.startsWith('nobody-')) accounts().here(id, who, { n: n(b?.n), of: n(b?.of), done: b?.done === true });
  return c.json({ ok: true });
});
/** Nobody has answered for a while. */
app.post('/api/lessons/:id/quiet', async (c) => { const l = load(c.req.param('id')), b = await c.req.json<any>(); if (TWO && l.steps.length) void quiet(l, momentIn(b, stepIn(l, b)), session(l.id, studentOf(c))); return c.json({ ok: true }); });

/** What was heard and what the tutor did about it. It stays on this computer, to find out why a reply went wrong. */
app.post('/api/lessons/:id/log', async (c) => {
  const id = load(c.req.param('id')).id, b = await c.req.json<any>();
  jot(id, text(b.heard, 500), text(b.did, 700));
  return c.json({ ok: true });
});

const WHYS: Why[] = ['back', 'gone', 'phone', 'elsewhere', 'hand', 'work', 'object', 'blur', 'stuck', 'puzzled', 'bored', 'tired', 'clicked', 'thumb', 'dark'];
const WITH = ['yes', 'drifting', 'no', 'unsure'] as const, SEEMS = ['fine', 'puzzled', 'bored', 'tired', 'pleased'] as const;
/** One glance: what kind of moment is this? It costs next to nothing, and its picture is used once and never saved. */
app.post('/api/lessons/:id/glance', bodyLimit({ maxSize: 500_000 }), async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>();
  if (!isFrame(b.frame)) throw new Oops('There was no picture.');
  return c.json(await watch(l, { frame: b.frame, step: stepIn(l, b), stage: text(b.stage, 12) }));
});
/** One look through the learner's camera. The pictures are used once and never saved. */
app.post('/api/lessons/:id/look', bodyLimit({ maxSize: 1_000_000 }), async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), n = (x: unknown) => Math.min(9999, Math.max(0, Math.round(Number(x) || 0)));
  const frames = (Array.isArray(b.frames) ? b.frames : []).filter(isFrame).slice(-2);
  if (!frames.length) throw new Oops('There was no picture.');
  const a: LookAsk = { frames, step: stepIn(l, b), stage: text(b.stage, 12), line: text(b.line, 400), quietFor: n(b.quietFor), sinceSpoke: n(b.sinceSpoke), sinceAsked: n(b.sinceAsked), holding: !!b.holding, recent: (Array.isArray(b.recent) ? b.recent : []).slice(-6).map((x: unknown) => text(x, 200)), ...(b.doing ? { doing: text(b.doing, 600) } : {}), ...(b.before ? { before: text(b.before, 700) } : {}), ...(WHYS.some((w) => w === b.why) ? { why: b.why as Why } : {}) };
  const p = b.past, words = (x: unknown) => text(x, 200);
  if (p) a.past = { seen: (Array.isArray(p.seen) ? p.seen : []).slice(-8).map((x: any) => ({ ago: n(x.ago), with: WITH.find((w) => w === x.with) ?? 'unsure', seems: SEEMS.find((w) => w === x.seems) ?? 'fine', here: !!x.here })), tries: n(p.tries), sinceTry: n(p.sinceTry), followed: words(p.followed), missed: (Array.isArray(p.missed) ? p.missed : []).slice(-4).map(words), mayChange: !!p.mayChange && a.stage === 'teach' };
  const seen = ['work', 'object', 'blur', 'stuck'].includes(a.why ?? '') ? await readWork(l.self ? { ...l, steps: [{ idea: l.title, about: 'They read or watch it by themselves, and this is what they show you.' }] as Lesson['steps'] } : l, a, memory().slips(studentOf(c))) : await look(l, a);
  // What was decided, never what was seen, so it can be found out why the teacher spoke or stayed quiet.
  jot(l.id, '(look)', `${a.stage}, ${a.why ?? ''}: ${seen.with} ${seen.seems}, ${seen.do}${seen.line ? `: ${seen.line.caption}` : ''}`);
  return c.json(seen);
});

/** Something to try at home, looked for once in each lesson. */
app.post('/api/lessons/:id/home', async (c) => {
  const l = load(c.req.param('id'));
  if (l.home === undefined) { l.home = null; try { l.home = await activity(l, 0); } catch (e) { l.home = undefined; throw e; } save(l); }
  return c.json(l.home ?? null);
});

/** Something said to the chat box comes back as text. The sound is not kept. */
app.post('/api/dictate', bodyLimit({ maxSize: 3_000_000 }), async (c) => {
  const form = await c.req.formData(), clip = form.get('clip');
  if (!(clip instanceof File) || !clip.size) throw new Oops('That recording could not be read.');
  return c.json({ text: await dictate(clip, language(String(form.get('lang') ?? '')).id) });
});

app.post('/api/speech', async (c) => {
  const b = await c.req.json<any>(), text = String(b.text ?? '').trim();
  if (!text || text.length > 800) throw new Oops('That line can’t be spoken.');
  return spoken(c, startSpeech(text, language(b.lang).id, String(b.teacher ?? '')));
});
/** The same clip by its key, for an audio player that starts before the whole line has been made. */
app.get('/api/speech/:key', (c) => { const key = c.req.param('key'); if (!/^[0-9a-f]{32}$/.test(key)) throw new Oops('That line was not found.', 404); return spoken(c, key); });
function spoken(c: Context, key: string) {
  const bits = readSpeech(key);
  if (!bits) throw new Oops('That line was not found.', 404);
  c.header('content-type', 'audio/mpeg'); c.header('cache-control', 'no-store'); c.header('x-clip', key);
  return stream(c, async (out) => { try { for await (const b of bits) await out.write(new Uint8Array(b)); } catch { c.env?.outgoing?.destroy?.(); } });
}

playRoutes(app);
studyRoutes(app, { load, save, studentOf, oops: (m) => new Oops(m), show: (l, s) => { extras.set(`${l.id}/${s.id}`, s); drawing(l, s); } });
owner(app);
app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404));

const server = createServer();
if (process.env.NODE_ENV === 'production') {
  app.use('*', serveStatic({ root: path.relative(process.cwd(), path.join(ROOT, 'dist')) || 'dist' }));
  // A file that is gone is not the start page: a browser would take that for the file itself.
  app.get('*', (c, next) => (/\.[a-z0-9]{2,5}$/i.test(c.req.path) ? c.text('Not found.', 404) : next()));
  app.get('*', (c) => c.html(fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8')));
  server.on('request', getRequestListener(app.fetch));
} else {
  const { createServer: createVite } = await import('vite');
  const vite = await createVite({ root: ROOT, appType: 'spa', server: { middlewareMode: true, hmr: { server } } });
  const api = getRequestListener(app.fetch);
  server.on('request', (req, res) => (req.url?.startsWith('/api/') ? api(req, res) : vite.middlewares(req, res)));
}
listen(server);
server.listen(PORT, () => console.log(`Samjhao is running at http://localhost:${PORT}  ($${spent().toFixed(2)} of $${LIMIT} used)`));
