/** The owner's page: who used Samjhao, for what, and how it went. It holds names, emails and what people said, so only the owner's own Google account gets an answer. For everyone else it isn't there. */
import fs from 'node:fs';
import path from 'node:path';
import type { Context, Hono } from 'hono';
import { accounts, keyOf } from './accounts.ts';
import { LIMIT, spent, spentBy } from './budget.ts';
import { DATA, env } from './env.ts';
import { TURNS } from './jot.ts';
import { userOf } from './login.ts';
import { memory } from './memory.ts';
import type { Dash, End, How, Person, Said, Taken } from '../shared/dash.ts';
import type { Outcome } from '../shared/student.ts';
import type { Did } from '../shared/study.ts';
import type { Lesson } from '../shared/types.ts';

const list = (name: string) => env(name).toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
/** Nobody is the owner until SAMJHAO_OWNER is set. */
export const isOwner = (c: Context) => { const email = userOf(c)?.email.trim().toLowerCase(); return !!email && list('SAMJHAO_OWNER').includes(email); };

export interface Turn { at: number; lesson: string; heard: string; did: string }
/** Not something they said to the teacher: its own voice, or someone else in the room. */
const NOT_THEIRS = ['taken for its own voice', 'not meant for the teacher'];
/** The same words are noted more than once while they are being answered. The last note says what came of it. */
export function talk(turns: Turn[]): Turn[] {
  const out: Turn[] = [];
  for (const t of turns) {
    if (t.heard === '(look)' || NOT_THEIRS.includes(t.did)) continue;
    const old = out.at(-1);
    if (old && !t.heard.startsWith('(') && old.heard === t.heard && t.at - old.at < 60_000) { if (!old.did.startsWith('answered:')) old.did = t.did; } else out.push({ ...t });
  }
  return out;
}
const byThem = (t: Turn) => !t.heard.startsWith('(');
const NOTES: Record<string, string> = { answering: 'Got no full reply', failed: 'The reply failed', next: 'Moved on to the next idea', 'carry on': 'Carried on', pause: 'Paused', resume: 'Carried on', repeat: 'Heard it again', filler: 'The teacher kept listening', 'kept talking': 'The teacher kept talking', stop: 'Stopped' };
const STUDY: Record<Did, string> = { quiz: 'Started a quiz', cards: 'Started flashcards', translate: 'Had a line translated', stuck: 'The teacher offered to explain a line', fast: 'The teacher offered a quiz', yes: 'They said yes', teach: 'Let the teacher take over' };
export const conversation = (turns: Turn[]): Said[] => talk(turns).flatMap((t): Said[] => {
  if (t.heard === '(study)') return STUDY[t.did as Did] ? [{ at: t.at, who: 'note', text: STUDY[t.did as Did] }] : [];
  // The camera's note starts with how they seemed, which is only a guess.
  if (!byThem(t)) { const said = t.heard === '(camera)' ? t.did.replace(/^[^:]*:\s*/, '') : t.did; return said ? [{ at: t.at, who: 'teacher', text: said }] : []; }
  const answer = t.did.match(/^answered:\s*([\s\S]+)/)?.[1];
  return [{ at: t.at, who: 'them', text: t.heard }, answer ? { at: t.at, who: 'teacher', text: answer } : { at: t.at, who: 'note', text: NOTES[t.did] ?? (t.did.startsWith('answer to') ? 'Answered the question' : `The teacher understood: ${t.did}`) }];
});

/** Time in the lesson, from what happened in it. A longer gap means that they were away. */
const AWAY = 5 * 60_000;
export const minutesOf = (at: number[]) => { const s = [...at].sort((a, b) => a - b); return s.reduce((n, x, i) => (i && x - s[i - 1] < AWAY ? n + x - s[i - 1] : n), 0) / 60_000; };

/** One line of a log at a time, so that a long log is never held in memory at once. */
async function lines(file: string, each: (row: any) => void) {
  if (!fs.existsSync(file)) return;
  let rest = '';
  for await (const part of fs.createReadStream(file, 'utf8')) {
    const rows = (rest + part).split('\n'); rest = rows.pop()!;
    for (const r of rows) try { each(JSON.parse(r)); } catch { /* a line that was cut off */ }
  }
}
async function turnsOf(lesson?: string): Promise<Turn[]> {
  const out: Turn[] = [];
  await lines(TURNS, (r) => { if (r.lesson && (!lesson || r.lesson === lesson)) out.push({ at: Date.parse(r.at), lesson: r.lesson, heard: String(r.heard ?? ''), did: String(r.did ?? '') }); });
  return out;
}

type Kept = Pick<Lesson, 'id' | 'title' | 'topic' | 'kind' | 'self' | 'lang' | 'teacher' | 'pitch'> & { made: number; steps: { id: string; idea: string; known: boolean }[] };
/** Lessons hold whole books, so only what is shown here is kept of them, until the file changes. */
const kept = new Map<string, { changed: number; lesson: Kept }>();
async function lessonsIn(dir: string): Promise<Kept[]> {
  const files = (await fs.promises.readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith('.json')), out: Kept[] = [];
  for (const f of files) {
    try {
      const s = await fs.promises.stat(path.join(dir, f)), had = kept.get(path.join(dir, f));
      if (had?.changed === s.mtimeMs) { out.push(had.lesson); continue; }
      const l = JSON.parse(await fs.promises.readFile(path.join(dir, f), 'utf8')) as Lesson, { id, topic, kind, self, lang, teacher, pitch } = l;
      const lesson: Kept = { id, title: (kind === 'video' && l.sources?.[0]?.name) || l.title || topic || 'Untitled', topic, kind, self, lang, teacher, pitch, made: Math.min(s.birthtimeMs || s.mtimeMs, s.mtimeMs), steps: (l.steps ?? []).filter((x) => x && x.state !== 'dropped').map((x) => ({ id: x.id, idea: x.idea, known: x.state === 'known' })) };
      kept.set(path.join(dir, f), { changed: s.mtimeMs, lesson }); out.push(lesson);
    } catch (e) { console.error('dashboard:', f, (e as Error).message); }
  }
  return out;
}

/** A guest's free lesson is noted when it is asked for, and the lesson is there soon after. */
const SOON = 4 * 60_000;
export async function dash(): Promise<Dash> {
  const a = accounts().all(), m = memory().all(), taken = await lessonsIn(path.join(DATA, 'lessons'));
  const turns = new Map<string, Turn[]>(), when = new Map<string, number[]>(), replies: number[] = [];
  const add = <T>(to: Map<string, T[]>, k: string, x: T) => { const l = to.get(k); if (l) l.push(x); else to.set(k, [x]); };
  for (const t of await turnsOf()) { add(turns, t.lesson, t); add(when, t.lesson, t.at); }
  await lines(path.join(DATA, 'trace.jsonl'), (r) => { if (r.lesson) add(when, r.lesson, Date.parse(r.at)); if (r.who === 'fast' && /: words$/.test(r.what) && r.ms > 200) replies.push(r.ms); });

  // Whose each lesson was. The first that knows counts: the note made with the lesson, their own list, then what the teacher remembers. Someone who only opened a link to it comes last.
  const visit = new Map(a.visits.map((v) => [v.lesson, v])), rows = new Map(a.shelf.map((r) => [r.lesson, r])), whose = new Map<string, string>();
  for (const { lesson, student } of [...a.visits.filter((v) => v.at), ...a.shelf, ...m.took, ...a.visits]) if (!whose.has(lesson)) whose.set(lesson, keyOf(student));
  // Older guest lessons are only known by when they were asked for. Two at once can't be told apart, so those stay unknown.
  const became = new Map<string, string>();
  const started = (l: Kept) => visit.get(l.id)?.at ?? Math.min(l.made, ...(when.get(l.id) ?? []));
  for (const l of taken) {
    if (visit.get(l.id)?.at) continue;
    const near = a.free.filter((f) => f.at <= l.made && l.made - f.at < SOON);
    if (near.length !== 1 || taken.some((o) => o !== l && o.made >= near[0].at && o.made < near[0].at + SOON)) continue;
    const had = whose.get(l.id), account = a.users.some((u) => keyOf(u.student) === had);
    if (!had) whose.set(l.id, near[0].guest); else if (account) became.set(near[0].guest, had);
  }
  for (const v of a.visits) if (v.guest) became.set(keyOf(v.guest), keyOf(v.student));
  const who = (l: { id: string }) => { const k = whose.get(l.id); return k ? became.get(k) ?? k : `unknown-${l.id}`; };

  const cost = await spentBy([...new Set([...a.users.map((u) => u.student), ...a.visits.flatMap((v) => (v.guest ? [v.student, v.guest] : [v.student])), ...m.took.map((t) => t.student)])]), usd = new Map<string, number>();
  for (const [s, n] of cost) { const k = became.get(keyOf(s)) ?? keyOf(s); usd.set(k, (usd.get(k) ?? 0) + n); }

  const went = new Map<string, typeof m.ideas>();
  for (const i of m.ideas) add(went, i.lesson, i);
  const lessons = taken.map((l): Taken => {
    const v = visit.get(l.id), row = JSON.parse(rows.get(l.id)?.row ?? 'null') as { n?: number; of?: number; done?: boolean; marks?: Record<string, Outcome> } | null;
    const said = talk(turns.get(l.id) ?? []), times = when.get(l.id) ?? [], at = started(l), mine = (went.get(l.id) ?? []).filter((i) => (became.get(keyOf(i.student)) ?? keyOf(i.student)) === who(l));
    const minutes = Math.max((v?.secs ?? 0) / 60, minutesOf([...times, ...mine.map((i) => i.at)])), outcome = new Map<string, Outcome>([...Object.entries(row?.marks ?? {}), ...mine.map((i) => [i.step, i.outcome] as const)]);
    const last = l.steps.findLastIndex((s) => outcome.has(s.id)), n = Math.max(v?.n ?? 0, row?.n ?? 0), of = v?.of ?? row?.of, got = Math.max(n, last + 1, minutes > 0 ? 1 : 0);
    const ideas = l.self ? mine.map((i) => ({ text: i.idea, how: i.outcome as How })) : l.steps.map((s, i) => ({ text: s.idea, how: outcome.get(s.id) ?? (s.known ? 'known' as const : i < got ? 'asked' as const : 'later' as const) }));
    const spoke = said.filter(byThem).length, end = said.at(-1), done = !!v?.done || !!row?.done || (l.self ? !!of && n >= of : l.steps.length > 0 && last === l.steps.length - 1);
    const did = (...x: Did[]) => said.filter((t) => t.heard === '(study)' && x.includes(t.did as Did)).length;
    const how: End = done ? 'end' : l.self && did('teach') ? 'taught' : !minutes && !said.length ? 'none' : l.self ? 'part' : !end || !byThem(end) ? 'quiet' : ['answering', 'failed'].includes(end.did) ? 'cut' : 'talk';
    return { id: l.id, who: who(l).slice(0, 40), at, last: Math.max(at, v?.last ?? 0, ...times), minutes, title: l.title, ...(l.topic && l.topic !== l.title ? { typed: l.topic } : {}), kind: l.kind, ...(l.self ? { self: true as const } : {}), lang: l.lang, teacher: l.teacher, level: l.pitch?.level, age: l.pitch?.age, spoke, end: how, ideas, ...(l.self && n && of ? { n, of } : {}), ...(l.self ? { study: { offered: did('stuck', 'fast'), took: did('yes'), quizzes: did('quiz'), cards: did('cards'), translated: did('translate') } } : {}) };
  });

  // The owner, and whoever they name: an email, or one lesson of a guest.
  const out = [...list('SAMJHAO_OWNER'), ...list('SAMJHAO_LEAVE_OUT')], not = new Set<string>([...a.users.filter((u) => out.includes(u.email.trim().toLowerCase())).map((u) => keyOf(u.student).slice(0, 40)), ...lessons.filter((l) => out.includes(l.id.toLowerCase())).map((l) => l.who)]);
  const money = new Map([...usd].map(([k, n]) => [k.slice(0, 40), n])), users = new Map(a.users.map((u) => [keyOf(u.student).slice(0, 40), u]));
  const people = [...new Set([...users.keys(), ...lessons.map((l) => l.who)])].filter((id) => !not.has(id)).map((id): Person => { const u = users.get(id); return { id, name: u?.name ?? null, email: u?.email ?? '', signed: u?.at ?? null, known: !id.startsWith('unknown-'), usd: money.get(id) ?? null }; });
  replies.sort((x, y) => x - y);
  return { now: Date.now(), people, lessons: lessons.filter((l) => !not.has(l.who)).sort((x, y) => x.at - y.at), spent: spent(), limit: LIMIT, reply: replies.length ? replies[replies.length >> 1] : null };
}

export function owner(app: Hono) {
  app.use('/api/owner/*', async (c, next) => {
    c.header('cache-control', 'no-store');
    if (!isOwner(c)) return c.json({ error: 'Not found.' }, 404);
    await next();
  });
  app.get('/api/owner/dash', async (c) => c.json(await dash()));
  app.get('/api/owner/said/:id', async (c) => c.json({ said: conversation(await turnsOf(c.req.param('id'))) }));
}
