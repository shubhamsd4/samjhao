/** Someone who has not logged in gets a few whole lessons to see what it is like. After that they are asked to log in, and can carry on without. */
import { timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Context, Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { accounts, keyOf } from './accounts.ts';
import { addressOf } from './address.ts';
import { env } from './env.ts';
import { guestOf, ready, userOf } from './login.ts';

const PASS = 'samjhao-pass', DAY = 86_400_000;
/** Many people can share one address, such as a college, but someone who keeps clearing their browser is asked too. */
const SHARED = 5;

/** Links lose characters like "+" on the way, so only letters and numbers count. */
const plain = (s: string) => s.replace(/[^A-Za-z0-9]/g, '');
const pass = () => { const p = plain(env('SAMJHAO_PASS')); return p.length >= 16 ? keyOf(p) : ''; };
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const passed = (c: Context) => { const p = pass(); return !!p && same(getCookie(c, PASS) ?? '', p); };

/** How many lessons a guest gets before they are asked to log in, or null when this person is never asked. */
function most(c: Context): number | null {
  const n = Number(env('SAMJHAO_FREE_LESSONS') || NaN);
  return !Number.isFinite(n) || !ready(c) || userOf(c) || passed(c) ? null : n;
}
/** Only fingerprints are kept, and the one of the address is another every day. */
function whoIs(c: Context, now: number) {
  const at = keyOf(`${Math.floor(now / DAY)}|${addressOf((c.env as { incoming?: IncomingMessage } | undefined)?.incoming) ?? ''}`), g = guestOf(c);
  return { guest: g ? keyOf(g) : at, at };
}

/** Lessons that are left before they are asked. Null means they never are. Nobody is refused. */
export function left(c: Context, now = Date.now()): number | null {
  const n = most(c);
  if (n === null) return null;
  const { guest, at } = whoIs(c, now), used = accounts().used(guest, at, now - DAY);
  return Math.max(0, Math.min(n - used.guest, n * SHARED - used.address));
}
/** Counts one lesson. What comes back undoes it, for a lesson that could not be made. */
export function take(c: Context, now = Date.now()): () => void {
  const l = left(c, now);
  if (!l) return () => {};
  const { guest, at } = whoIs(c, now), id = accounts().use(guest, at, now);
  return () => accounts().unuse(id);
}
/** Whether to invite them to log in when the lesson ends. */
export const inviting = (c: Context) => most(c) !== null;

/** A private link for people who should see everything without logging in, such as judges. */
export function free(app: Hono) {
  app.get('/api/pass', (c) => {
    const p = pass();
    if (p && same(keyOf(plain(c.req.query('code') ?? '')), p)) setCookie(c, PASS, p, { path: '/', httpOnly: true, sameSite: 'Lax', secure: !!process.env.RENDER, maxAge: 30 * 86_400 });
    return c.redirect('/');
  });
}
