import fs from 'node:fs';
import path from 'node:path';
import { getRequestListener } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createServer } from 'node:http';
import { Hono } from 'hono';
import { stream } from 'hono/streaming';
import { bodyLimit } from 'hono/body-limit';
import { DATA, ROOT, env } from './env.ts';
import { LIMIT, spent } from './budget.ts';
import { readPdf, speech, sarvamKey } from './sarvam.ts';
import { readVideo, videoId } from './youtube.ts';
import { buildLesson, diagramSlides, draw, newLesson } from './lesson.ts';
import { judge, reply, whichOption, type Moment } from './tutor.ts';
import { phrases } from './phrases.ts';
import { listen } from './listen.ts';
import { language, type Lang } from '../shared/languages.ts';
import type { Lesson, MadeSlide, Progress, ReplyPart, Source } from '../shared/types.ts';

const PORT = Number(process.env.PORT || 3210);
const LESSONS = path.join(DATA, 'lessons'), FILES = path.join(DATA, 'files');
fs.mkdirSync(LESSONS, { recursive: true });
fs.mkdirSync(FILES, { recursive: true });
const MAX_FILES = 5, MAX_BYTES = 25 * 1024 * 1024, MAX_PAGES = 40;

const ID = /^[\w-]{6,40}$/;
const open = new Map<string, Lesson>();
const file = (id: string) => path.join(LESSONS, id + '.json');
const save = (l: Lesson) => { open.set(l.id, l); fs.writeFileSync(file(l.id), JSON.stringify(l)); };
function load(id: string): Lesson {
  const l = ID.test(id) ? open.get(id) ?? (fs.existsSync(file(id)) ? JSON.parse(fs.readFileSync(file(id), 'utf8')) as Lesson : null) : null;
  if (!l) throw new Oops('That lesson was not found.', 404);
  open.set(id, l);
  return l;
}
/** An error whose message is safe and useful to show to the learner. */
class Oops extends Error { constructor(message: string, readonly status: 400 | 404 = 400) { super(message); } }

const app = new Hono();
app.onError((e, c) => {
  if (e instanceof Oops) return c.json({ error: e.message }, e.status);
  console.error(e);
  return c.json({ error: e.name === 'BudgetError' ? e.message : 'Something went wrong. Please try again.' }, 500);
});

app.get('/api/health', (c) => c.json({ ok: true, sarvam: !!sarvamKey(), claude: !!env('ANTHROPIC_API_KEY'), spent: +spent().toFixed(3), limit: LIMIT }));
app.get('/api/phrases/:lang', async (c) => c.json(await phrases(language(c.req.param('lang')).id)));
app.get('/api/lessons/:id', (c) => c.json(load(c.req.param('id'))));

app.get('/api/lessons/:id/files/:source', (c) => {
  const l = load(c.req.param('id')), s = l.sources.find((x) => x.id === c.req.param('source') && x.kind === 'pdf');
  const at = s && path.join(FILES, `${l.id}-${s.id}.pdf`);
  if (!at || !fs.existsSync(at)) throw new Oops('That file was not found.', 404);
  return c.body(fs.readFileSync(at), 200, { 'content-type': 'application/pdf', 'cache-control': 'private, max-age=86400' });
});

app.post('/api/lessons', bodyLimit({ maxSize: MAX_FILES * MAX_BYTES }), async (c) => {
  const form = await c.req.formData();
  const text = String(form.get('text') ?? '').trim().slice(0, 500);
  const lang = language(String(form.get('lang') ?? '')).id as Lang;
  const files = form.getAll('files').filter((f): f is File => f instanceof File);
  if (!text && !files.length) throw new Oops('Add a PDF, or type what you want to learn.');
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
  if (video && pdfs.length) throw new Oops('Use a video or PDFs, one kind at a time.');

  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  c.header('cache-control', 'no-store');
  return stream(c, async (out) => {
    // Writes are queued so that two steps finishing together can't mix their lines.
    let last: Promise<unknown> = Promise.resolve();
    const tell = (p: Progress) => { last = last.then(() => out.write(JSON.stringify(p) + '\n')).catch(() => {}); };
    try {
      let sources: Source[] = [];
      if (video) sources = [await readVideo(video, 's1')];
      else if (pdfs.length) {
        // The page limit is shared, so many files don't make one endless lesson.
        const each = Math.floor(MAX_PAGES / pdfs.length);
        sources = await Promise.all(pdfs.map(async (f, i): Promise<Source> => {
          const { pages, total } = await readPdf(f.bytes, `s${i + 1}`, each).catch((e) => { if (e.name === 'BudgetError') throw e; console.error(e); throw new Oops(`${f.name} could not be read. It may be damaged or locked.`); });
          if (!pages.some((p) => p.blocks.length)) throw new Oops(`${f.name} has no readable text.`);
          return { id: `s${i + 1}`, kind: 'pdf', name: f.name, pages, moments: [], ...(total > pages.length ? { totalPages: total } : {}) };
        }));
      }
      const focus = link ? text.replace(link, '').trim() : text;
      const lesson = newLesson(sources, lang);
      const cut = sources.filter((s) => s.totalPages);
      if (cut.length) lesson.note = cut.map((s) => `${s.name}: this lesson covers the first ${s.pages.length} of ${s.totalPages} pages.`).join(' ');
      pdfs.forEach((f, i) => fs.writeFileSync(path.join(FILES, `${lesson.id}-s${i + 1}.pdf`), f.bytes));
      // The lesson is open from here on: questions work while later slides are still being written.
      open.set(lesson.id, lesson);
      await buildLesson(lesson, focus, (p) => {
        tell(p);
        // The first picture is started at once, because it is the only one the learner could be left waiting for.
        if (p.type === 'step' && p.index === 0 && !p.step.more && p.step.slide.kind === 'made') drawing(lesson, p.step.slide);
      });
      save(lesson);
      tell({ type: 'ready', lesson });
    } catch (e) {
      const err = e as Error;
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
    mine.done = draw(s, (svg) => { mine.soFar = svg; mine.watchers.forEach((w) => w(svg)); })
      .then(() => { if (l.steps.every((x) => x.state === 'full' || x.state === 'dropped')) save(l); })
      .finally(() => busy.delete(key));
    mine.done.catch(() => {});
  }
  return d;
}
const extras = new Map<string, MadeSlide>();

app.post('/api/lessons/:id/draw/:slide', async (c) => {
  const l = load(c.req.param('id')), id = c.req.param('slide');
  const s = diagramSlides(l).find((x) => x.id === id) ?? extras.get(`${l.id}/${id}`);
  if (!s || s.visual.type !== 'diagram') throw new Oops('That picture was not found.', 404);
  const v = s.visual;
  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  return stream(c, async (out) => {
    const send = (svg: string | null) => out.write(JSON.stringify({ svg }) + '\n').catch(() => {});
    if (!v.svg && !v.failed) {
      const d = drawing(l, s);
      if (d.soFar) send(d.soFar);
      d.watchers.add(send);
      await d.done.catch(() => {});
      d.watchers.delete(send);
    }
    await send(v.svg ?? null);
  });
});

const heardIn = (b: any) => { const h = String(b.heard ?? '').trim().slice(0, 1000); if (!h) throw new Oops('Nothing was heard.'); return h; };
const stepIn = (l: Lesson, b: any) => { const n = Number(b.step); if (!Number.isInteger(n) || n < 0 || n >= l.steps.length) throw new Oops('That part of the lesson was not found.'); return n; };

app.post('/api/lessons/:id/reply', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>(), heard = heardIn(b), step = stepIn(l, b);
  const m: Moment = {
    step, stage: b.stage, line: String(b.line ?? '').slice(0, 500),
    history: (Array.isArray(b.history) ? b.history : []).slice(-4).map((h: any) => ({ heard: String(h.heard).slice(0, 400), said: String(h.said).slice(0, 600) })),
  };
  c.header('content-type', 'application/x-ndjson; charset=utf-8');
  return stream(c, async (out) => {
    let last: Promise<unknown> = Promise.resolve();
    const tell = (p: ReplyPart | { part: 'error' }) => { last = last.then(() => out.write(JSON.stringify(p) + '\n')).catch(() => {}); };
    try {
      const pick = m.stage === 'quiz' ? await whichOption(l, step, heard) : null;
      tell({ part: 'end', reply: pick ?? await reply(l, m, heard, (p) => {
        if (p.part === 'slide') { extras.set(`${l.id}/${p.slide.id}`, p.slide); if (p.slide.visual.type === 'diagram') drawing(l, p.slide); }
        tell(p);
      }) });
    } catch (e) { console.error(e); tell({ part: 'error' }); }
    await last;
  });
});

app.post('/api/lessons/:id/judge', async (c) => {
  const l = load(c.req.param('id')), b = await c.req.json<any>();
  return c.json(await judge(l, stepIn(l, b), heardIn(b)));
});

app.post('/api/speech', async (c) => {
  const b = await c.req.json<any>(), text = String(b.text ?? '').trim();
  if (!text || text.length > 800) throw new Oops('That line can’t be spoken.');
  return c.body(new Uint8Array(await speech(text, language(b.lang).id)), 200, { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' });
});

app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404));

const server = createServer();
if (process.env.NODE_ENV === 'production') {
  app.use('*', serveStatic({ root: path.relative(process.cwd(), path.join(ROOT, 'dist')) || 'dist' }));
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
