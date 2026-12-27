/** Who has an account, where they are logged in, and their list of lessons. What the teacher knows about them is in memory.ts, under the account's own student id. */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { DATA } from './env.ts';
import { BEAT, MOST_ROWS, type Row } from '../shared/account.ts';

const { DatabaseSync: Database } = createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (file: string) => DatabaseSync };

export interface User { id: string; name: string; email: string; /** Never sent to a browser: whoever has it is this learner. */ student: string }
export interface Visit { lesson: string; student: string; /** Who they were before they logged in. */ guest: string | null; at: number | null; last: number | null; secs: number; n: number | null; of: number | null; done: number }
export const STAY = 90 * 86_400_000;
/** Browsers may not name an id that starts like this. */
export const ACCOUNT = 'account-';
export const keyOf = (token: string) => createHash('sha256').update(token).digest('hex');

export class Accounts {
  private db: DatabaseSync;
  constructor(file: string) {
    this.db = new Database(file);
    this.db.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000; PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, google TEXT NOT NULL UNIQUE, name TEXT NOT NULL, email TEXT NOT NULL, student TEXT NOT NULL UNIQUE, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS logins (key TEXT PRIMARY KEY, user TEXT NOT NULL, until INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS shelf (user TEXT NOT NULL, lesson TEXT NOT NULL, row TEXT, changed INTEGER NOT NULL, PRIMARY KEY (user, lesson));
      CREATE TABLE IF NOT EXISTS free (id INTEGER PRIMARY KEY, guest TEXT NOT NULL, address TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS visits (lesson TEXT PRIMARY KEY, student TEXT NOT NULL, guest TEXT, at INTEGER, last INTEGER, secs INTEGER NOT NULL DEFAULT 0, n INTEGER, of INTEGER, done INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS free_guest ON free (guest); CREATE INDEX IF NOT EXISTS free_address ON free (address, at);`);
  }
  close() { this.db.close(); }

  /** The account for this Google account, made the first time. A new name or email is taken over. */
  enter(google: string, name: string, email: string): User {
    this.db.prepare('INSERT INTO users (id, google, name, email, student, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (google) DO UPDATE SET name = excluded.name, email = excluded.email').run(randomUUID(), google, name, email, ACCOUNT + randomUUID(), Date.now());
    return this.db.prepare('SELECT id, name, email, student FROM users WHERE google = ?').get(google) as unknown as User;
  }
  /** Returns the secret for the browser. Only its fingerprint is kept here. */
  login(user: string, now = Date.now()): string {
    const token = randomBytes(32).toString('base64url');
    this.db.prepare('DELETE FROM logins WHERE until < ?').run(now);
    this.db.prepare('INSERT INTO logins (key, user, until) VALUES (?, ?, ?)').run(keyOf(token), user, now + STAY);
    return token;
  }
  who(token: string | undefined, now = Date.now()): User | null {
    if (!token) return null;
    return (this.db.prepare('SELECT u.id, u.name, u.email, u.student FROM logins l JOIN users u ON u.id = l.user WHERE l.key = ? AND l.until > ?').get(keyOf(token), now) as unknown as User | undefined) ?? null;
  }
  /** What a teacher may call this learner: the first name from their Google account. Empty for guests, and when it doesn't look like a name. */
  callName(student: string): string {
    if (!student.startsWith(ACCOUNT)) return '';
    const name = (this.db.prepare('SELECT name FROM users WHERE student = ?').get(student) as unknown as { name: string } | undefined)?.name ?? '', all = name.trim().split(/\s+/);
    // "S. Rao" and "S Rao" are called by the part that is a name.
    return all.find((w) => /^[\p{L}\p{M}'’-]{2,24}$/u.test(w) && !/^(mr|mrs|ms|dr|prof|shri|smt|you)$/i.test(w) && [...w.replace(/\p{M}/gu, '')].length >= 2) ?? '';
  }
  logout(token: string | undefined) { if (token) this.db.prepare('DELETE FROM logins WHERE key = ?').run(keyOf(token)); }
  /** The account, every login and the list of lessons. */
  remove(user: string) { this.db.prepare('DELETE FROM logins WHERE user = ?').run(user); this.db.prepare('DELETE FROM shelf WHERE user = ?').run(user); this.db.prepare('DELETE FROM visits WHERE student = (SELECT student FROM users WHERE id = ?)').run(user); this.db.prepare('DELETE FROM users WHERE id = ?').run(user); }

  /** Lessons made without an account: by this browser ever, and from this address since then. */
  used(guest: string, address: string, since: number) {
    const n = (sql: string, ...x: (string | number)[]) => (this.db.prepare(`SELECT COUNT(*) n FROM free WHERE ${sql}`).get(...x) as unknown as { n: number }).n;
    return { guest: n('guest = ?', guest), address: n('address = ? AND at > ?', address, since) };
  }
  use(guest: string, address: string, at: number): number { return Number(this.db.prepare('INSERT INTO free (guest, address, at) VALUES (?, ?, ?)').run(guest, address, at).lastInsertRowid); }
  unuse(id: number) { this.db.prepare('DELETE FROM free WHERE id = ?').run(id); }

  /** Who a lesson was made for, and when. */
  visit(lesson: string, student: string, at = Date.now()) { this.db.prepare('INSERT OR IGNORE INTO visits (lesson, student, at) VALUES (?, ?, ?)').run(lesson, student, at); }
  /** They are still in the lesson. Only time that was really spent there counts, and only for the one whose lesson it is. */
  here(lesson: string, student: string, x: { n?: number; of?: number; done?: boolean } = {}, now = Date.now()) {
    this.db.prepare('INSERT OR IGNORE INTO visits (lesson, student) VALUES (?, ?)').run(lesson, student);
    this.db.prepare('UPDATE visits SET secs = secs + CASE WHEN last IS NULL OR ? - last > ? THEN ? ELSE max(0, (? - last) / 1000) END, last = ?, n = max(COALESCE(n, 0), ?), of = COALESCE(?, of), done = max(done, ?) WHERE lesson = ? AND student = ?')
      .run(now, BEAT * 2000, x.done ? 0 : BEAT, now, now, x.n ?? 0, x.of ?? null, x.done ? 1 : 0, lesson, student);
  }
  /** A guest logged in, so their lessons are now the account's. */
  moved(guest: string, student: string) { this.db.prepare('UPDATE visits SET student = ?, guest = ? WHERE student = ?').run(student, guest, guest); }
  /** Everything about who was here, for the owner's page only. */
  all() {
    const rows = <T>(sql: string) => this.db.prepare(sql).all() as unknown as T[];
    return {
      users: rows<User & { at: number }>('SELECT id, name, email, student, at FROM users'),
      visits: rows<Visit>('SELECT * FROM visits'),
      shelf: rows<{ student: string; lesson: string; row: string | null }>('SELECT u.student, s.lesson, s.row FROM shelf s JOIN users u ON u.id = s.user'),
      free: rows<{ guest: string; at: number }>('SELECT guest, at FROM free'),
    };
  }

  /** Takes what one browser has and gives back everything. The newest change to a lesson counts, and taking one off the list is a change too. */
  sync(user: string, rows: Row[]): Row[] {
    const put = this.db.prepare('INSERT INTO shelf (user, lesson, row, changed) VALUES (?, ?, ?, ?) ON CONFLICT (user, lesson) DO UPDATE SET row = excluded.row, changed = excluded.changed WHERE excluded.changed > shelf.changed');
    // A clock that is ahead must not win for ever.
    for (const r of rows) put.run(user, r.id, r.entry ? JSON.stringify(r.entry) : null, Math.min(r.changed, Date.now()));
    return (this.db.prepare('SELECT lesson, row, changed FROM shelf WHERE user = ? ORDER BY changed DESC LIMIT ?').all(user, MOST_ROWS) as unknown as { lesson: string; row: string | null; changed: number }[]).map((r) => ({ id: r.lesson, changed: r.changed, entry: r.row ? JSON.parse(r.row) : null }));
  }
}

let mine: Accounts | null = null;
export const accounts = (): Accounts => (mine ??= new Accounts(process.env.VITEST ? ':memory:' : path.join(DATA, 'accounts.db')));
