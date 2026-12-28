import { useSyncExternalStore } from 'react';
import { MOST_ROWS, type Me, type Row } from '../../shared/account.ts';
import { clear, onChange, rows, take } from './shelf.ts';
import { fresh, student } from './student.ts';

/** Whose lessons this browser holds. They are never mixed with someone else's. */
const WHOSE = 'samjhao:account';
let me: Me = { user: null, google: false, left: null }, waiting: ReturnType<typeof setTimeout> | undefined, busy: Promise<void> | null = null, again = false;
const listeners = new Set<() => void>();
const set = (next: Me) => { me = next; listeners.forEach((f) => f()); };
/** They have had their free lessons, and have not logged in. */
export const mustEnter = () => !me.user && me.google && me.left === 0;
export const useAccount = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => me);

const whose = () => { try { return localStorage.getItem(WHOSE) ?? ''; } catch { return ''; } };
const send = (): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json', 'x-student': student() }, body: JSON.stringify({ rows: rows().slice(0, MOST_ROWS) }) });
/** Leaves nothing of an account behind in this browser. */
function empty() { clearTimeout(waiting); waiting = undefined; clear(); fresh(); try { localStorage.removeItem(WHOSE); } catch { /* Nothing was kept. */ } dispatchEvent(new Event('samjhao:facts')); }

async function once() {
  clearTimeout(waiting); waiting = undefined;
  const mine = me.user?.id, res = await fetch('/api/me/sync', send());
  if (res.status === 401) { empty(); set({ ...me, user: null }); return; }
  if (!res.ok) throw new Error('Your lessons could not be saved. Please try again.');
  const got = await res.json() as { rows: Row[] };
  // They may have logged out while this was on its way.
  if (me.user?.id === mine && whose() === mine) take(got.rows);
}
/** Brings this browser and the account up to date with each other. One at a time. */
function sync(): Promise<void> {
  if (busy) { again = true; return busy; }
  return (busy = (async () => { do { again = false; await once(); } while (again && me.user); })().finally(() => { busy = null; }));
}

/** Finds out who is logged in. Without an answer everything stays as it is. */
export async function load() {
  const res = await fetch('/api/me', { headers: { 'x-student': student() } }).catch(() => null), got = res?.ok ? await res.json().catch(() => null) as Me | null : null;
  if (!got) return;
  const user = got.user ?? null, was = whose();
  if (was && was !== user?.id) empty();
  if (user) try { localStorage.setItem(WHOSE, user.id); } catch { /* Blocked: nothing is kept here anyway. */ }
  set({ user, google: !!got.google, left: got.left ?? null });
  if (user) await sync().then(() => { if (!was) dispatchEvent(new Event('samjhao:facts')); }, (e) => console.warn(e));
}
export function start() {
  onChange(() => { if (!me.user) return; clearTimeout(waiting); waiting = setTimeout(() => { sync().catch((e) => console.warn(e)); }, 800); });
  const seen = () => { if (document.visibilityState === 'visible') void load(); };
  const left = () => { if (waiting && me.user) fetch('/api/me/sync', { ...send(), keepalive: true }).catch(() => {}); };
  document.addEventListener('visibilitychange', seen); addEventListener('pagehide', left);
  void load();
}

/** Google sends them back to `to`. */
export const enter = (to = location.hash) => { location.href = `/api/auth/google?to=${encodeURIComponent(to || '#/')}`; };
const done = async (path: string, method: string, why: string) => {
  if (!(await fetch(path, { method }).catch(() => null))?.ok) throw new Error(why);
  empty(); set({ ...me, user: null }); location.href = '/';
};
/** Everything is saved first, because this browser forgets it afterwards. */
export const leave = async () => { await sync(); if (me.user) await done('/api/me/logout', 'POST', 'You could not be logged out. Please try again.'); };
