import fs from 'node:fs';
import path from 'node:path';
import { ROOT, env } from './env.ts';

// One ledger for the app and the evals, so the limit covers everything that spends money.
const dir = path.join(ROOT, '.data');
fs.mkdirSync(dir, { recursive: true });
const LEDGER = path.join(dir, 'spend.jsonl');
const RUPEES_PER_DOLLAR = 85;
export const LIMIT = Number(env('SAMJHAO_BUDGET_USD') || 100);

export class BudgetError extends Error {
  constructor() { super(`The $${LIMIT} spending limit is used up. Raise SAMJHAO_BUDGET_USD in .env.local to carry on.`); this.name = 'BudgetError'; }
}

let offset = 0, total = 0;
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
    for (const row of buf.subarray(0, end).toString().split('\n')) if (row) total += JSON.parse(row).usd;
    offset += end;
  }
  return total;
}

/** Call before anything paid. `reserve` is the most the call could cost, in dollars. */
export function guard(reserve = 0.01) { if (spent() + reserve > LIMIT) throw new BudgetError(); }

/** `SPEND_BY` names who is spending, because several copies share this ledger. */
export function record(what: string, cost: { usd?: number; inr?: number }) {
  const usd = (cost.usd ?? 0) + (cost.inr ?? 0) / RUPEES_PER_DOLLAR;
  fs.appendFileSync(LEDGER, JSON.stringify({ at: new Date().toISOString(), what, usd: +usd.toFixed(6), ...(process.env.SPEND_BY ? { by: process.env.SPEND_BY } : {}) }) + '\n');
}

export function breakdown(): Record<string, number> {
  const by: Record<string, number> = {};
  if (fs.existsSync(LEDGER)) for (const row of fs.readFileSync(LEDGER, 'utf8').split('\n')) if (row) { const r = JSON.parse(row); by[r.what] = (by[r.what] ?? 0) + r.usd; }
  return by;
}
