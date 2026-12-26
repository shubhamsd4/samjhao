import { createServer, type Server } from 'node:http';
import { gunzipSync } from 'node:zlib';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const box = vi.hoisted(() => ({ spent: [] as string[] }));
vi.mock('../server/budget.ts', async (real) => ({ ...(await real() as object), guard: () => {}, spent: () => 0, record: (w: string) => { box.spent.push(w); } }));
vi.mock('../server/env.ts', async (real) => ({ ...(await real() as object), env: (n: string) => (/KEY/.test(n) ? 'test' : '') }));

import { carryOn, did, going, heard, inLesson, request, sendNow, sendTo, step, told, tracing } from '../server/smith.ts';
import { claude, loop } from '../server/claude.ts';
import { memory } from '../server/memory.ts';
import { forLesson } from '../server/context.ts';

/** A pretend LangSmith and a pretend Claude in one. */
let web: Server, url = '', runs = new Map<string, any>(), raw = '', broken = false, tries = 0, reply: any[] = [];
const sse = (blocks: any[], stop: string) => ([
  { type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 1, cache_read_input_tokens: 900, cache_creation_input_tokens: 0 } } },
  ...blocks.flatMap((b, index): any[] => b.type === 'text'
    ? [{ type: 'content_block_start', index, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index, delta: { type: 'text_delta', text: b.text } }, { type: 'content_block_stop', index }]
    : [{ type: 'content_block_start', index, content_block: { ...b, input: {} } }, { type: 'content_block_delta', index, delta: { type: 'input_json_delta', partial_json: JSON.stringify(b.input) } }, { type: 'content_block_stop', index }]),
  { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 50 } }, { type: 'message_stop' },
] as any[]).map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
beforeAll(async () => {
  web = createServer(async (q, s) => {
    const bits: Buffer[] = []; for await (const b of q) bits.push(b as Buffer);
    const body = Buffer.concat(bits), text = (q.headers['content-encoding'] === 'gzip' ? gunzipSync(body) : body).toString();
    if (q.url!.includes('/v1/messages')) { const [blocks, stop] = reply.shift(); s.writeHead(200, { 'content-type': 'text/event-stream' }); return s.end(sse(blocks, stop)); }
    if (broken) { tries++; s.writeHead(500); return s.end('down'); }
    s.setHeader('content-type', 'application/json');
    if (q.url!.endsWith('/info')) return s.end(JSON.stringify({ version: '1', batch_ingest_config: { use_multipart_endpoint: false, size_limit: 100, size_limit_bytes: 20_000_000, scale_up_qsize_trigger: 1000, scale_up_nthreads_limit: 1, scale_down_nempty_trigger: 4 } }));
    raw += text;
    const d = JSON.parse(text || '{}');
    for (const r of [...(d.post ?? []), ...(d.patch ?? [])]) runs.set(r.id, { ...runs.get(r.id), ...Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined && v !== null)) });
    s.end('{}');
  });
  await new Promise<void>((r) => web.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${(web.address() as AddressInfo).port}`;
  process.env.ANTHROPIC_BASE_URL = url;
});
afterAll(() => { delete process.env.ANTHROPIC_BASE_URL; web.close(); });
beforeEach(() => { runs = new Map(); raw = ''; broken = false; reply = []; box.spent = []; });
afterEach(() => sendTo(null));
const on = (words: boolean) => sendTo({ key: 'test', url, words });
const named = (n: string) => [...runs.values()].find((r) => r.name === n);

describe('traces in LangSmith', () => {
  it('are off without a key, and the work is done all the same', async () => {
    expect(tracing()).toBe('off');
    expect(await request('reply', 'a', 'l1', () => step('x', { kind: 'llm', in: {} }, async () => 5))).toBe(5);
    await sendNow();
    expect(runs.size).toBe(0);
  });

  it('put every call of one request in one trace, and one lesson in one thread', async () => {
    await on(true);
    await request('reply', 'a', 'l1', async () => {
      heard({ heard: 'why is the sky blue?' });
      await step('draw', { kind: 'tool', in: { input: 'sky' } }, async () => step('diagram', { kind: 'llm', by: 'sarvam', model: 'm', in: { a: 1 } }, async (end) => { end.inr = 85; end.tokens = { in: 10, out: 5 }; end.out = { b: 2 }; }));
      did({ who: 'fast', what: 'haiku: draw', ok: true, ms: 12 });
      told('said', 'Look here.'); told('said', 'It scatters.');
    });
    await sendNow();
    const root = named('reply'), tool = named('draw'), llm = named('diagram');
    expect(runs.size).toBe(3);
    expect(tool.parent_run_id).toBe(root.id); expect(llm.parent_run_id).toBe(tool.id); expect(llm.trace_id).toBe(root.id);
    for (const r of runs.values()) { expect(r.extra.metadata.thread_id).toBe('l1'); expect(r.session_name).toBe('samjhao'); expect(r.end_time).toBeTruthy(); }
    expect(root.inputs.heard).toBe('why is the sky blue?'); expect(root.outputs.said).toBe('Look here.\nIt scatters.'); expect(root.outputs.did[0].what).toBe('haiku: draw');
    expect(llm.extra.metadata).toMatchObject({ ls_model_name: 'm', ls_provider: 'sarvam', usage_metadata: { input_tokens: 10, output_tokens: 5, total_tokens: 15, total_cost: 1 } });
  });

  it('send no words unless that was asked for', async () => {
    await on(false);
    await request('reply', 'a', 'l1', async () => {
      heard({ heard: 'SECRETWORD one' }); told('said', 'SECRETWORD two'); did({ who: 'tool', what: 'draw', more: 'SECRETWORD three' });
      await step('fast', { kind: 'llm', in: { q: 'SECRETWORD four' } }, async (end) => { end.out = { a: 'SECRETWORD five' }; end.bad = 'SECRETWORD six'; });
      await step('fast', { kind: 'llm', in: {} }, async () => { throw new Error('SECRETWORD seven'); }).catch(() => {});
    });
    await sendNow();
    expect(runs.size).toBe(3); expect(raw).not.toContain('SECRETWORD');
    expect(named('fast').inputs.letters).toBeGreaterThan(5);
  });

  it('never hold what is remembered about someone', async () => {
    await on(true);
    const m = memory();
    m.save('kid', { type: 'life', fact: 'Lives in Nagpur with a sister', quote: 'main Nagpur mein rehti hoon' });
    m.save('kid', { type: 'interest', fact: 'Loves kabaddi matches', quote: 'kabaddi pasand hai' });
    const about = forLesson('kid', 'Force');
    expect(about).toContain('kabaddi');
    reply = [[[{ type: 'text', text: 'one' }], 'end_turn'], [[{ type: 'text', text: 'two' }], 'end_turn'], [[{ type: 'tool_use', id: 't', name: 'save_memory', input: { facts: ['Afraid of exams'] } }], 'tool_use'], [[{ type: 'text', text: 'done' }], 'end_turn']];
    await request('next', 'kid', 'l2', async () => {
      await claude('step', 'You teach.', `${about}\nLives in Nagpur with a sister\nDO: save_memory | Afraid of exams`);
      await claude('remember', 'Keep facts.', 'Afraid of exams');
      await loop('deep', 'sys', 'go', [], async () => ({ ok: true, text: 'Saved.' }));
    });
    await sendNow();
    expect(raw).not.toMatch(/Nagpur|kabaddi|Afraid of exams/); expect(raw).toContain('[remembered]');
    expect(named('step').outputs.messages[0].content).toBe('one');
    expect([...runs.values()].filter((r) => r.name === 'deep')).toHaveLength(2);
  });

  it('give tokens and cost of a Claude call, and leave pictures out', async () => {
    await on(true);
    reply = [[[{ type: 'text', text: 'a hand' }], 'end_turn']];
    await request('look', 'a', 'l3', () => claude('see', 'Say what it is.', [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'PICTUREDATA' } }, { type: 'text', text: 'What is it?' }], { eyes: true }));
    await sendNow();
    const r = named('see'), u = r.extra.metadata.usage_metadata;
    expect(u).toMatchObject({ input_tokens: 1000, output_tokens: 50, input_token_details: { cache_read: 900 } });
    expect(u.total_cost).toBeCloseTo((100 * 0.1 + 900 * 0.01 + 50 * 0.5) / 1e6, 10);
    expect(raw).not.toContain('PICTUREDATA'); expect(r.inputs.messages[1].content).toBe('[image]\nWhat is it?');
    expect(r.events[0].name).toBe('new_token');
    expect(box.spent).toEqual(['claude:see']);
  });

  it('join an answer that was begun early to the reply that used it', async () => {
    await on(true);
    let early: ReturnType<typeof going>;
    await request('ahead', 'a', 'l4', async () => { early = going(); await step('fast', { kind: 'llm', in: {} }, async () => {}); });
    await request('reply', 'a', 'l4', async () => { carryOn(early); heard({ heard: 'and then?' }); await step('draw', { kind: 'tool', in: {} }, async () => {}); });
    await sendNow();
    expect(new Set([...runs.values()].map((r) => r.trace_id)).size).toBe(1);
    expect(named('ahead')).toBeUndefined(); expect(named('reply').inputs.heard).toBe('and then?');
  });

  it('put a new lesson, and the voice after it, in the thread of that lesson', async () => {
    await on(true);
    await request('new lesson', 'b', undefined, async () => { await step('outline', { kind: 'llm', in: {} }, async () => { inLesson('l5'); }); });
    await request('voice', 'b', undefined, () => step('voice', { kind: 'llm', in: {} }, async () => {}));
    await sendNow();
    expect([...runs.values()].map((r) => r.extra.metadata.thread_id)).toEqual(['l5', 'l5', 'l5', 'l5']);
  });

  it('do no harm when LangSmith is down', async () => {
    await on(true); broken = true;
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {}), warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), t0 = performance.now();
    expect(await request('reply', 'a', 'l6', () => step('fast', { kind: 'llm', in: { x: 'y'.repeat(20_000) } }, async () => 'fine'))).toBe('fine');
    expect(performance.now() - t0).toBeLessThan(200);
    // It gives up soon, so that it doesn't take the internet away from the lesson.
    void sendNow().catch(() => {});
    await new Promise((r) => setTimeout(r, 6000));
    expect(tries).toBeGreaterThan(0); expect(tries).toBeLessThan(12);
    quiet.mockRestore(); warn.mockRestore();
  }, 15_000);
});
