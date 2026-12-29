import { Hono } from 'hono';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { accounts } from '../server/accounts.ts';

vi.mock('../server/env.ts', async (real) => ({ ...(await real() as object), env: (k: string) => ({ GOOGLE_CLIENT_ID: 'us', GOOGLE_CLIENT_SECRET: 'shh', ...(globalThis as any).ENV })[k] ?? '' }));
const { free, left, take, inviting } = await import('../server/free.ts');
const { login } = await import('../server/login.ts');
const CODE = 'aB3+dE6/gH9kL2mN5pQ8rS1tU4vW7xY0=';
const app = new Hono(); login(app); free(app);
let back = () => {};
app.post('/start', (c) => { const was = left(c); back = take(c); return c.json({ ok: was !== 0 }); });
app.get('/left', (c) => c.json({ left: left(c), inviting: inviting(c) }));
/** One browser at one address. */
const who = (id: string, address: string, cookie = '') => {
  const ask = (path: string, method = 'GET') => app.request(`http://localhost${path}`, { method, headers: { host: 'localhost', ...(id ? { 'x-student': id } : {}), cookie } }, { incoming: { headers: {}, socket: { remoteAddress: address } } });
  return { ask, /** Counts a lesson, and says whether it was one before they are asked to log in. */
  start: async () => (await (await ask('/start', 'POST')).json()).ok as boolean, left: async () => (await (await ask('/left')).json()).left as number | null };
};
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let n = 0;
const guest = (address = `a${++n}`) => who(id(++n), address);
beforeEach(() => { (globalThis as any).ENV = { SAMJHAO_FREE_LESSONS: '1' }; });

describe('free lessons', () => {
  it('gives a guest one, then asks them to log in', async () => {
    const a = guest();
    expect(await a.left()).toBe(1); expect(await a.start()).toBe(true); expect(await a.left()).toBe(0); expect(await a.start()).toBe(false);
    expect(await (await a.ask('/api/me')).json()).toEqual({ user: null, google: true, left: 0 });
    expect(await guest().start()).toBe(true);
  });
  it('counts nothing more once they are asked, so giving back a later one changes nothing', async () => {
    const a = guest(); await a.start(); await a.start(); back(); expect(await a.left()).toBe(0);
  });
  it('gives it back when the lesson could not be made', async () => {
    const a = guest(); await a.start(); back();
    expect(await a.left()).toBe(1); expect(await a.start()).toBe(true);
  });
  it('never asks someone who logged in, and invites only guests', async () => {
    const u = accounts().enter('g-free', 'Asha', ''), a = who(id(++n), 'here', `samjhao-login=${accounts().login(u.id)}`);
    for (let i = 0; i < 9; i++) expect(await a.start()).toBe(true);
    expect(await (await a.ask('/left')).json()).toEqual({ left: null, inviting: false });
    expect(await (await guest().ask('/left')).json()).toEqual({ left: 1, inviting: true });
  });
  it('lets five people share an address, and asks someone who keeps coming as new', async () => {
    for (let i = 0; i < 5; i++) expect(await guest('college').start()).toBe(true);
    expect(await guest('college').start()).toBe(false); expect(await guest('home').start()).toBe(true);
  });
  it('counts a browser that names nobody by its address', async () => {
    const a = who('', 'curl'); expect(await a.start()).toBe(true); expect(await a.start()).toBe(false);
  });
  it('asks nobody when no number is set, or when there is no way to log in', async () => {
    (globalThis as any).ENV = {}; const a = guest(); for (let i = 0; i < 3; i++) expect(await a.start()).toBe(true); expect(await a.left()).toBeNull();
    (globalThis as any).ENV = { SAMJHAO_FREE_LESSONS: '1', GOOGLE_CLIENT_ID: '' }; expect(await a.left()).toBeNull();
  });
  it('is lifted by the private link, even when the link lost its "+", and by no other', async () => {
    (globalThis as any).ENV = { SAMJHAO_FREE_LESSONS: '1', SAMJHAO_PASS: CODE };
    const cookie = async (code: string) => (await app.request(`http://localhost/api/pass?code=${code}`)).headers.get('set-cookie');
    const got = await cookie(CODE); expect(got).toMatch(/HttpOnly/i); expect(got).not.toContain(CODE.slice(0, 8)); expect(await cookie(encodeURIComponent(CODE))).toBe(got);
    const judge = who(id(++n), 'judge', got!.split(';')[0]); for (let i = 0; i < 7; i++) expect(await judge.start()).toBe(true);
    expect(await cookie('wrong')).toBeNull(); expect(await cookie('')).toBeNull();
    const fake = who(id(++n), 'fake', 'samjhao-pass=x'); await fake.start(); expect(await fake.start()).toBe(false);
    // Too short to be a secret, so it is not one.
    (globalThis as any).ENV = { SAMJHAO_FREE_LESSONS: '1', SAMJHAO_PASS: 'judge' }; expect(await cookie('judge')).toBeNull();
  });
});
