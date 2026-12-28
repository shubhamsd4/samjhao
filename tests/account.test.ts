import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { Accounts, STAY, accounts } from '../server/accounts.ts';
import { Memory, memory } from '../server/memory.ts';
import type { Shelved } from '../src/lib/shelf.ts';

class Store { getItem(k: string) { return (this as any)[k] ?? null; } setItem(k: string, v: string) { (this as any)[k] = v; } removeItem(k: string) { delete (this as any)[k]; } }
vi.mock('../server/env.ts', async (real) => ({ ...(await real() as object), env: (k: string) => ({ GOOGLE_CLIENT_ID: 'us', GOOGLE_CLIENT_SECRET: 'shh', ...(globalThis as any).ENV })[k] ?? '' }));
const { login, guestOf, userOf } = await import('../server/login.ts');
beforeEach(() => { (globalThis as any).ENV = {}; vi.unstubAllGlobals(); });

describe('accounts', () => {
  it('knows someone again, and forgets a login that ended or is too old', () => {
    const a = new Accounts(':memory:'), u = a.enter('g1', 'Asha', 'a@x.in'), key = a.login(u.id);
    expect(a.enter('g1', 'Asha R', 'a@x.in')).toMatchObject({ id: u.id, student: u.student, name: 'Asha R' }); expect(a.enter('g2', 'B', '').id).not.toBe(u.id);
    expect(a.who(key)?.id).toBe(u.id); expect(a.who(key, Date.now() + STAY + 1)).toBeNull(); expect(a.who('else')).toBeNull(); expect(a.who(undefined)).toBeNull();
    a.logout(key); expect(a.who(key)).toBeNull();
  });
  it('keeps the newest change to each lesson, and never shows one person another’s', () => {
    const a = new Accounts(':memory:'), u = a.enter('g1', 'A', '').id, v = a.enter('g2', 'B', '').id;
    a.sync(u, [{ id: 'l', changed: 5, entry: { title: 'new' } }]); a.sync(u, [{ id: 'l', changed: 4, entry: { title: 'old' } }]);
    expect(a.sync(u, [])).toEqual([{ id: 'l', changed: 5, entry: { title: 'new' } }]); expect(a.sync(v, [])).toEqual([]);
    expect(a.sync(u, [{ id: 'l', changed: 6, entry: null }])).toEqual([{ id: 'l', changed: 6, entry: null }]);
    a.sync(u, [{ id: 'm', changed: Date.now() * 2, entry: {} }]); expect(a.sync(u, [])[0].changed).toBeLessThanOrEqual(Date.now());
  });
});

describe('what the teacher knows, after logging in', () => {
  it('comes along once, and nothing is left behind', () => {
    const m = new Memory(':memory:');
    m.save('to', { type: 'interest', fact: 'Enjoys cricket.', quote: 'q' }); m.setProfile('to', 'old'); m.went('to', { lesson: 'l', step: 's', title: 't', idea: 'i', outcome: 'missed' });
    m.save('from', { type: 'interest', fact: 'Enjoys cricket', quote: 'q' }); m.save('from', { type: 'life', fact: 'Has a dog.', quote: 'dog' }); m.heard('from', 'l', 'hello', '');
    m.move('from', 'to'); m.move('from', 'to'); m.move('nobody', 'to'); m.move('to', 'to');
    expect(m.facts('to').filter((f) => f.type === 'life')).toHaveLength(1); expect(m.facts('to')).toHaveLength(2); expect(m.facts('from')).toEqual([]);
    expect(m.profile('to')).toBe(''); expect(m.unread('to')).toHaveLength(1); expect(m.unread('from')).toEqual([]); expect(m.record('to')).toHaveLength(1);
  });
});

describe('logging in with Google', () => {
  const app = new Hono(); login(app); app.get('/who', (c) => c.json({ user: userOf(c)?.student ?? null, guest: guestOf(c) }));
  const at = (path: string, cookie = '', more: RequestInit = {}) => app.request(`http://localhost:3270${path}`, { ...more, headers: { host: 'localhost:3270', cookie, ...more.headers } });
  const cookies = (r: Response) => r.headers.getSetCookie().map((x) => x.split(';')[0]).join('; ');
  const go = async (claims: object = {}, to = '#/you') => {
    const a = await at(`/api/auth/google?to=${encodeURIComponent(to)}`), q = new URL(a.headers.get('location')!).searchParams;
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ id_token: `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'us', exp: Date.now() / 1000 + 60, nonce: q.get('nonce'), sub: '42', name: 'Asha', email: 'a@x.in', ...claims })).toString('base64url')}.x` })));
    return { q, going: cookies(a), back: (state = q.get('state')!, cookie = cookies(a)) => at(`${'/api/auth/google/back'}?code=c&state=${state}`, cookie) };
  };
  it('lets the right person in, and back to where they were', async () => {
    const g = await go(), r = await g.back();
    expect(g.q.get('redirect_uri')).toBe('http://localhost:3270/api/auth/google/back'); expect(r.headers.get('location')).toBe('/#/you');
    const set = r.headers.getSetCookie().find((x) => x.startsWith('samjhao-login='))!; expect(set).toMatch(/HttpOnly/); expect(set).toMatch(/SameSite=Lax/);
    const me = await (await at('/api/me', cookies(r))).json(); expect(me).toEqual({ google: true, left: null, user: { id: expect.any(String), name: 'Asha', email: 'a@x.in' } });
    expect((await (await at('/who', cookies(r), { headers: { 'x-student': 'some-guest-0123456789' } })).json()).user).toMatch(/^account-/);
    await at('/api/me/logout', cookies(r), { method: 'POST' }); expect((await (await at('/api/me', cookies(r))).json()).user).toBeNull();
  });
  it.each([['for another app', { aud: 'them' }], ['too old', { exp: 1 }], ['from someone else', { iss: 'https://evil.example' }], ['not asked for here', { nonce: 'x' }], ['without a person', { sub: undefined }]])('refuses an answer %s', async (_, claims) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await (await go(claims)).back(); expect(r.headers.get('location')).toBe('/?login=failed#/you'); expect(cookies(r)).not.toMatch(/samjhao-login=\w/);
  });
  it('refuses one that was started in another browser', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const g = await go(); expect((await g.back('other')).headers.get('location')).toMatch(/failed/); expect((await g.back(undefined, '')).headers.get('location')).toMatch(/failed/); expect(fetch).not.toHaveBeenCalled();
  });
  it('never sends anyone to another site', async () => { expect((await (await go({}, '//evil.example')).back()).headers.get('location')).toBe('/#/'); expect((await (await go({}, '#/lesson/../x')).back()).headers.get('location')).toBe('/#/'); });
  it('is off away from this computer until the address is set', async () => {
    const far = async () => (await app.request('http://evil.example/api/me', { headers: { host: 'evil.example' } })).json();
    expect((await far()).google).toBe(false); (globalThis as any).ENV = { SAMJHAO_URL: 'https://samjhao.example/' }; expect((await far()).google).toBe(true);
    const a = await app.request('http://evil.example/api/auth/google'); expect(new URL(a.headers.get('location')!).searchParams.get('redirect_uri')).toBe('https://samjhao.example/api/auth/google/back'); expect(a.headers.getSetCookie()[0]).toMatch(/Secure/);
  });
  it('does not let a browser say it is an account', async () => {
    const u = accounts().enter('99', 'B', ''); expect(await (await at('/who', '', { headers: { 'x-student': u.student } })).json()).toEqual({ user: null, guest: null });
  });
  it('needs a login to sync or delete, and deleting leaves nothing', async () => {
    expect((await at('/api/me/sync', '', { method: 'POST', body: '{}' })).status).toBe(401); expect((await at('/api/me', '', { method: 'DELETE' })).status).toBe(401);
    const r = await (await go({ sub: '77' })).back(), c = cookies(r), who = (await (await at('/who', c)).json()).user;
    memory().save('a-guest-0123456789abc', { type: 'life', fact: 'Has a dog.', quote: 'dog' });
    const s = await at('/api/me/sync', c, { method: 'POST', headers: { 'x-student': 'a-guest-0123456789abc' }, body: JSON.stringify({ rows: [{ id: 'l1', changed: 1, entry: { title: 'T' } }, { id: '../x', changed: 1, entry: {} }, null] }) });
    expect((await s.json()).rows.map((x: any) => x.id)).toEqual(['l1']); expect(memory().facts(who)).toHaveLength(1);
    await at('/api/me', c, { method: 'DELETE' }); expect(memory().facts(who)).toEqual([]); expect((await (await at('/api/me', c)).json()).user).toBeNull();
  });
});

describe('the list on two devices', () => {
  it('takes the newer of each, with the place, and keeps what was removed off', async () => {
    const { clear, lessons, placeOf, remove, rename, rows, take } = await import('../src/lib/shelf.ts');
    const x = (id: string, changed: number, more = {}) => ({ id, changed, entry: { id, title: id, kind: 'topic', n: 1, of: 3, at: 1, done: false, marks: {}, ...more } as Partial<Shelved> as any });
    (globalThis as any).localStorage = new Store();
    take([x('a', 5, { place: 2 }), x('b', 6)]); expect(lessons().map((l) => l.id).sort()).toEqual(['a', 'b']); expect(placeOf('a')).toBe(2);
    rename('a', 'Mine'); take([x('a', 7)]); expect(lessons().find((l) => l.id === 'a')?.name).toBe('Mine');
    remove('b'); take([x('b', 7)]); expect(lessons().map((l) => l.id)).toEqual(['a']); expect(rows().find((r) => r.id === 'b')?.entry).toBeNull();
    take([{ id: 'a', changed: Date.now() + 5, entry: null }]); expect(lessons()).toEqual([]); expect(placeOf('a')).toBe(0);
    clear(); expect(rows()).toEqual([]);
  });
});
