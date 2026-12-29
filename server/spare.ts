/** Sarvam's Token Factory: it answers when Claude can't, and can be asked first for the jobs that a setting names. Nobody who asks has to know. */
import type Anthropic from '@anthropic-ai/sdk';
import { env } from './env.ts';
import { guard, record } from './budget.ts';
import { call, json } from './sarvam.ts';
import type { Ending } from './smith.ts';

type Block = Anthropic.Beta.BetaContentBlockParam;
export type Turn = { role: 'user' | 'assistant' | 'system'; content: string | readonly Block[] };
export interface Need { /** For comparing them. */ model?: Spare; /** Someone is waiting for the first word. */ quick?: boolean; schema?: Record<string, unknown>; tools?: { name: string; description: string; input_schema: Record<string, unknown> }[]; onText?: (soFar: string) => void; ms?: number; most?: number }

/** Rupees per million tokens: read, read again, written. */
const MODELS = { 'gemma4': [35, 10, 90], 'glm5.3': [126, 20, 390], 'glm5.3-flash': [13.5, 2.5, 45], 'deepseekv4.1-flash-1214': [14, 0.25, 55] } as const;
export type Spare = keyof typeof MODELS;
/** Of the four, one says its first word after 0.4 s and keeps to the form, and the other draws best (evals/spare.ts). */
const QUICK: Spare = 'gemma4', DEEP: Spare = 'glm5.3';

/**
 * SAMJHAO_FIRST names the jobs that Token Factory does first, with Claude behind it: "fast,deep", or "fast=glm5.3" to name the model too.
 * None by default. In real lessons Gemma 4 began to speak about twice as fast but handled 9 of 24 situations well, where Claude handled 15.
 * GLM-5.3 did as well as Claude on 14 of them, but was slower to begin (evals/unusual.ts, fresh and real).
 */
export function goesFirst(label: string): { model?: Spare } | null {
  const row = env('SAMJHAO_FIRST').split(',').map((x) => x.trim().split('=')).find(([x]) => !!x && x === label);
  return row ? { model: row[1] && row[1] in MODELS ? row[1] as Spare : undefined } : null;
}

const sees = (turns: readonly Turn[]) => turns.some((t) => Array.isArray(t.content) && t.content.some((b: Block) => b.type === 'image'));
export const spareFor = (turns: readonly Turn[], need: Need): Spare => need.model ?? (need.quick || sees(turns) ? QUICK : DEEP);

/** The same conversation in the form Token Factory reads. */
export function forFactory(system: string, turns: readonly Turn[]): object[] {
  const out: object[] = [{ role: 'system', content: system }];
  for (const t of turns) {
    if (typeof t.content === 'string') { out.push({ role: t.role, content: t.content }); continue; }
    const blocks = t.content as Block[], calls = blocks.flatMap((b) => (b.type === 'tool_use' ? [{ id: b.id, type: 'function', function: { name: b.name, arguments: JSON.stringify(b.input) } }] : []));
    for (const b of blocks) if (b.type === 'tool_result') out.push({ role: 'tool', tool_call_id: b.tool_use_id, content: `${b.is_error ? 'It did not work: ' : ''}${typeof b.content === 'string' ? b.content : ''}` });
    const parts = blocks.flatMap((b): object[] => (b.type === 'text' ? [{ type: 'text', text: b.text }] : b.type === 'image' && b.source.type === 'base64' ? [{ type: 'image_url', image_url: { url: `data:${b.source.media_type};base64,${b.source.data}` } }] : []));
    if (t.role === 'assistant') out.push({ role: 'assistant', content: blocks.map((b) => (b.type === 'text' ? b.text : '')).join('') || null, ...(calls.length ? { tool_calls: calls } : {}) });
    else if (parts.length) out.push({ role: t.role, content: parts });
  }
  return out;
}

export interface Answer { text: string; uses: { id: string; name: string; input: unknown }[] }
export async function instead(label: string, system: string, turns: readonly Turn[], need: Need, end: Ending): Promise<Answer> {
  const model = spareFor(turns, need), price = MODELS[model], stream = !!need.onText;
  for (let n = 0; ; n++) {
    guard(0.03);
    const res = await call('/v2/chat/completions', json({
      model, messages: forFactory(system, turns), max_tokens: need.most ?? 8000, ...(model === 'gemma4' ? {} : { reasoning_effort: 'low' }),
      ...(need.schema ? { response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema: need.schema } } } : {}),
      ...(need.tools ? { tools: need.tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input_schema } })) } : {}),
      ...(stream ? { stream: true, stream_options: { include_usage: true } } : {}),
    }), 2, need.ms ?? 90_000);
    let text = '', why = '', usage: any, asked: any[] = [];
    if (stream) for await (const d of events(res)) {
      usage = d.usage ?? usage; why = d.choices?.[0]?.finish_reason ?? why;
      const more = d.choices?.[0]?.delta?.content;
      if (more) { end.first?.(); need.onText!(text += more); }
    } else {
      const d = await res.json() as any, m = d.choices?.[0];
      text = m?.message?.content ?? ''; why = m?.finish_reason ?? ''; usage = d.usage; asked = m?.message?.tool_calls ?? [];
    }
    const cached = usage?.prompt_tokens_details?.cached_tokens ?? 0, read = usage?.prompt_tokens ?? 0, wrote = usage?.completion_tokens ?? 0;
    const inr = ((read - cached) * price[0] + cached * price[1] + wrote * price[2]) / 1e6;
    record(`spare:${label}`, { inr });
    end.inr = (end.inr ?? 0) + inr; end.tokens = { in: read, out: wrote, read: cached };
    const fine = why !== 'length' && (need.schema ? parses(text) : !!text || !!asked.length) && asked.every((c) => parses(c.function.arguments || '{}'));
    if (fine) return { text, uses: asked.map((c) => ({ id: c.id, name: c.function.name, input: JSON.parse(c.function.arguments || '{}') })) };
    // What was already passed on can't be taken back.
    if (n || (stream && text)) throw new Error(`The spare gave nothing usable (${label}, ${why}): ${text.slice(0, 120)}`);
  }
}
const parses = (s: string) => { try { JSON.parse(s); return true; } catch { return false; } };

async function* events(res: Response): AsyncGenerator<any> {
  const text = new TextDecoder();
  let wire = '';
  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    const rows = (wire += text.decode(chunk, { stream: true })).split('\n');
    wire = rows.pop()!;
    for (const r of rows) if (r.startsWith('data:') && !r.includes('[DONE]')) yield JSON.parse(r.slice(5));
  }
}
