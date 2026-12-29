import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, env } from './env.ts';

// One ledger for the app and the evals, so the limit covers everything that spends money.
const LEDGER = process.env.SAMJHAO_LEDGER || path.join(ROOT, '.data', 'spend.jsonl');
fs.mkdirSync(path.dirname(LEDGER), { recursive: true });
const RUPEES_PER_DOLLAR = 85;
export const LIMIT = Number(env('SAMJHAO_BUDGET_USD') || 150);
/** For when anyone can open the app: the most that is spent in one day, by everyone together and by one visitor. No limit unless it is set. */
const DAY = Number(env('SAMJHAO_DAY_USD') || Infinity), VISITOR = Number(env('SAMJHAO_VISITOR_USD') || Infinity);
/** Several people can be behind one address, such as an office, so an address may spend more than one visitor. */
const ADDRESS = VISITOR * 3;
/** The day in India, where most learners are. */
const today = (at = Date.now()) => new Date(at + 5.5 * 3_600_000).toISOString().slice(0, 10);

interface Payer { visitor?: string; address?: string }
const paying = new AsyncLocalStorage<Payer>();
/** Everything `f` starts is counted for this visitor and this address. */
export const payFor = <T>(who: Payer, f: () => T): T => paying.run(who, f);
export const payer = (): Payer | undefined => paying.getStore();
/** Written instead of the visitor and the address. It is another one every day, so nobody can be followed by it. */
const mark = (kind: string, x: string, day = today()) => createHash('sha256').update(`${day}|${kind}|${x}`).digest('hex').slice(0, 12);
const marks = (p?: Payer) => [...(p?.visitor ? [mark('visitor', p.visitor)] : []), ...(p?.address ? [mark('address', p.address)] : [])];

export class BudgetError extends Error {
  constructor(message = `The $${LIMIT} spending limit is used up. Raise SAMJHAO_BUDGET_USD in .env.local to carry on.`) { super(message); this.name = 'BudgetError'; }
}

let offset = 0, total = 0;
/** What was spent on the newest day, together and by each mark. */
let day = '', dayTotal = 0, by = new Map<string, number>();
function count(row: { at: string; usd: number; who?: string[] }) {
  total += row.usd;
  const d = today(Date.parse(row.at));
  if (d > day) { day = d; dayTotal = 0; by = new Map(); }
  if (d !== day) return;
  dayTotal += row.usd;
  for (const w of row.who ?? []) by.set(w, (by.get(w) ?? 0) + row.usd);
}
/** Reads only what was added since last time, so other processes' spending is counted too. */
export function spent(): number {
  if (!fs.existsSync(LEDGER)) return 0;
  const size = fs.statSync(LEDGER).size;
  if (size > offset) {
    const fd = fs.openSync(LEDGER, 'r');
    const buf = Buffer.alloc(size - offset);
    fs.readSync(fd, buf, 0, buf.length, offset);
    fs.closeSync(fd);
    const end = buf.lastIndexOf(10) + 1;
    for (const row of buf.subarray(0, end).toString().split('\n')) if (row) count(JSON.parse(row));
    offset += end;
  }
  return total;
}

/** Call before anything paid. `reserve` is the most the call could cost, in dollars. */
export function guard(reserve = 0.01) {
  if (spent() + reserve > LIMIT) throw new BudgetError(DAY < Infinity ? 'Samjhao has no free lessons left right now.' : undefined);
  if (day !== today()) return; // nothing was spent yet today
  if (dayTotal + reserve > DAY) throw new BudgetError('Today’s free lessons are used up. Please come back tomorrow.');
  const p = payer(), used = (kind: 'visitor' | 'address') => (p?.[kind] ? by.get(mark(kind, p[kind]!)) ?? 0 : 0);
  if (used('visitor') + reserve > VISITOR || used('address') + reserve > ADDRESS) throw new BudgetError('You have used your free lessons for today. Please come back tomorrow.');
}

/** `SPEND_BY` names who is spending, because several copies share this ledger. */
export function record(what: string, cost: { usd?: number; inr?: number }, from = payer()) {
  const who = marks(from);
  const usd = (cost.usd ?? 0) + (cost.inr ?? 0) / RUPEES_PER_DOLLAR;
  fs.appendFileSync(LEDGER, JSON.stringify({ at: new Date().toISOString(), what, usd: +usd.toFixed(6), ...(process.env.SPEND_BY ? { by: process.env.SPEND_BY } : {}), ...(who.length ? { who } : {}) }) + '\n');
}

export function breakdown(): Record<string, number> {
  const by: Record<string, number> = {};
  if (fs.existsSync(LEDGER)) for (const row of fs.readFileSync(LEDGER, 'utf8').split('\n')) if (row) { const r = JSON.parse(row); by[r.what] = (by[r.what] ?? 0) + r.usd; }
  return by;
}
/** What each of these people cost. Their marks are another one every day, so every day of the ledger is looked at. Someone without any mark is not in it. */
export async function spentBy(students: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>(), days = new Map<string, Map<string, string>>();
  for (const row of (await fs.promises.readFile(LEDGER, 'utf8').catch(() => '')).split('\n')) {
    let r: { at: string; usd: number; who?: string[] };
    try { r = JSON.parse(row); } catch { continue; }
    if (!r.who?.length) continue;
    const d = today(Date.parse(r.at));
    if (!days.has(d)) days.set(d, new Map(students.map((s) => [mark('visitor', s, d), s])));
    for (const w of r.who) { const s = days.get(d)!.get(w); if (s) out.set(s, (out.get(s) ?? 0) + r.usd); }
  }
  return out;
}
