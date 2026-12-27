/** What the teacher knows about each learner. One small database on this computer: facts, a note about each lesson, how each idea went, and what was said but not looked at yet. */
import { createRequire } from 'node:module';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { DATA } from './env.ts';
import type { Fact, FactType, Note, Outcome, Tried } from '../shared/student.ts';
import { LEVELS, type Level, type Skill } from '../shared/level.ts';

// Loaded this way because the test runner doesn't know this module yet.
const { DatabaseSync: Database } = createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (file: string) => DatabaseSync };

export interface NewFact { type: FactType; fact: string; quote: string; /** How many days from now it is about, for a plan. */ days?: number; /** The fact this one takes the place of. */ replaces?: number; /** The teacher who heard it. */ teacher?: string }
export type { Note };
export interface Turn { id: number; lesson: string; heard: string; said: string; at: number }
export interface Went { lesson: string; title: string; idea: string; outcome: Outcome; at: number }
export const DAY = 86_400_000, MOST_FACTS = 60, MOST_NOTES = 40, MOST_SKILLS = 30;

const plain = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)?.join(' ') ?? '';
const LITTLE = new Set('a an the is are has have in on at of to with and or for they their them likes enjoys wants learner student'.split(' '));
export const wordsOf = (s: string) => new Set(plain(s).split(' ').filter((w) => w.length > 2 && !LITTLE.has(w)).map((w) => w.replace(/(ing|es|s)$/, '')));
/** Whether two facts say the same thing in nearly the same words. */
export const sameFact = (a: string, b: string) => { const x = wordsOf(a), y = wordsOf(b), both = [...x].filter((w) => y.has(w)).length; return x.size > 0 && y.size > 0 && both / Math.max(x.size, y.size) >= 0.75; };
/** Whether these words really were said. */
export const wasSaid = (quote: string, heard: string[]) => { const q = plain(quote); return q.length > 1 && heard.some((h) => ` ${plain(h)} `.includes(` ${q} `)); };

export class Memory {
  private db: DatabaseSync;
  constructor(file: string) {
    this.db = new Database(file);
    this.db.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000; PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, profile TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS facts (id INTEGER PRIMARY KEY AUTOINCREMENT, student TEXT NOT NULL, type TEXT NOT NULL, fact TEXT NOT NULL, quote TEXT NOT NULL, at INTEGER NOT NULL, about INTEGER, used INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS ideas (student TEXT NOT NULL, lesson TEXT NOT NULL, step TEXT NOT NULL, title TEXT NOT NULL, idea TEXT NOT NULL, outcome TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (student, lesson, step));
      CREATE TABLE IF NOT EXISTS turns (id INTEGER PRIMARY KEY AUTOINCREMENT, student TEXT NOT NULL, lesson TEXT NOT NULL, heard TEXT NOT NULL, said TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS notes (student TEXT NOT NULL, lesson TEXT NOT NULL, title TEXT NOT NULL, covered TEXT NOT NULL, mixed TEXT NOT NULL, helped TEXT NOT NULL, at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (student, lesson));
      CREATE TABLE IF NOT EXISTS asked (student TEXT NOT NULL, topic TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (student, topic));
      CREATE TABLE IF NOT EXISTS tries (id INTEGER PRIMARY KEY AUTOINCREMENT, student TEXT NOT NULL, lesson TEXT NOT NULL, step TEXT NOT NULL, way TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', ok INTEGER NOT NULL, n INTEGER, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS offers (student TEXT NOT NULL, lang TEXT NOT NULL, key TEXT NOT NULL, asks TEXT NOT NULL, PRIMARY KEY (student, lang));
      CREATE TABLE IF NOT EXISTS off (student TEXT NOT NULL, source TEXT NOT NULL, PRIMARY KEY (student, source));
      CREATE INDEX IF NOT EXISTS tries_of ON tries (student, way); CREATE INDEX IF NOT EXISTS facts_of ON facts (student); CREATE INDEX IF NOT EXISTS turns_of ON turns (student);`);
    this.db.exec("CREATE TABLE IF NOT EXISTS skills (id INTEGER PRIMARY KEY AUTOINCREMENT, student TEXT NOT NULL, subject TEXT NOT NULL COLLATE NOCASE, level TEXT NOT NULL DEFAULT '', said INTEGER NOT NULL DEFAULT 0, knows TEXT NOT NULL DEFAULT '[]', gaps TEXT NOT NULL DEFAULT '[]', at INTEGER NOT NULL, UNIQUE (student, subject))");
    // Where a fact comes from that nobody told: the way of helping it is about.
    if (!(this.db.prepare('PRAGMA table_info(facts)').all() as { name: string }[]).some((c) => c.name === 'source')) this.db.exec("ALTER TABLE facts ADD COLUMN source TEXT NOT NULL DEFAULT ''");
    // Which teacher heard it, and which others have since said that they were told.
    if (!(this.db.prepare('PRAGMA table_info(facts)').all() as { name: string }[]).some((c) => c.name === 'teacher')) this.db.exec("ALTER TABLE facts ADD COLUMN teacher TEXT NOT NULL DEFAULT ''");
    this.db.exec('CREATE TABLE IF NOT EXISTS told (student TEXT NOT NULL, fact INTEGER NOT NULL, teacher TEXT NOT NULL, PRIMARY KEY (fact, teacher))');
  }
  close() { this.db.close(); }
  private meet(student: string) { this.db.prepare('INSERT OR IGNORE INTO students (id, at) VALUES (?, ?)').run(student, Date.now()); }

  /** Newest first. A plan is kept for two weeks after its day, so that the teacher can still ask how it went. */
  facts(student: string): Fact[] {
    this.db.prepare('DELETE FROM facts WHERE student = ? AND about IS NOT NULL AND about < ?').run(student, Date.now() - 14 * DAY);
    return this.db.prepare('SELECT id, type, fact, quote, at, about, used, source, teacher FROM facts WHERE student = ? ORDER BY at DESC, id DESC').all(student) as unknown as Fact[];
  }
  /** Keeps a fact. The same thing said again only becomes newer. Returns its number. */
  save(student: string, f: NewFact): number {
    this.meet(student);
    const all = this.facts(student), old = all.find((x) => x.id === f.replaces) ?? all.find((x) => x.type === f.type && sameFact(x.fact, f.fact));
    const about = f.type === 'plan' ? Date.now() + (f.days ?? 7) * DAY : null;
    if (old) { this.db.prepare('UPDATE facts SET type = ?, fact = ?, quote = ?, at = ?, about = ?, teacher = ? WHERE id = ? AND student = ?').run(f.type, f.fact, f.quote, Date.now(), about, f.teacher || old.teacher || '', old.id, student); this.retell(student); return old.id; }
    const id = Number(this.db.prepare('INSERT INTO facts (student, type, fact, quote, at, about, teacher) VALUES (?, ?, ?, ?, ?, ?, ?)').run(student, f.type, f.fact, f.quote, Date.now(), about, f.teacher ?? '').lastInsertRowid);
    const extra = this.facts(student).slice(MOST_FACTS);
    extra.forEach((x) => this.db.prepare('DELETE FROM facts WHERE id = ?').run(x.id));
    return id;
  }
  /** The learner's own correction. Their words take the place of the old quote too, so nothing of the old fact is left. */
  edit(student: string, id: number, fact: string): boolean {
    this.turnOff(student, [id]);
    const done = Number(this.db.prepare("UPDATE facts SET fact = ?, quote = ?, at = ?, source = '', teacher = '' WHERE id = ? AND student = ?").run(fact, fact, Date.now(), id, student).changes) > 0;
    // What was said and not looked at yet could bring the old one back.
    if (done) { this.retell(student); this.db.prepare('DELETE FROM turns WHERE student = ?').run(student); }
    return done;
  }
  /** Removes facts for good. The summary was made from them, so it goes too. */
  forget(student: string, ids: number[]): number {
    this.turnOff(student, ids);
    const n = ids.reduce((k, id) => k + Number(this.db.prepare('DELETE FROM facts WHERE id = ? AND student = ?').run(id, student).changes), 0);
    // What was said and not looked at yet could bring the same fact back.
    if (n) { this.retell(student); this.db.prepare('DELETE FROM turns WHERE student = ?').run(student); }
    return n;
  }
  forgetAll(student: string) { for (const t of ['facts', 'notes', 'ideas', 'turns', 'asked', 'tries', 'off', 'offers', 'told', 'skills']) this.db.prepare(`DELETE FROM ${t} WHERE student = ?`).run(student); this.db.prepare('DELETE FROM students WHERE id = ?').run(student); }
  /** Someone who was not logged in now is. What was learned about them comes along; where both know something, the newer counts. */
  move(from: string, to: string) {
    if (from === to || !this.db.prepare('SELECT 1 FROM students WHERE id = ?').get(from)) return;
    this.meet(to);
    const had = this.facts(to);
    for (const f of this.facts(from)) {
      const old = had.find((x) => x.type === f.type && sameFact(x.fact, f.fact));
      if (old && old.at >= f.at) continue;
      if (old) this.db.prepare('DELETE FROM facts WHERE id = ?').run(old.id);
      this.db.prepare('UPDATE facts SET student = ? WHERE id = ?').run(to, f.id);
    }
    this.facts(to).slice(MOST_FACTS).forEach((x) => this.db.prepare('DELETE FROM facts WHERE id = ?').run(x.id));
    this.db.prepare('INSERT INTO ideas (student, lesson, step, title, idea, outcome, at) SELECT ?, lesson, step, title, idea, outcome, at FROM ideas WHERE student = ? ON CONFLICT (student, lesson, step) DO UPDATE SET outcome = excluded.outcome, at = excluded.at WHERE excluded.at > ideas.at').run(to, from);
    this.db.prepare('INSERT INTO notes (student, lesson, title, covered, mixed, helped, at, used) SELECT ?, lesson, title, covered, mixed, helped, at, used FROM notes WHERE student = ? ON CONFLICT (student, lesson) DO UPDATE SET title = excluded.title, covered = excluded.covered, mixed = excluded.mixed, helped = excluded.helped, at = excluded.at, used = excluded.used WHERE excluded.at > notes.at').run(to, from);
    this.trim(to);
    this.db.prepare('INSERT INTO asked (student, topic, at) SELECT ?, topic, at FROM asked WHERE student = ? ON CONFLICT (student, topic) DO UPDATE SET at = max(at, excluded.at)').run(to, from);
    this.db.prepare('UPDATE turns SET student = ? WHERE student = ?').run(to, from);
    this.db.prepare('UPDATE tries SET student = ? WHERE student = ?').run(to, from);
    this.db.prepare('UPDATE OR IGNORE off SET student = ? WHERE student = ?').run(to, from);
    this.db.prepare('UPDATE OR IGNORE told SET student = ? WHERE student = ?').run(to, from);
    for (const s of this.skills(from).reverse()) { const mine = this.skills(to).find((x) => x.subject.toLowerCase() === s.subject.toLowerCase()); this.learn(to, s.subject, { knows: s.knows, gaps: s.gaps, ...(s.level && (!mine?.level || (s.said && !mine.said) || (s.said === mine.said && s.at > mine.at)) ? { level: s.level, said: s.said } : {}) }); }
    this.forgetAll(from); this.retell(to);
  }
  /** What they know, subject by subject, the newest first. */
  skills(student: string): Skill[] { return (this.db.prepare('SELECT id, subject, level, said, knows, gaps, at FROM skills WHERE student = ? ORDER BY at DESC, id DESC').all(student) as unknown as (Omit<Skill, 'knows' | 'gaps' | 'said'> & { knows: string; gaps: string; said: number })[]).map((s) => ({ ...s, said: !!s.said, knows: JSON.parse(s.knows), gaps: JSON.parse(s.gaps) })); }
  /** Adds to what is known about one subject. Only what they said or showed belongs here, never a guess. What they said about their level counts for more than what lessons showed. */
  learn(student: string, subject: string, x: { level?: Level; said?: boolean; knows?: string[]; gaps?: string[] }) {
    this.meet(student);
    const old = this.skills(student).find((s) => s.subject.toLowerCase() === subject.toLowerCase()), knows = x.knows ?? [], gaps = x.gaps ?? [];
    // The newest comes first, and something is either clear or not.
    const mix = (add: string[], had: string[], not: string[], most: number) => [...add, ...had.filter((h) => ![...add, ...not].some((a) => a === h || sameFact(a, h)))].slice(0, most);
    const level = x.level && (x.said || !old?.said) ? x.level : old?.level ?? '', said = (x.level && x.said) || old?.said ? 1 : 0;
    this.db.prepare('INSERT INTO skills (student, subject, level, said, knows, gaps, at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (student, subject) DO UPDATE SET level = excluded.level, said = excluded.said, knows = excluded.knows, gaps = excluded.gaps, at = excluded.at').run(student, subject, level, said, JSON.stringify(mix(knows, old?.knows ?? [], gaps, 20)), JSON.stringify(mix(gaps, old?.gaps ?? [], knows, 8)), Date.now());
    this.skills(student).slice(MOST_SKILLS).forEach((s) => this.unlearn(student, s.id));
  }
  /** How an idea went, for what they know of its subject. Enough ideas understood show a level too. */
  practised(student: string, subject: string, idea: string, outcome: Outcome, taughtAt: Level) {
    if (outcome === 'skipped') return;
    this.learn(student, subject, outcome === 'missed' ? { gaps: [idea] } : { knows: [idea] });
    const s = this.skills(student).find((x) => x.subject.toLowerCase() === subject.toLowerCase())!, reached: Level = taughtAt === 'strong' ? 'strong' : 'some';
    // Someone who said they are new is no longer new after a few lessons.
    if (s.knows.length >= 5 && s.gaps.length * 3 <= s.knows.length && LEVELS.indexOf(reached) > LEVELS.indexOf(s.level || 'new')) this.db.prepare('UPDATE skills SET level = ?, said = 0 WHERE id = ?').run(reached, s.id);
  }
  setLevel(student: string, id: number, level: Level): boolean { return Number(this.db.prepare('UPDATE skills SET level = ?, said = 1, at = ? WHERE id = ? AND student = ?').run(level, Date.now(), id, student).changes) > 0; }
  unlearn(student: string, id: number): boolean { return Number(this.db.prepare('DELETE FROM skills WHERE id = ? AND student = ?').run(id, student).changes) > 0; }

  /** Something they enjoy that another teacher heard, and that this one has not mentioned yet. */
  handed(student: string, teacher: string): { id: number; fact: string; from: string } | null {
    return (this.db.prepare("SELECT id, fact, teacher AS \"from\" FROM facts WHERE student = ? AND type = 'interest' AND teacher NOT IN ('', ?) AND NOT EXISTS (SELECT 1 FROM told WHERE told.fact = facts.id AND told.teacher = ?) ORDER BY at DESC, id DESC LIMIT 1").get(student, teacher, teacher) as { id: number; fact: string; from: string } | undefined) ?? null;
  }
  /** It is mentioned once by each teacher, and never again. */
  told(student: string, id: number, teacher: string) { this.db.prepare('INSERT OR IGNORE INTO told (student, fact, teacher) VALUES (?, ?, ?)').run(student, id, teacher); }
  used(ids: number[]) { ids.forEach((id) => this.db.prepare('UPDATE facts SET used = ? WHERE id = ?').run(Date.now(), id)); }

  profile(student: string): string { return (this.db.prepare('SELECT profile FROM students WHERE id = ?').get(student) as { profile: string } | undefined)?.profile ?? ''; }
  setProfile(student: string, text: string) { this.meet(student); this.db.prepare('UPDATE students SET profile = ? WHERE id = ?').run(text, student); }
  /** What was made from facts goes when they change: the summary, and the questions on the start page. */
  private retell(student: string) { this.db.prepare("UPDATE students SET profile = '' WHERE id = ?").run(student); this.unoffer(student); }
  private unoffer(student: string) { this.db.prepare('DELETE FROM offers WHERE student = ?').run(student); }
  /** The questions last offered in this language. `key` stands for what they were made from. */
  offered(student: string, lang: string): { key: string; asks: string[] } | null { const r = this.db.prepare('SELECT key, asks FROM offers WHERE student = ? AND lang = ?').get(student, lang) as { key: string; asks: string } | undefined; return r ? { key: r.key, asks: JSON.parse(r.asks) } : null; }
  offer(student: string, lang: string, key: string, asks: string[]) { this.db.prepare('INSERT OR REPLACE INTO offers (student, lang, key, asks) VALUES (?, ?, ?, ?)').run(student, lang, key, JSON.stringify(asks)); }

  /** How an idea went. Later tries at the same idea count instead of earlier ones. */
  went(student: string, w: Omit<Went, 'at'> & { step: string }) {
    this.meet(student);
    this.db.prepare('INSERT INTO ideas (student, lesson, step, title, idea, outcome, at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (student, lesson, step) DO UPDATE SET outcome = excluded.outcome, at = excluded.at').run(student, w.lesson, w.step, w.title, w.idea, w.outcome, Date.now());
  }
  /** Whose each lesson was and how every idea went, for the owner's page only. */
  all() {
    return {
      took: this.db.prepare('SELECT student, lesson FROM ideas UNION SELECT student, lesson FROM turns UNION SELECT student, lesson FROM notes').all() as unknown as { student: string; lesson: string }[],
      ideas: this.db.prepare('SELECT student, lesson, step, idea, outcome, at FROM ideas ORDER BY at').all() as unknown as { student: string; lesson: string; step: string; idea: string; outcome: Outcome; at: number }[],
    };
  }
  record(student: string, limit = 200): Went[] { return this.db.prepare('SELECT lesson, title, idea, outcome, at FROM ideas WHERE student = ? ORDER BY at DESC LIMIT ?').all(student, limit) as unknown as Went[]; }
  /** The learner deleted or rewrote something that was noticed about them, so it is never noticed again. */
  private turnOff(student: string, ids: number[]) { for (const f of this.facts(student)) if (f.source && ids.includes(f.id)) this.db.prepare('INSERT OR IGNORE INTO off (student, source) VALUES (?, ?)').run(student, f.source); }
  /** Keeps what helped or did not, and gives back everything known about that way of helping: the last eight times. */
  tried(student: string, lesson: string, step: string, t: Tried & { ok: boolean }): { ok: boolean; n: number | null; lesson: string }[] {
    this.meet(student);
    this.db.prepare('DELETE FROM tries WHERE student = ? AND at < ?').run(student, Date.now() - 180 * DAY);
    const detail = t.detail ?? '';
    // Going through the same idea again is no new proof.
    this.db.prepare('DELETE FROM tries WHERE student = ? AND lesson = ? AND step = ? AND way = ? AND detail = ? AND at < ?').run(student, lesson, step, t.way, detail, Date.now() - 60_000);
    this.db.prepare('INSERT INTO tries (student, lesson, step, way, detail, ok, n, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(student, lesson, step, t.way, detail, t.ok ? 1 : 0, t.n ?? null, Date.now());
    return (this.db.prepare('SELECT ok, n, lesson FROM tries WHERE student = ? AND way = ? AND detail = ? ORDER BY id DESC LIMIT 8').all(student, t.way, detail) as { ok: number; n: number | null; lesson: string }[]).map((x) => ({ ...x, ok: !!x.ok }));
  }
  /** Something the lessons showed, without anyone saying it. Null takes it away again. */
  noticed(student: string, source: string, fact: string | null) {
    const old = this.facts(student).find((f) => f.source === source);
    if (!fact) { if (old) { this.db.prepare('DELETE FROM facts WHERE id = ?').run(old.id); this.retell(student); } return; }
    if (old?.fact === fact || this.db.prepare('SELECT 1 FROM off WHERE student = ? AND source = ?').get(student, source)) return;
    if (old) this.db.prepare('UPDATE facts SET fact = ?, at = ? WHERE id = ?').run(fact, Date.now(), old.id);
    else this.db.prepare("INSERT INTO facts (student, type, fact, quote, at, about, source) VALUES (?, 'learning', ?, '', ?, NULL, ?)").run(student, fact, Date.now(), source);
    this.facts(student).slice(MOST_FACTS).forEach((x) => this.db.prepare('DELETE FROM facts WHERE id = ?').run(x.id));
    this.retell(student);
  }
  /** The kinds of mistakes seen on their pages, newest first, so that the same one gets the same name. */
  slips(student: string, n = 8): string[] { return (this.db.prepare("SELECT detail, max(id) AS last FROM tries WHERE student = ? AND way = 'slip' AND detail != '' GROUP BY detail ORDER BY last DESC LIMIT ?").all(student, n) as { detail: string }[]).map((x) => x.detail); }

  /** Ideas that did not land, newest first. */
  weak(student: string, n = 3): Went[] { return this.record(student).filter((w) => w.outcome === 'missed').slice(0, n); }

  /** What is kept of each lesson, newest first. There is one note for a lesson, however often it is taken up again. */
  notes(student: string): Note[] { return this.db.prepare('SELECT lesson, title, covered, mixed, helped, at, used FROM notes WHERE student = ? ORDER BY at DESC, rowid DESC').all(student) as unknown as Note[]; }
  note(student: string, n: Omit<Note, 'at' | 'used'>) {
    this.meet(student);
    // A mix-up that was already asked about is only asked about again when it has changed.
    this.db.prepare('INSERT INTO notes (student, lesson, title, covered, mixed, helped, at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (student, lesson) DO UPDATE SET title = excluded.title, covered = excluded.covered, used = CASE WHEN mixed = excluded.mixed THEN used ELSE 0 END, mixed = excluded.mixed, helped = excluded.helped, at = excluded.at').run(student, n.lesson, n.title, n.covered, n.mixed, n.helped, Date.now());
    this.trim(student);
  }
  private trim(student: string) { this.notes(student).slice(MOST_NOTES).forEach((n) => this.unnote(student, n.lesson)); }
  unnote(student: string, lesson: string): boolean { this.unoffer(student); return Number(this.db.prepare('DELETE FROM notes WHERE student = ? AND lesson = ?').run(student, lesson).changes) > 0; }
  usedNote(student: string, lesson: string) { this.db.prepare('UPDATE notes SET used = ? WHERE student = ? AND lesson = ?').run(Date.now(), student, lesson); }

  /** Kept only until someone has looked for facts in it. */
  heard(student: string, lesson: string, heard: string, said: string) { this.meet(student); this.db.prepare('INSERT INTO turns (student, lesson, heard, said, at) VALUES (?, ?, ?, ?, ?)').run(student, lesson, heard.slice(0, 500), said.slice(0, 400), Date.now()); }
  unread(student: string): Turn[] { return (this.db.prepare('SELECT id, lesson, heard, said, at FROM turns WHERE student = ? ORDER BY id DESC LIMIT 40').all(student) as unknown as Turn[]).reverse(); }
  read(student: string, upTo: number) { this.db.prepare('DELETE FROM turns WHERE student = ? AND id <= ?').run(student, upTo); }

  /** What the teacher last tried to find out, so nobody is asked the same thing again soon. */
  asked(student: string, topic: string) { this.meet(student); this.db.prepare('INSERT OR REPLACE INTO asked (student, topic, at) VALUES (?, ?, ?)').run(student, topic, Date.now()); }
  askedAt(student: string, topic: string): number { return (this.db.prepare('SELECT at FROM asked WHERE student = ? AND topic = ?').get(student, topic) as { at: number } | undefined)?.at ?? 0; }
}

let mine: Memory | null = null;
export const memory = (): Memory => (mine ??= new Memory(process.env.VITEST ? ':memory:' : path.join(DATA, 'memory.db')));
