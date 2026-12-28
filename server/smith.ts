/**
 * Sends what the teachers did to LangSmith: one trace for each request of the app, with every AI call and tool inside it,
 * and all the traces of one lesson in one thread. It is off until LANGSMITH_API_KEY is in .env.local.
 *
 * Without LANGSMITH_WORDS=yes only names, times, tokens and costs are sent. With it, what was asked and answered is sent too,
 * except what is remembered about someone. Camera pictures and sound are never sent.
 * Nothing here can hold up or break a lesson.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Client } from 'langsmith';
import type { RunTree, RunTreeConfig } from 'langsmith/run_trees';
import { ours } from './env.ts';
import { accounts } from './accounts.ts';
import { memory } from './memory.ts';

interface Kit { Tree: typeof RunTree; client: Client; project: string; words: boolean }
export interface Setup { key: string; url?: string; workspace?: string; project?: string; words?: boolean }
let kit: Kit | null = null;
/** Turns it on, or off with null. */
export async function sendTo(s: Setup | null): Promise<void> {
  kit = null;
  if (!s) return;
  try {
    const [{ Client }, { RunTree }] = await Promise.all([import('langsmith'), import('langsmith/run_trees')]);
    kit = {
      Tree: RunTree, project: s.project || 'samjhao', words: !!s.words,
      // Few tries and a short wait, because the internet is needed for the lesson.
      client: new Client({ apiKey: s.key, apiUrl: s.url || 'https://api.smith.langchain.com', ...(s.workspace ? { workspaceId: s.workspace } : {}), timeout_ms: 8000, callerOptions: { maxRetries: 1, maxConcurrency: 2 }, omitTracedRuntimeInfo: true, tracingSamplingRate: 1 }),
    };
  } catch (e) { console.error('LangSmith is off:', (e as Error).message); }
}
if (!process.env.VITEST && ours('LANGSMITH_API_KEY') && ours('LANGSMITH_TRACING') !== 'false')
  await sendTo({ key: ours('LANGSMITH_API_KEY'), url: ours('LANGSMITH_ENDPOINT'), workspace: ours('LANGSMITH_WORKSPACE_ID'), project: ours('LANGSMITH_PROJECT'), words: ours('LANGSMITH_WORDS') === 'yes' });
export const tracing = () => (!kit ? 'off' : kit.words ? 'with words' : 'without words');

/** One request of the app. It is only sent once something happens in it. */
interface Turn { name: string; student: string; lesson?: string; at: number; root?: RunTree; open: number; in: Data; out: Data; did: Data[]; timer?: ReturnType<typeof setTimeout> }
type Data = Record<string, unknown>;
const here = new AsyncLocalStorage<{ turn: Turn; parent?: RunTree }>();
/** The lesson each learner is in, for requests that don't name one, such as the voice. */
const lately = new Map<string, string>();
const waiting = new Set<Turn>();

/** Jobs whose whole text is about the learner. */
const PRIVATE = ['remember', 'look back', 'lesson note', 'wonder', 'refit', 'offers', 'read_memory', 'save_memory', 'write_profile', 'forget'];
export const isPrivate = (name: string) => PRIVATE.includes(name);
/** What a teacher asks its memory to keep or drop, and what a learner found hard before: written in a text, but not in memory in the same words. */
const ASIDE = [/(DO:\s*(?:save_memory|write_profile|forget)\s*\|).*/g, /(Found these hard before:).*/g, /(THEIR SKILLS:).*/g, /(THEIR NAME:).*/g, /(ONLY FOR FILLING IN "learner":).*/g];
const guarded = <T>(f: () => T): T | undefined => { try { return f(); } catch (e) { console.error('LangSmith:', (e as Error).message); return undefined; } };

/** Takes out what is remembered about this learner, wherever it stands in the text. */
export function masked(d: Data, student: string): Data {
  const m = memory(), said = [...m.facts(student).flatMap((f) => [f.fact, f.quote]), m.profile(student), ...m.notes(student).flatMap((n) => [n.covered, n.mixed, n.helped])]
    .flatMap((x) => (Array.isArray(x) ? x : [x])).filter((x): x is string => typeof x === 'string' && x.trim().length >= 6).sort((a, b) => b.length - a.length);
  const name = accounts().callName(student), named = name ? new RegExp(`(?<![\\p{L}\\p{M}])${name}(?![\\p{L}\\p{M}])`, 'giu') : null;
  const clean = (x: unknown): unknown => typeof x === 'string' ? (named ? hide(x.replace(named, '[name]')) : hide(x)) : more(x);
  const hide = (x: string) => said.reduce((t, s) => t.split(s).join('[remembered]'), ASIDE.reduce((t, a) => t.replace(a, '$1 [remembered]'), x));
  const more = (x: unknown): unknown => Array.isArray(x) ? x.map(clean) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, clean(v)])) : x;
  return clean(d) as Data;
}
/** What may be sent of a text: all of it, or only how long it is. */
function allowed(d: Data | undefined, turn: Turn, secret: boolean): Data {
  if (!d) return {};
  if (!kit!.words || secret) return { letters: JSON.stringify(d).length };
  return masked(d, turn.student);
}
const thread = (t: Turn) => (t.lesson ? { thread_id: t.lesson } : {});

function begin(t: Turn): RunTree {
  if (!t.root) {
    t.root = new kit!.Tree({ name: t.name, run_type: 'chain', project_name: kit!.project, client: kit!.client, start_time: t.at, inputs: allowed(t.in, t, false), metadata: thread(t), tracingEnabled: true });
    void t.root.postRun();
  }
  return t.root;
}
/** The request is over when nothing has been running in it for a moment. More may still follow, and then it is written again. */
function settle(t: Turn) {
  clearTimeout(t.timer);
  if (t.open || !t.root) return;
  const over = Date.now();
  waiting.add(t);
  t.timer = setTimeout(() => close(t, over), 1500);
  t.timer.unref?.();
}
function close(t: Turn, over: number) {
  clearTimeout(t.timer); waiting.delete(t);
  guarded(() => {
    const r = t.root!;
    r.name = t.name; r.end_time = over;
    r.inputs = allowed(t.in, t, false);
    r.outputs = { ...allowed(Object.keys(t.out).length ? t.out : undefined, t, false), ...(t.did.length ? (kit!.words ? masked({ did: t.did }, t.student) : { did: t.did }) : {}) };
    r.metadata = thread(t);
    // What it was about can become known after it began.
    void r.patchRun({ excludeInputs: false });
  });
}
/** Sends everything that is still waiting. */
export async function sendNow() { for (const t of [...waiting]) close(t, Date.now()); await kit?.client.flush(); await kit?.client.awaitPendingTraceBatches(); }

/** Everything `f` starts belongs to this request, also what goes on after it has answered. */
export function request<T>(name: string, student: string, lesson: string | undefined, f: () => T): T {
  if (!kit) return f();
  if (lesson) { lately.set(student, lesson); if (lately.size > 500) lately.delete(lately.keys().next().value!); }
  return here.run({ turn: { name, student, lesson: lesson ?? (name === 'voice' ? lately.get(student) : undefined), at: Date.now(), open: 0, in: {}, out: {}, did: [] } }, f);
}
/** The request going on now, so that a later one can carry on with it. */
export type Going = Turn | undefined;
export const going = (): Going => here.getStore()?.turn;
/** Goes on in the trace of an earlier request, because its answer is used here. */
export function carryOn(from: Going) {
  const at = here.getStore();
  if (!kit || !at || !from) return;
  from.name = at.turn.name; from.in = at.turn.in; from.out = at.turn.out;
  at.turn = from;
}
export const inLesson = (id: string) => { const t = going(); if (t) { t.lesson = id; lately.set(t.student, id); } };
/** What the request was about, and that it is worth a trace even when no AI was needed. */
export function heard(d: Data) { const t = going(); if (kit && t) { Object.assign(t.in, d); guarded(() => { begin(t); settle(t); }); } }
/** What came of it. Text is added to what was there. */
export function told(key: string, value: string) { const t = going(); if (kit && t) t.out[key] = t.out[key] ? `${t.out[key]}\n${value}` : value; }
/** A decision made along the way. */
export function did(d: { what: string; who: string; ok?: boolean; ms?: number; more?: string }) {
  const t = going();
  if (!kit || !t || t.did.length > 60) return;
  t.did.push({ who: d.who, what: d.what, ok: d.ok, ms: d.ms, ...(kit.words && d.more && !isPrivate(d.what) ? { more: d.more } : {}) });
  settle(t);
}

/** Filled in while a step runs. */
export interface Ending { out?: Data; usd?: number; inr?: number; tokens?: { in: number; out: number; read?: number; written?: number }; /** It went wrong without throwing. */ bad?: string; first?: () => void }
export interface About { kind: 'llm' | 'tool'; in: Data; model?: string; by?: 'anthropic' | 'sarvam' }
/** One AI call or tool, inside whatever is going on. */
export async function step<T>(name: string, about: About, f: (end: Ending) => Promise<T>): Promise<T> {
  const at = here.getStore();
  if (!kit || !at) return f({});
  const t = at.turn, secret = isPrivate(name), end: Ending = {};
  const run = guarded(() => {
    const config: RunTreeConfig = {
      name, run_type: about.kind, inputs: allowed(about.in, t, secret), project_name: kit!.project, client: kit!.client,
      metadata: { ...thread(t), ...(about.model ? { ls_model_name: about.model, ls_provider: about.by } : {}) },
    };
    const r = (at.parent ?? begin(t)).createChild(config);
    void r.postRun();
    return r;
  });
  if (!run) return f(end);
  end.first = () => { end.first = undefined; run.addEvent({ name: 'new_token' }); };
  t.open++; clearTimeout(t.timer);
  const over = (wrong?: string) => {
    t.open--;
    guarded(() => {
      const usd = (end.usd ?? 0) + (end.inr ?? 0) / 85, k = end.tokens;
      run.outputs = allowed(end.out, t, secret);
      run.end_time = Date.now();
      if (wrong) run.error = wrong;
      if (usd || k) run.metadata = { usage_metadata: {
        input_tokens: k?.in ?? 0, output_tokens: k?.out ?? 0, total_tokens: (k?.in ?? 0) + (k?.out ?? 0), total_cost: usd,
        ...(k?.read || k?.written ? { input_token_details: { cache_read: k.read ?? 0, cache_creation: k.written ?? 0 } } : {}),
      } };
      if (t.lesson) run.metadata = thread(t);
      void run.patchRun();
      settle(t);
    });
  };
  try {
    const r = await here.run({ turn: t, parent: run }, () => f(end));
    over(end.bad && (kit?.words && !secret ? end.bad : 'It did not work.'));
    return r;
  } catch (e) {
    // The message of an error can hold what someone said.
    over(kit?.words && !secret ? String(masked({ m: (e as Error).message }, t.student).m) : (e as Error).name);
    throw e;
  }
}
