import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Hono } from 'hono';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Dash, Person, Taken } from '../shared/dash.ts';

const { dir } = vi.hoisted(() => { const dir = `${process.env.TMPDIR ?? '/tmp'}/samjhao-dash-${process.pid}`; process.env.SAMJHAO_DATA = dir; process.env.SAMJHAO_LEDGER = `${dir}/spend.jsonl`; return { dir }; });
vi.mock('../server/env.ts', async (real) => ({ ...(await real() as object), env: (k: string) => ({ GOOGLE_CLIENT_ID: 'us', GOOGLE_CLIENT_SECRET: 'shh', ...(globalThis as any).ENV })[k] ?? '' }));
const { accounts, keyOf } = await import('../server/accounts.ts');
const { memory } = await import('../server/memory.ts');
const { login } = await import('../server/login.ts');
const { conversation, minutesOf, owner, talk } = await import('../server/owner.ts');
const { again, dayOf, inWay, retention, studied } = await import('../src/lib/dash.ts');

const app = new Hono(); login(app); owner(app); app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404));
const get = (url: string, cookie = '') => app.request(`http://localhost${url}`, { headers: { host: 'localhost', cookie } });
const cookie = (id: string) => `samjhao-login=${accounts().login(id)}`;
const me = accounts().enter('g-me', 'The Owner', 'Owner@Example.com'), asha = accounts().enter('g-asha', 'Asha Rao', 'asha@example.com'), dad = accounts().enter('g-dad', 'Dad', 'dad@example.com');
const GUEST = 'guest-0000-0000-0001', OLD = 'guest-0000-0000-0002', NOW = Date.now(), MIN = 60_000;
const at = (ago: number) => new Date(NOW - ago * MIN).toISOString();
const line = (file: string, x: object) => fs.appendFileSync(path.join(dir, file), JSON.stringify(x) + '\n');
const lesson = (id: string, more: object = {}) => fs.writeFileSync(path.join(dir, 'lessons', `${id}.json`), JSON.stringify({ id, title: `About ${id}`, kind: 'topic', lang: 'en', teacher: 'meera', sources: [], keyterms: [], steps: [{ id: 'a', idea: 'One', state: 'full' }, { id: 'x', idea: 'Gone', state: 'dropped' }, { id: 'b', idea: 'Two', state: 'slide' }, { id: 'c', idea: 'Three', state: 'planned' }], ...more }));
const went = (who: string, id: string, step: string, outcome: any) => memory().went(who, { lesson: id, step, title: id, idea: step, outcome });

fs.mkdirSync(path.join(dir, 'lessons'), { recursive: true });
for (const id of ['asha-one', 'asha-two', 'guest-one', 'owner-one', 'dads-one', 'lost-one', 'self-one']) lesson(id, id === 'self-one' ? { self: true, steps: [], kind: 'video', sources: [{ id: 's1', kind: 'video', name: 'A film' }] } : {});
accounts().visit('asha-one', asha.student, NOW - 50 * MIN); accounts().visit('asha-two', OLD, NOW - 40 * MIN); accounts().moved(OLD, asha.student);
accounts().visit('guest-one', GUEST, NOW - 30 * MIN); accounts().visit('owner-one', me.student); accounts().visit('dads-one', dad.student); accounts().visit('self-one', GUEST, NOW - 20 * MIN);
for (const t of [50, 49, 48, 20, 19]) line('turns.jsonl', { at: at(t), lesson: 'asha-one', heard: t === 48 ? 'why is that' : `word ${t}`, did: 'answered: Because.' });
line('turns.jsonl', { at: at(30), lesson: 'guest-one', heard: 'secret words', did: 'answering' });
went(asha.student, 'asha-one', 'a', 'first'); went(asha.student, 'asha-one', 'c', 'second');
const day = new Date(NOW + 5.5 * 3_600_000).toISOString().slice(0, 10), mark = (s: string) => createHash('sha256').update(`${day}|visitor|${s}`).digest('hex').slice(0, 12);
for (const [s, usd] of [[asha.student, 0.5], [OLD, 0.25], [GUEST, 0.1]] as const) line('spend.jsonl', { at: new Date(NOW).toISOString(), what: 'x', usd, who: [mark(s), 'an-address'] });
line('trace.jsonl', { at: at(49.5), lesson: 'asha-one', who: 'fast', what: 'haiku: words', ms: 1100 });
beforeEach(() => { (globalThis as any).ENV = { SAMJHAO_OWNER: 'owner@example.com, second@example.com', SAMJHAO_LEAVE_OUT: 'dad@example.com' }; });
afterAll(() => { if (dir.startsWith(os.tmpdir()) || dir.startsWith(process.env.TMPDIR ?? '/tmp')) fs.rmSync(dir, { recursive: true, force: true }); });

describe('who may see the owner’s page', () => {
  const urls = ['/api/owner/dash', '/api/owner/said/guest-one', '/api/owner/other'];
  it('is not there for a guest, for someone else who is logged in, or for a wrong cookie', async () => {
    for (const url of urls) for (const c of ['', cookie(asha.id), cookie(dad.id), 'samjhao-login=owner@example.com']) {
      const r = await get(url, c), text = await r.text();
      expect(r.status).toBe(404); expect(JSON.parse(text)).toEqual({ error: 'Not found.' });
    }
  });
  it('is off for everyone until the owner is set', async () => {
    for (const set of [{}, { SAMJHAO_OWNER: '' }, { SAMJHAO_OWNER: ' , ' }]) { (globalThis as any).ENV = set; expect((await get(urls[0], cookie(me.id))).status).toBe(404); }
    const nobody = accounts().enter('g-none', 'No email', ''); expect((await get(urls[0], cookie(nobody.id))).status).toBe(404); accounts().remove(nobody.id);
  });
  it('opens for the owner, is never stored, and never holds what would let someone in as a learner', async () => {
    const r = await get(urls[0], cookie(me.id)), text = await r.text();
    expect(r.status).toBe(200); expect(r.headers.get('cache-control')).toBe('no-store');
    for (const s of [asha.student, asha.id, GUEST, OLD, me.student]) expect(text).not.toContain(s);
    expect(text).not.toContain('secret words');
    expect((await (await get(urls[1], cookie(me.id))).json()).said[0]).toMatchObject({ who: 'them', text: 'secret words' });
  });
  it('does not take an address that Google has not checked', async () => {
    const a = await get('/api/auth/google?to=%23%2Fdashboard'), q = new URL(a.headers.get('location')!).searchParams, going = a.headers.getSetCookie()[0].split(';')[0];
    vi.stubGlobal('fetch', async () => Response.json({ id_token: `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'us', exp: NOW / 1000 + 600, nonce: q.get('nonce'), sub: 'thief', name: 'T', email: 'owner@example.com', email_verified: false })).toString('base64url')}.x` }));
    const r = await get(`/api/auth/google/back?code=c&state=${q.get('state')}`, going); vi.unstubAllGlobals();
    expect(r.headers.get('location')).toBe('/#/dashboard');
    expect((await get(urls[0], r.headers.getSetCookie().find((x) => x.startsWith('samjhao-login='))!.split(';')[0])).status).toBe(404);
  });
});

describe('the numbers', () => {
  const read = async () => (await (await get('/api/owner/dash', cookie(me.id))).json()) as Dash;
  it('leaves out the owner and family, and keeps everyone else', async () => {
    const d = await read(), ids = d.lessons.map((l) => l.id).sort();
    expect(ids).toEqual(['asha-one', 'asha-two', 'guest-one', 'lost-one', 'self-one']);
    expect(d.people.filter((p) => p.name).map((p) => p.name)).not.toContain('Dad'); expect(d.people.map((p) => p.email)).not.toContain('Owner@Example.com');
    (globalThis as any).ENV.SAMJHAO_LEAVE_OUT = 'guest-one'; const less = await read();
    expect(less.lessons.map((l) => l.id)).not.toContain('self-one'); expect(less.lessons.map((l) => l.id)).toContain('dads-one');
  });
  it('knows whose each lesson was, also from before they logged in', async () => {
    const d = await read(), p = d.people.find((x) => x.name === 'Asha Rao')!, who = (id: string) => d.lessons.find((l) => l.id === id)!.who;
    expect(who('asha-one')).toBe(p.id); expect(who('asha-two')).toBe(p.id); expect(p.usd).toBeCloseTo(0.75); expect(p.id).toBe(keyOf(asha.student).slice(0, 40));
    const g = d.people.find((x) => x.id === who('guest-one'))!; expect(g).toMatchObject({ name: null, signed: null, known: true }); expect(g.usd).toBeCloseTo(0.1);
    expect(d.people.find((x) => x.id === who('lost-one'))).toMatchObject({ known: false, usd: null });
  });
  it('does not give an older lesson to someone who only opened a link to it', async () => {
    lesson('old-one'); went(asha.student, 'old-one', 'a', 'first'); accounts().here('old-one', GUEST, { done: true });
    const d = await read(); expect(d.people.find((p) => p.id === d.lessons.find((l) => l.id === 'old-one')!.who)!.name).toBe('Asha Rao');
    fs.rmSync(path.join(dir, 'lessons', 'old-one.json'));
  });
  it('shows how a lesson went', async () => {
    const d = await read(), l = (id: string) => d.lessons.find((x) => x.id === id)!;
    expect(l('asha-one').ideas.map((i) => i.how)).toEqual(['first', 'asked', 'second']); expect(l('asha-one')).toMatchObject({ spoke: 5, end: 'end' }); expect(l('asha-one').minutes).toBeCloseTo(3);
    expect(l('guest-one')).toMatchObject({ end: 'cut', spoke: 1 }); expect(l('asha-two')).toMatchObject({ end: 'none', minutes: 0 }); expect(l('self-one').title).toBe('A film'); expect(d.reply).toBe(1100);
  });
  it('counts only time that was spent in a lesson, by the one whose it is', async () => {
    for (let s = 0; s <= 120; s += 15) accounts().here('self-one', GUEST, { n: 2, of: 9 }, NOW + s * 1000);
    accounts().here('self-one', GUEST, { n: 3 }, NOW + 9_000_000); accounts().here('self-one', asha.student, { n: 9, of: 9, done: true }, NOW + 9_005_000);
    const l = (await read()).lessons.find((x) => x.id === 'self-one')!;
    expect(l.minutes).toBeCloseTo(2.5); expect(l).toMatchObject({ n: 3, of: 9, end: 'part' });
    accounts().here('self-one', GUEST, { done: true }, NOW + 9_006_000); expect((await read()).lessons.find((x) => x.id === 'self-one')!.end).toBe('end');
  });
  it('counts what happened in Study with me, and who let the teacher take over', async () => {
    lesson('self-two', { self: true, steps: [], kind: 'pdf', sources: [{ id: 's1', kind: 'pdf', name: 'A book' }] }); accounts().visit('self-two', asha.student, NOW - 10 * MIN); accounts().here('self-two', asha.student, { n: 4, of: 8 }, NOW - 9 * MIN);
    line('turns.jsonl', { at: at(9), lesson: 'self-two', heard: 'what is this', did: 'answered: A cell.' });
    for (const did of ['stuck', 'yes', 'fast', 'quiz', 'cards', 'translate']) line('turns.jsonl', { at: at(8), lesson: 'self-two', heard: '(study)', did });
    const find = async () => (await read()).lessons, l = (await find()).find((x) => x.id === 'self-two')!;
    expect(l).toMatchObject({ spoke: 1, end: 'part', n: 4, of: 8, study: { offered: 2, took: 1, quizzes: 1, cards: 1, translated: 1 } });
    line('turns.jsonl', { at: at(7), lesson: 'self-two', heard: '(study)', did: 'teach' }); const all = await find(), study = all.filter((x) => inWay(x, 'study'));
    expect(all.find((x) => x.id === 'self-two')!.end).toBe('taught'); expect(all.find((x) => x.id === 'asha-one')!.study).toBeUndefined();
    expect(study.map((x) => x.id).sort()).toEqual(['self-one', 'self-two']); expect(all.filter((x) => inWay(x, 'teach')).length + study.length).toBe(all.length);
    expect(studied([l])).toEqual({ far: 0.5, known: 1, asked: 1, questions: 1, offered: 2, took: 1 }); expect(studied([])).toMatchObject({ far: null, offered: 0 });
    fs.rmSync(path.join(dir, 'lessons', 'self-two.json'));
  });
  it('forgets whose lessons they were when an account is deleted', () => {
    const x = accounts().enter('g-x', 'X', 'x@example.com'); accounts().visit('x-one', x.student); accounts().remove(x.id);
    expect(accounts().all().visits.map((v) => v.lesson)).not.toContain('x-one');
  });
});

describe('what was said', () => {
  const t = (heard: string, did: string, s = 0) => ({ at: s * 1000, lesson: 'l', heard, did });
  it('shows each thing once, and nothing that was not said to the teacher', () => {
    const all = [t('(look)', 'teach'), t('hello', 'answer to quiz'), t('hello', 'answering', 1), t('hello', 'answered: Hi there: ok', 3), t('its own words', 'taken for its own voice'), t('a call', 'not meant for the teacher'), t('(silence)', 'Still there?'), t('(camera)', 'yes tired, go: Shall we stop?'), t('next', 'next'), t('hello', 'failed', 99)];
    expect(talk(all)).toHaveLength(5);
    expect(conversation(all).map((x) => [x.who, x.text])).toEqual([['them', 'hello'], ['teacher', 'Hi there: ok'], ['teacher', 'Still there?'], ['teacher', 'Shall we stop?'], ['them', 'next'], ['note', 'Moved on to the next idea'], ['them', 'hello'], ['note', 'The reply failed']]);
  });
  it('says in words what happened in Study with me', () => { expect(conversation([t('(study)', 'stuck'), t('(study)', 'yes'), t('(study)', 'nonsense'), t('(study)', 'teach')]).map((x) => [x.who, x.text])).toEqual([['note', 'The teacher offered to explain a line'], ['note', 'They said yes'], ['note', 'Let the teacher take over']]); });
  it('leaves out the time they were away', () => { expect(minutesOf([0, 60_000, 120_000, 3_600_000, 3_660_000])).toBe(3); expect(minutesOf([])).toBe(0); });
});

describe('coming back', () => {
  const DAY = 86_400_000, noon = (d: number) => new Date(2026, 11, d, 12).getTime(), now = noon(30); // Wed 30 Dec
  const p = (id: string, known = true): Person => ({ id, name: id, email: '', signed: 1, known, usd: 0 }), l = (who: string, d: number, plus = 0) => ({ id: `${who}${d}${plus}`, who, at: noon(d) + plus, last: noon(d) + plus + 60_000 }) as Taken;
  it('counts a return on that day or later, and leaves out days that are not over', () => {
    const k = retention([p('a'), p('b'), p('c'), p('d', false)], [l('a', 27), l('a', 29), l('b', 27), l('c', 28), l('c', 28, 3_600_000), l('d', 26)], 'day', now);
    expect(k.rows.map((r) => [r.name, r.size])).toEqual([['Sat 26 Dec', 1], ['Sun 27 Dec', 2], ['Mon 28 Dec', 1]]);
    expect(k.rows[0].cells.slice(0, 6).map((c) => c.kind)).toEqual(['share', 'unknown', 'unknown', 'unknown', 'unknown', 'later']);
    expect(k.rows[1].cells.slice(0, 5).map((c) => (c.kind === 'share' ? c.share : c.kind))).toEqual([1, 0.5, 0.5, 'now', 'later']);
    expect(k.average[1]).toMatchObject({ n: 1, of: 3 }); expect(k).toMatchObject({ ready: null, sameDay: 1, unknown: 1 });
  });
  it('says when the first number is ready', () => {
    expect(retention([p('a')], [l('a', 30)], 'day', now).ready).toBe('Fri 1 Jan'); expect(retention([p('a')], [l('a', 27)], 'week', now).ready).toBe('Mon 4 Jan');
    expect(retention([], [], 'day', now).rows).toEqual([]); expect(retention([p('a', false)], [l('a', 30)], 'day', now).ready).toBeNull();
  });
  it('starts weeks on Monday', () => { expect(retention([p('a'), p('b')], [l('a', 27), l('b', 28)], 'week', now).rows.map((r) => r.name)).toEqual(['21 Dec', '28 Dec']); });
  it('knows another visit from the same one', () => { expect(again([l('a', 27), l('a', 27, 120_000)])).toEqual({ same: false, days: 0 }); expect(again([l('a', 27), l('a', 29)])).toEqual({ same: false, days: 2 }); expect(dayOf(noon(28)) - dayOf(noon(27) + DAY / 2 - 1)).toBe(1); });
});
