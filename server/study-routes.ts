import type { Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { stream } from 'hono/streaming';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { alarm } from './guard.ts';
import { memory } from './memory.ts';
import { answered, forQuestions, heardLevel, reader, setLevel, upToDate } from './learner.ts';
import { session } from './session.ts';
import { ask, inTheirs, mark, practice, sayings, readFrame } from './study.ts';
import { isFrame } from './look.ts';
import { heard as noted, told } from './smith.ts';
import { jot } from './jot.ts';
import { DID, LONGEST, SCOPES, type AskPart, type Spot } from '../shared/study.ts';
import { LEVELS } from '../shared/level.ts';
import type { Lesson, MadeSlide } from '../shared/types.ts';

interface Server { load(id: string): Lesson; save(l: Lesson): void; studentOf(c: Context): string; /** Keeps a slide where its picture can be asked for, and starts drawing it. */ show(l: Lesson, s: MadeSlide): void; oops(message: string): Error }
const text = (x: unknown, n: number) => String(x ?? '').slice(0, n).trim();
/** What the browser says about where they are, made safe. */
export function spotIn(b: any, l: Lesson): Spot {
  const s = l.sources.find((x) => x.id === b?.source) ?? l.sources[0], page = Number(b?.page), time = Number(b?.time), until = Number(b?.until);
  return {
    source: s?.id ?? 's1', ...(s?.kind === 'pdf' && Number.isInteger(page) && page > 0 && page < 5000 ? { page } : {}), ...(s?.kind !== 'pdf' && Number.isFinite(time) ? { time: Math.max(0, time), ...(until > time && Number.isFinite(until) ? { until } : {}) } : {}),
    ...(text(b?.line, 1) ? { line: text(b.line, LONGEST), ...(b.seen === true ? { seen: true } : {}) } : {}), ...(b?.sees === true ? { sees: true } : {}), ...(text(b?.text, 1) ? { text: text(b.text, 5000) } : {}), read: (Array.isArray(b?.read) ? b.read : []).slice(0, 500).map(Number).filter(Number.isFinite),
  };
}

const KIT = path.join(path.dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json')));
export function studyRoutes(app: Hono, { load, save, studentOf, show, oops }: Server) {
  /** Decoders and fonts that some PDFs need. They come with pdf.js. */
  app.get('/api/pdfjs/:kind{wasm|cmaps|standard_fonts|iccs}/:file{[\\w.-]+}', async (c) => {
    const name = c.req.param('file'), data = await fs.promises.readFile(path.join(KIT, c.req.param('kind'), path.basename(name))).catch(() => null);
    return data ? c.body(data, 200, { 'content-type': name.endsWith('.wasm') ? 'application/wasm' : name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', 'cache-control': 'public, max-age=604800' }) : c.notFound();
  });

  const lesson = (c: Context) => { const l = load(c.req.param('id')!); if (!l.self) throw oops('That is not something to read by yourself.'); return l; };
  app.get('/api/lessons/:id/sayings', async (c) => { const l = lesson(c); return c.json(await sayings(l.lang, l.teacher)); });

  /** Whether to ask them how much they know: only when neither the material nor their earlier lessons tell. */
  app.get('/api/lessons/:id/level', async (c) => { const p = await reader(lesson(c), studentOf(c), save); return c.json({ ask: !!p && !p.sure }); });
  app.post('/api/lessons/:id/level', async (c) => {
    const l = lesson(c), b = await c.req.json<any>(), who = studentOf(c), level = LEVELS.find((x) => x === b.level), heard = text(b.heard, 500);
    // Then it is no answer to that, and it is asked again like any other question, where it is answered with care.
    if (heard && await alarm(heard)) return c.json({ told: false });
    await reader(l, who, save);
    const told = level ? !!l.pitch : !!heard && await heardLevel(l, who, text(b.asked, 300), heard).catch((e) => { if (e.name === 'BudgetError') throw e; console.error('level:', e.message); return false; });
    if (level) setLevel(l, who, level, true);
    if (told) save(l);
    return c.json({ told });
  });

  app.post('/api/lessons/:id/ask', bodyLimit({ maxSize: 60_000 }), async (c) => {
    const l = lesson(c), b = await c.req.json<any>(), heard = text(b.heard, 1000), at = spotIn(b.spot, l);
    if (!heard) throw oops('Nothing was heard.');
    const history = (Array.isArray(b.history) ? b.history : []).slice(-4).map((h: any) => ({ heard: text(h?.heard, 400), said: text(h?.said, 600) }));
    noted({ heard, moment: 'study' });
    const who = studentOf(c), was = upToDate(l, who)?.level, spoke = l.lang;
    c.header('content-type', 'application/x-ndjson; charset=utf-8'); c.header('cache-control', 'no-store');
    return stream(c, async (out) => {
      let last: Promise<unknown> = Promise.resolve(); const said: string[] = [];
      const tell = (p: AskPart) => { if (p.part === 'slide') show(l, p.slide); if (p.part === 'line') { told('said', p.line.caption); said.push(p.line.caption); } last = last.then(() => out.write(JSON.stringify(p) + '\n')).catch(() => {}); };
      try { await ask(l, heard, at, history, b.typed === true, tell, session(l.id, who)); if (l.pitch?.level !== was || l.lang !== spoke) save(l); }
      catch (e) { console.error(e); tell({ part: 'error', ...((e as Error).name === 'BudgetError' ? { message: (e as Error).message } : {}) }); }
      jot(l.id, text(heard, 500), said.length ? text(`answered: ${said.join(' ')}`, 700) : 'failed');
      await last;
    });
  });

  app.post('/api/lessons/:id/practice', bodyLimit({ maxSize: 60_000 }), async (c) => {
    const l = lesson(c), b = await c.req.json<any>(), kind = b.kind === 'cards' ? 'cards' as const : 'quiz' as const, scope = SCOPES.find((x) => x === b.scope) ?? 'read';
    await reader(l, studentOf(c), save, 3000);
    return c.json({ items: await practice(l, { kind, scope, spot: spotIn(b.spot, l), n: Math.min(8, Math.max(1, Math.round(Number(b.n)) || 5)), had: (Array.isArray(b.had) ? b.had : []).slice(-30).map((x: unknown) => text(x, 200)) }, forQuestions(l, studentOf(c))) });
  });
  app.post('/api/lessons/:id/frame', bodyLimit({ maxSize: 500_000 }), async (c) => {
    const l = lesson(c), b = await c.req.json<any>();
    if (l.kind !== 'video' || !isFrame(b.frame)) throw oops('That is not a picture of the video.');
    return c.json({ text: (await readFrame(l, b.frame)).slice(0, LONGEST) });
  });
  app.post('/api/lessons/:id/mark', async (c) => {
    const l = lesson(c), b = await c.req.json<any>(), heard = text(b.heard, 500);
    if (!heard) throw oops('Nothing was heard.');
    const [r, bad] = await Promise.all([mark(l, { ask: text(b.ask, 300), back: text(b.back, 300), quote: text(b.quote, 400) }, heard), alarm(heard)]);
    return c.json(bad ? { ...r, right: false, other: true } : r);
  });
  /** How a question went, for the lessons that come later. */
  app.post('/api/lessons/:id/practised', async (c) => {
    const l = lesson(c), b = await c.req.json<any>(), who = studentOf(c), idea = text(b.ask, 200);
    if (idea && !who.startsWith('nobody-')) memory().went(who, { lesson: l.id, step: createHash('sha256').update(idea).digest('hex').slice(0, 10), title: l.title, idea, outcome: b.right === true ? 'first' : 'missed' });
    if (idea) answered(l, who, text(b.idea, 80), b.right === true);
    return c.json({ ok: true });
  });
  /** A quiz, an offer and the like, for the owner's page. The teacher taking over is noted where that lesson is made. */
  app.post('/api/lessons/:id/did', async (c) => {
    const l = lesson(c), b = await c.req.json<any>().catch(() => null), what = DID.find((x) => x === b?.what && x !== 'teach');
    if (what) jot(l.id, '(study)', what);
    return c.json({ ok: true });
  });
  app.post('/api/lessons/:id/translate', async (c) => {
    const l = lesson(c), line = text((await c.req.json<any>()).line, LONGEST);
    if (!line) throw oops('Choose a line first.');
    return c.json({ line: await inTheirs(l, line) });
  });
}
