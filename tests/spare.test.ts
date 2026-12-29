/** When Claude can't answer, a model of Sarvam's Token Factory does, and whoever asked gets their answer all the same. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spare-')), real = globalThis.fetch;
process.env.SAMJHAO_LEDGER = path.join(dir, 'spend.jsonl');
process.env.SAMJHAO_FIRST = 'none'; process.env.ANTHROPIC_API_KEY ||= 'fake'; process.env.SARVAM_API_KEY ||= 'fake';

const reply = (x: object, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } });
const events = (rows: string[], breaks = false) => new Response(new ReadableStream({ start(c) { rows.forEach((r) => c.enqueue(new TextEncoder().encode(r))); if (breaks) setTimeout(() => c.error(new Error('ECONNRESET')), 60); else c.close(); } }), { headers: { 'content-type': 'text/event-stream' } });
const ev = (type: string, x: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...x })}\n\n`;
const said = (blocks: any[], stop = 'end_turn', breaks = false) => events([
  ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }),
  ...blocks.flatMap((b, index) => [ev('content_block_start', { index, content_block: b.type === 'text' ? { type: 'text', text: '' } : { ...b, input: {} } }), ev('content_block_delta', { index, delta: b.type === 'text' ? { type: 'text_delta', text: b.text } : { type: 'input_json_delta', partial_json: JSON.stringify(b.input) } }), ev('content_block_stop', { index })]),
  ...(breaks ? [] : [ev('message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 1 } }), ev('message_stop', {})]),
], breaks);
const busy = () => reply({ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }, 529);

let claudeSays: () => Response, spareSays: (b: any) => Response, asked: { who: 'claude' | 'spare'; body: any }[] = [], c: typeof import('../server/claude.ts');
const by = (who: string) => asked.filter((x) => x.who === who);
beforeEach(async () => {
  asked = []; claudeSays = busy;
  spareSays = (b) => (b.stream ? events([`data: ${JSON.stringify({ choices: [{ delta: { content: 'Haan, ' } }] })}\n\ndata: ${JSON.stringify({ choices: [{ delta: { content: 'zaroor.' } }] })}\n\n`, `data: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 5, completion_tokens: 2 } })}\n\ndata: [DONE]\n\n`])
    : reply({ choices: [{ finish_reason: 'stop', message: { content: b.response_format ? '{"kind":"fine"}' : 'Theek hai.' } }], usage: { prompt_tokens: 5, completion_tokens: 2 } }));
  globalThis.fetch = (async (url: any, init: any = {}) => {
    const to = String(url?.url ?? url), who = to.includes('anthropic') ? 'claude' as const : 'spare' as const;
    if (init.method === 'HEAD') return new Response('');
    const body = JSON.parse(String(init.body)); asked.push({ who, body });
    return who === 'claude' ? claudeSays() : spareSays(body);
  }) as typeof fetch;
  // Whether Claude is resting is remembered in the module, so every test gets a new one.
  vi.resetModules(); c = await import('../server/claude.ts');
});
afterAll(() => { globalThis.fetch = real; });

it('answers from the spare when Claude is too busy, word by word', async () => {
  const seen: string[] = [];
  expect(await c.claude('fast', 'rules', 'hello', { eyes: true, quick: true, onText: (t) => seen.push(t) })).toBe('Haan, zaroor.');
  expect(seen).toEqual(['Haan, ', 'Haan, zaroor.']); expect(by('spare')[0].body.model).toBe('gemma4');
});
it('does not keep people waiting for Claude again right after it failed', async () => {
  await c.claude('a', 's', 'u', { eyes: true }); const n = by('claude').length;
  await c.claude('b', 's', 'u', { eyes: true }); expect(by('claude')).toHaveLength(n); expect(by('spare')).toHaveLength(2);
  vi.useFakeTimers({ now: Date.now() + 31_000, toFake: ['Date'] });
  try { claudeSays = () => said([{ type: 'text', text: 'Back.' }]); expect(await c.claude('c', 's', 'u', { eyes: true })).toBe('Back.'); } finally { vi.useRealTimers(); }
});
it('never asks the spare what Claude declined', async () => {
  claudeSays = () => said([{ type: 'text', text: '' }], 'refusal');
  await expect(c.claude('fast', 's', 'u', { eyes: true })).rejects.toThrow('refusal'); expect(by('spare')).toHaveLength(0);
});
it('does not begin again when something was already said', async () => {
  claudeSays = () => said([{ type: 'text', text: 'Dekho, ' }], '', true); const seen: string[] = [];
  await expect(c.claude('fast', 's', 'u', { eyes: true, onText: (t) => seen.push(t) })).rejects.toThrow(); expect(seen).toEqual(['Dekho, ']); expect(by('spare')).toHaveLength(0);
});
it('one bad request does not send everybody else to the spare', async () => {
  claudeSays = () => reply({ type: 'error', error: { type: 'invalid_request_error', message: 'too big' } }, 400); await c.claude('a', 's', 'u', { eyes: true }); expect(by('spare')).toHaveLength(1);
  claudeSays = () => said([{ type: 'text', text: 'Fine.' }]); expect(await c.claude('b', 's', 'u', { eyes: true })).toBe('Fine.');
});
it('asks for JSON in the same shape, and shows it the same pictures', async () => {
  const schema = { type: 'object', properties: { kind: { type: 'string' } } };
  expect(await c.claude('look', 's', [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' } }, { type: 'text', text: 'What is it?' }], { model: c.SKETCH, schema })).toBe('{"kind":"fine"}');
  const b = by('spare')[0].body; expect(b.model).toBe('gemma4'); expect(b.response_format.json_schema.schema).toEqual(schema);
  expect(b.messages[1].content).toEqual([{ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAAA' } }, { type: 'text', text: 'What is it?' }]);
});
it('leaves web searches and lesson writing to their own ways', async () => {
  await expect(c.ask('web', 's', 'u', { eyes: true, web: 1 })).rejects.toThrow(); expect(by('spare')).toHaveLength(0);
  const { write } = await import('../server/write.ts'); await write({ system: 's', user: 'u', schema: {} }); expect(by('spare')[0].body.model).toBe('sarvam-105b');
});
it('goes on with the tools from where Claude had come to', async () => {
  let n = 0; const did: string[] = [];
  claudeSays = () => (n++ ? busy() : said([{ type: 'tool_use', id: 't1', name: 'draw', input: { text: 'a boat' } }], 'tool_use'));
  spareSays = (b) => reply({ choices: [{ finish_reason: 'x', message: b.messages.some((m: any) => m.tool_call_id === 't2') ? { content: 'Ho gaya.' } : { content: null, tool_calls: [{ id: 't2', type: 'function', function: { name: 'quiz', arguments: '{"text":"now"}' } }] } }], usage: { prompt_tokens: 5, completion_tokens: 2 } });
  const r = await c.loop('deep', 's', 'draw, then quiz', [{ name: 'draw', description: 'd', input_schema: {} }], async (t) => { did.push(t.name); return { text: `did ${t.name}`, ok: true }; });
  expect(did).toEqual(['draw', 'quiz']); expect(r).toMatchObject({ ended: 'done', text: 'Ho gaya.' });
  expect(by('spare')[0].body.messages.slice(2)).toEqual([{ role: 'assistant', content: null, tool_calls: [{ id: 't1', type: 'function', function: { name: 'draw', arguments: '{"text":"a boat"}' } }] }, { role: 'tool', tool_call_id: 't1', content: 'did draw' }]);
});

it('asks Token Factory first for the jobs that are named, and Claude for the others', async () => {
  process.env.SAMJHAO_FIRST = 'fast, deep'; claudeSays = () => said([{ type: 'text', text: 'From Claude.' }]);
  try {
    expect(await c.claude('fast', 'rules', 'hello', { eyes: true, quick: true })).toBe('Theek hai.'); expect(by('claude')).toHaveLength(0);
    expect(await c.claude('guard', 'rules', 'hello', { eyes: true, quick: true })).toBe('From Claude.'); expect(by('spare')).toHaveLength(1);
  } finally { process.env.SAMJHAO_FIRST = 'none'; }
});

it('asks Claude when Token Factory goes first and fails, for one answer and for a request with tools', async () => {
  process.env.SAMJHAO_FIRST = 'fast,deep'; claudeSays = () => said([{ type: 'text', text: 'From Claude.' }]); spareSays = () => reply({ error: { message: 'no' } }, 400);
  try {
    expect(await c.claude('fast', 'rules', 'hello', { eyes: true, quick: true })).toBe('From Claude.');
    expect((await c.loop('deep', 'rules', 'hello', [], async () => ({ text: '', ok: true }))).text).toBe('From Claude.');
  } finally { process.env.SAMJHAO_FIRST = 'none'; }
});

it('asks Claude first for everything when nothing is set, and can be told which model goes first', async () => {
  delete process.env.SAMJHAO_FIRST;
  try { const { goesFirst } = await import('../server/spare.ts'); for (const x of ['fast', 'deep', 'guard', '']) expect(goesFirst(x), x).toBeNull(); process.env.SAMJHAO_FIRST = 'fast=glm5.3'; expect(goesFirst('fast')).toEqual({ model: 'glm5.3' }); } finally { process.env.SAMJHAO_FIRST = 'none'; }
});
