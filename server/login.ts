/** Logging in with Google. The browser only ever holds a random secret in a cookie that no script can read. */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { ACCOUNT, STAY, accounts, type User } from './accounts.ts';
import { env } from './env.ts';
import { forgetSessions } from './session.ts';
import { memory } from './memory.ts';
import { left } from './free.ts';
import { STUDENT_ID } from '../shared/student.ts';
import { MOST_ROWS, type Me, type Row } from '../shared/account.ts';

const COOKIE = 'samjhao-login', GOING = 'samjhao-going', BACK = '/api/auth/google/back';
const LOCAL = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
/** A pretend Google for the tests. It can only be on this computer. */
const fake = () => { const u = process.env.SAMJHAO_GOOGLE ?? ''; return u && LOCAL.test(new URL(u).host) ? u : ''; };
/** The pretend Google only ever gets pretend keys, never the real ones in .env.local. */
const key = (name: string) => (fake() ? process.env[name] ?? '' : env(name));
const askAt = () => (fake() ? `${fake()}/auth` : 'https://accounts.google.com/o/oauth2/v2/auth');
const tokenAt = () => (fake() ? `${fake()}/token` : 'https://oauth2.googleapis.com/token');

/** Our own address, as Google knows it. Anywhere but this computer it has to be set, so that nobody can choose it by what they send. */
const base = (c: Context) => { const set = (env('SAMJHAO_URL') || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, ''), host = c.req.header('host') ?? ''; return set || (LOCAL.test(host) ? `http://${host}` : ''); };
export const ready = (c: Context) => !!(key('GOOGLE_CLIENT_ID') && key('GOOGLE_CLIENT_SECRET') && base(c));
const secret = () => randomBytes(32).toString('base64url');
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
/** Only our own places, so a link can't send anyone elsewhere after logging in. */
const place = (s: unknown) => (typeof s === 'string' && /^#\/(you|dashboard|lesson\/[\w-]{1,40})?$/.test(s) ? s : '#/');

export const userOf = (c: Context): User | null => accounts().who(getCookie(c, COOKIE));
/** The id a browser made for itself, if it sent one. */
export const guestOf = (c: Context): string | null => { const id = c.req.header('x-student') ?? ''; return STUDENT_ID.test(id) && !id.startsWith(ACCOUNT) ? id : null; };

const rowsIn = (x: unknown): Row[] => (Array.isArray(x) ? x : []).slice(0, MOST_ROWS).filter((r) => r && /^[\w-]{1,40}$/.test(r.id) && Number.isFinite(r.changed) && (r.entry === null || (typeof r.entry === 'object' && !Array.isArray(r.entry))));

export function login(app: Hono) {
  app.get('/api/me', (c) => {
    const u = userOf(c);
    c.header('cache-control', 'no-store');
    return c.json({ user: u && { id: u.id, name: u.name, email: u.email }, google: ready(c), left: left(c) } satisfies Me);
  });

  app.get('/api/auth/google', (c) => {
    if (!ready(c)) return c.redirect('/?login=failed');
    const going = { state: secret(), nonce: secret(), proof: secret(), to: place(c.req.query('to')) }, at = base(c);
    setCookie(c, GOING, JSON.stringify(going), { path: BACK, httpOnly: true, sameSite: 'Lax', secure: at.startsWith('https:'), maxAge: 600 });
    return c.redirect(`${askAt()}?${new URLSearchParams({
      client_id: key('GOOGLE_CLIENT_ID'), redirect_uri: at + BACK, response_type: 'code', scope: 'openid email profile', prompt: 'select_account',
      state: going.state, nonce: going.nonce, code_challenge: createHash('sha256').update(going.proof).digest('base64url'), code_challenge_method: 'S256',
    })}`);
  });

  app.get(BACK, async (c) => {
    let going: { state: string; nonce: string; proof: string; to: string } | null = null;
    try { going = JSON.parse(getCookie(c, GOING) ?? 'null'); } catch { /* Not ours. */ }
    deleteCookie(c, GOING, { path: BACK });
    const to = place(going?.to), failed = (why: string) => { console.error('login:', why); return c.redirect(`/?login=failed${to}`); };
    if (!ready(c) || !going?.state || !same(going.state, c.req.query('state') ?? '')) return failed('it was not started in this browser, or took too long');
    // They changed their mind.
    if (c.req.query('error') === 'access_denied') return c.redirect(`/${to}`);
    const code = c.req.query('code');
    if (!code) return failed(`Google said ${(c.req.query('error') ?? 'nothing').slice(0, 60)}`);
    try {
      const at = base(c), res = await fetch(tokenAt(), { method: 'POST', signal: AbortSignal.timeout(10_000), body: new URLSearchParams({ grant_type: 'authorization_code', code, client_id: key('GOOGLE_CLIENT_ID'), client_secret: key('GOOGLE_CLIENT_SECRET'), redirect_uri: at + BACK, code_verifier: going.proof }) });
      if (!res.ok) return failed(`Google answered ${res.status}: ${String((await res.json().catch(() => null))?.error ?? '').slice(0, 60)}`);
      // It comes straight from Google over a safe connection, so its signature doesn't need checking. Who it is for does.
      const id = JSON.parse(Buffer.from(String((await res.json()).id_token).split('.')[1] ?? '', 'base64url').toString());
      if (!['https://accounts.google.com', 'accounts.google.com'].includes(id.iss) || id.aud !== key('GOOGLE_CLIENT_ID') || !(id.exp * 1000 > Date.now()) || !same(String(id.nonce), going.nonce) || typeof id.sub !== 'string' || !id.sub) return failed('the answer was not for us');
      // An address that Google has not checked could be anyone's.
      const email = id.email_verified === false ? '' : String(id.email ?? '').slice(0, 200), user = accounts().enter(id.sub, String(id.name || email.split('@')[0] || 'You').slice(0, 80), email);
      accounts().logout(getCookie(c, COOKIE));
      setCookie(c, COOKIE, accounts().login(user.id), { path: '/', httpOnly: true, sameSite: 'Lax', secure: at.startsWith('https:'), maxAge: STAY / 1000 });
      return c.redirect(`/${to}`);
    } catch (e) { return failed((e as Error).message); }
  });

  app.post('/api/me/logout', (c) => { accounts().logout(getCookie(c, COOKIE)); deleteCookie(c, COOKIE, { path: '/' }); return c.json({ ok: true }); });
  /** What this browser has goes into the account, and the whole list comes back. What the teacher learned before they logged in comes along. */
  app.post('/api/me/sync', bodyLimit({ maxSize: 2_000_000 }), async (c) => {
    const u = userOf(c), guest = guestOf(c);
    if (!u) return c.json({ error: 'Please log in again.' }, 401);
    const b = await c.req.json<any>().catch(() => null);
    if (guest) { memory().move(guest, u.student); accounts().moved(guest, u.student); }
    return c.json({ rows: accounts().sync(u.id, rowsIn(b?.rows)) });
  });
  app.delete('/api/me', (c) => {
    const u = userOf(c);
    if (!u) return c.json({ error: 'Please log in again.' }, 401);
    memory().forgetAll(u.student); forgetSessions(u.student); accounts().remove(u.id); deleteCookie(c, COOKIE, { path: '/' });
    return c.json({ ok: true });
  });
}
