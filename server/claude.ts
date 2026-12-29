import Anthropic from '@anthropic-ai/sdk';
import { env } from './env.ts';
import { BudgetError, guard, record } from './budget.ts';
import { net, unreached } from './net.ts';
import { isPrivate, step, type Ending } from './smith.ts';
import { goesFirst, instead, spareFor, type Answer, type Need, type Turn } from './spare.ts';
import { cleanSvg, svgProblems } from './svg.ts';

const MODEL = 'claude-opus-5-6';
/** Small, quick jobs in the middle of a conversation, such as saying what a learner is holding up. */
const EYES = 'claude-haiku-5-5';
/** Draws the pictures: nearly as good as Opus here, at half the time and cost (evals/pictures.ts). */
export const SKETCH = 'claude-sonnet-5-6';
/** Can write at once, without thinking first. */
export const SWIFT = 'claude-sonnet-5-5';
const PRICE = { [SWIFT]: { in: 2, out: 10 }, [SKETCH]: { in: 2, out: 10 }, [MODEL]: { in: 4, out: 20 }, [EYES]: { in: 0.1, out: 0.5 } }; // dollars per million tokens

let made: Anthropic | null = null;
const client = () => (made ??= new Anthropic({
  apiKey: env('ANTHROPIC_API_KEY'),
  // The key isn't tied to one workspace, so every request has to name it.
  defaultHeaders: env('ANTHROPIC_WORKSPACE_ID') ? { 'anthropic-workspace-id': env('ANTHROPIC_WORKSPACE_ID') } : undefined,
}));
export const hasClaude = () => !!env('ANTHROPIC_API_KEY');

type Opts = { /** The same instructions are sent again and again, so they are kept and cost less. */ keep?: boolean; /** Searches the web, at most this many times. */ web?: number; /** Whoever asks has another way of their own when this fails. */ alone?: boolean; /** Answers straight away, for things said in a conversation. */ quick?: boolean; effort?: 'low' | 'medium' | 'high'; eyes?: boolean; model?: keyof typeof PRICE; schema?: Record<string, unknown>; onText?: (soFar: string) => void };
/** The words of a request, for its trace. Pictures are left out. */
const wordsOf = (c: string | readonly { type: string }[] | undefined) => (!Array.isArray(c) ? String(c ?? '') : (c as Anthropic.Beta.BetaContentBlockParam[]).map((b) => (b.type === 'text' ? b.text : b.type === 'tool_use' ? toolWords(b) : b.type === 'tool_result' ? `[answer] ${typeof b.content === 'string' ? b.content : ''}` : b.type === 'thinking' ? '' : `[${b.type}]`)).filter(Boolean).join('\n'));
const toolWords = (b: { name: string; input: unknown }) => `[${b.name}] ${isPrivate(b.name) ? '[remembered]' : JSON.stringify(b.input)}`;
/** What a call cost, in dollars, also written into its trace. */
function cost(model: keyof typeof PRICE, u: Anthropic.Beta.BetaUsage, end: Ending): number {
  const written = u.cache_creation_input_tokens ?? 0, read = u.cache_read_input_tokens ?? 0;
  end.tokens = { in: u.input_tokens + written + read, out: u.output_tokens, read, written };
  return (end.usd = ((u.input_tokens + written * 1.25 + read * 0.1) * PRICE[model].in + u.output_tokens * PRICE[model].out) / 1e6 + (u.server_tool_use?.web_search_requests ?? 0) * 0.01);
}
type Content = string | Anthropic.Beta.BetaContentBlockParam[];
export const claude = async (label: string, system: string, content: Content, opts: Opts = {}): Promise<string> => (await ask(label, system, content, opts)).text;

/** After a failure the spare answers at once for a while, so that nobody waits for Claude to fail again and again. */
const REST = 30_000;
let restsUntil = 0;
/** Claude could not answer at all: too busy, no credit, no way there. Declining to answer is an answer, and never goes to the spare. */
const isOut = (e: unknown) => unreached(e) || (e instanceof Anthropic.APIError && !(e instanceof Anthropic.APIUserAbortError));
function rest(label: string, e: unknown) {
  // A request that is wrong in itself says nothing about the next one.
  if ((e as { status?: number }).status !== 400) restsUntil = Date.now() + REST;
  console.warn(`Claude could not answer (${label}), the spare does: ${(e as Error).message.slice(0, 160)}`);
}
/** How long the first sign of an answer may take, and how often it is asked again. */
const patience = (quick?: boolean) => ({ timeout: quick ? 8000 : 20_000, maxRetries: 1 });
const failed = (label: string, e: unknown) => console.warn(`Token Factory could not answer (${label}), Claude does: ${(e as Error).message.slice(0, 160)}`);
const spare = (label: string, system: string, turns: Turn[], need: Need): Promise<Answer> =>
  step(label, { kind: 'llm', by: 'sarvam', model: spareFor(turns, need), in: { messages: [{ role: 'system', content: system }, ...turns.map((t) => ({ role: t.role, content: wordsOf(t.content) }))] } }, async (end) => {
    const a = await instead(label, system, turns, need, end);
    end.out = { messages: [{ role: 'assistant', content: [a.text, ...a.uses.map(toolWords)].filter(Boolean).join('\n') }] };
    return a;
  });

export async function ask(label: string, system: string, content: Content, opts: Opts = {}): Promise<{ text: string; blocks: Anthropic.Beta.BetaContentBlock[] }> {
  let begun = false;
  const onText = opts.onText && ((t: string) => { begun = true; opts.onText!(t); });
  const once = () => askOnce(label, system, content, { ...opts, onText });
  const first = goesFirst(label), other = async (ms?: number) => ({ text: (await spare(label, system, [{ role: 'user', content }], { quick: opts.quick || opts.eyes, schema: opts.schema, onText, ms, model: first?.model })).text, blocks: [] });
  // The spare can't search the web.
  const has = !opts.web && !opts.alone;
  if (has && first) {
    try { return await other(patience(opts.quick).timeout); } catch (e) { if (begun || e instanceof BudgetError) throw e; failed(label, e); }
    return once();
  }
  if (Date.now() < restsUntil && !opts.web) { if (has) return other(); throw new Error('Claude is not answering just now.'); }
  try { return await once(); } catch (e) {
    let last = e;
    if (!begun && unreached(e)) {
      // There is no way out just now. It is asked again once there is.
      await net.open(60_000);
      try { return await once(); } catch (again) { last = again; }
    }
    if (begun || !isOut(last)) throw last;
    rest(label, last);
    if (has) return other();
    throw last;
  }
}
const askOnce = (label: string, system: string, content: Content, opts: Opts) => {
  const model = opts.model ?? (opts.eyes ? EYES : MODEL);
  return step(label, { kind: 'llm', by: 'anthropic', model, in: { messages: [{ role: 'system', content: system }, { role: 'user', content: wordsOf(content) }] } }, (end) => send(label, system, content, opts, model, end));
};
async function send(label: string, system: string, content: Content, opts: Opts, model: keyof typeof PRICE, end: Ending): Promise<{ text: string; blocks: Anthropic.Beta.BetaContentBlock[] }> {
  guard((model === EYES ? 0.005 : 0.12) + (opts.web ?? 0) * 0.02);
  const run = client().beta.messages.stream({
    model, max_tokens: opts.eyes ? 3000 : 16000, system: opts.keep ? [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }] : system,
    ...(model === EYES || model === SWIFT ? {} : { betas: ['server-side-fallback-2026-07-01' as const], fallbacks: 'default' as const }),
    output_config: { effort: opts.effort ?? 'low', ...(opts.schema ? { format: { type: 'json_schema' as const, schema: opts.schema } } : {}) },
    ...(opts.quick && model === SWIFT ? { thinking: { type: 'between_tools' } as never } : {}),
    ...(opts.quick && model === EYES ? { thinking: { type: 'disabled' as const } } : {}),
    // Called directly, without the extra step that filters results in code, because someone is waiting.
    ...(opts.web ? { tools: [{ type: 'web_search_20260318' as const, name: 'web_search' as const, max_uses: opts.web, allowed_callers: ['direct' as const] }] } : {}),
    messages: [{ role: 'user', content }],
  }, opts.web ? undefined : patience(opts.quick));
  run.on('text', () => end.first?.());
  if (opts.onText) {
    // What is written before a search is only the model thinking aloud, so it isn't passed on.
    let whole = '', open = !opts.web;
    run.on('text', (more) => { if (open) opts.onText!(whole += more); });
    if (opts.web) run.on('contentBlock', (b) => { if (b.type === 'web_search_tool_result') { open = true; if (whole) whole += '\n'; } });
  }
  const res = await run.finalMessage();
  record(`claude:${label}`, { usd: cost(model, res.usage, end) });
  end.out = { messages: [{ role: 'assistant', content: res.content.map((b) => (b.type === 'text' ? b.text : '')).join('') }] };
  if (res.stop_reason !== 'end_turn') throw new Error(`Claude stopped early: ${res.stop_reason}`);
  const after = opts.web ? res.content.findIndex((b) => b.type === 'web_search_tool_result') + 1 : 0;
  return { text: res.content.slice(after).map((b) => (b.type === 'text' ? b.text : b.type === 'web_search_tool_result' ? '\n' : '')).join(''), blocks: res.content };
}

export const DIAGRAM_RULES = `You are the best teacher in the world drawing on a board while you talk. Draw one picture as SVG that makes the idea obvious to someone who has never met it. Reply with the <svg> element only.

Canvas: viewBox="0 0 860 640". No background rectangle; the board behind it is a warm sand colour (#f7d98f).
Draw the real things: a recognisable book, table, car, person, leaf or coin, in simple flat shapes, not boxes with words in them. Then show the idea on top of them with bold arrows, sizes and movement.
Colours: ink #17132e for outlines and text, indigo #2f22c9 for the thing the idea is about (its arrows, its path), white #ffffff, marigold #ffc21a, sky #9bd0ff, leaf #2f9e6a, coral #f2643d, brown #a5683a for filling objects. The same thing keeps the same colour throughout. Nothing else.
Lines: 5 to 9 px, round caps. Text: font-size 28 to 42, font-weight 700, ink or indigo, at least 14 px clear of lines and other text, fully inside the canvas. Use only the labels you are given, spelled exactly, each once, right next to what they name.
It must be true: directions, angles, proportions and order. Bigger means more; equal amounts are drawn equal. One picture, big, filling the canvas, with nothing that doesn't help the idea. No title.
Decide the layout in a few words, use round whole-number coordinates, place things by eye, and start drawing at once. At most 24 elements, one scene.

Structure: groups <g data-part="1">, <g data-part="2"> and so on, one for each spoken line, in order. Each group holds only what that line introduces, so the picture builds up as it is spoken. Part 1 must already show the main object.
Movement: show motion and change by moving things, not by describing them. Put these on an element or an inner <g> (never on a data-part group, never together with transform):
- data-draw="1": the stroke draws itself. For arrows, paths and curves.
- data-move="x y": travels that far from where it is drawn, again and again. For a car driving, a ball falling, particles spreading.
- data-flow="1": a dashed line whose dashes run from its start to its end. For current, light, heat, water, money. Give it stroke-dasharray="18 14".
- data-turn="degrees": swings or turns around its own centre. For a wheel, a pendulum, a door.
- data-pulse="1": grows and shrinks slightly. For the one thing to look at now.
Never draw the face or likeness of a real, named person: show the things, the place or plain figures seen from behind.
Never draw faint copies to show motion; move the thing itself. Use movement on 1 to 4 things where the idea is about motion, flow or change. If the scene has something that is going somewhere (a lift, a car, a ball), it must move with data-move, together with everything on it. What stands still in reality stands still.
Allowed elements: g, path, line, rect, circle, ellipse, polyline, polygon, text, tspan. Draw arrowheads as small filled paths. No style, script, image, gradient, filter or animation tags.`;

export interface DiagramAsk { title: string; brief: string; labels: string[]; lines: string[]; quiz?: boolean; /** The learner guesses what happens before this line shows it. */ guess?: number }
export const diagramPrompt = (d: DiagramAsk) =>
  `${d.quiz ? 'This is the picture for a quiz question. Part 1 shows only the situation and must not give the answer away. Part 2 shows, on the same picture, why the answer is right, with one or two bold additions such as two equal arrows. At most 16 elements in all.\nQuestion: ' : 'Idea: '}${d.title}\nPicture to draw: ${d.brief}\nLabels: ${d.labels.map((l) => `"${l}"`).join(', ') || 'none'}\nSpoken lines:\n${d.lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}${d.guess ? `\nAfter line ${d.guess - 1} the learner guesses what will happen, and may draw it on this picture. The parts before part ${d.guess} must not show or hint at the outcome in any way: no arrow, path, label or movement that gives it away. Leave open space where the outcome will appear. Part ${d.guess} shows it clearly.` : ''}`;

/** Draws a diagram, checks it, and tries once more with the problems listed. Null when it still isn't right. */
export async function drawDiagram(d: DiagramAsk, onPart?: (svg: string) => void): Promise<string | null> {
  let note = '', shown = 0;
  /** Hands over each group of the picture as soon as it is complete. */
  const watch = onPart && ((soFar: string) => {
    const cut = soFar.lastIndexOf('</g>');
    if (cut <= shown) return;
    const svg = cleanSvg(soFar.slice(0, cut + 4) + '</svg>');
    if (svg) { shown = cut; onPart(svg); }
  });
  for (let n = 0; n < 2; n++) {
    const svg = cleanSvg(await claude('diagram', DIAGRAM_RULES, diagramPrompt(d) + note, { model: SKETCH, onText: n ? undefined : watch }));
    const bad = svg ? svgProblems(svg, d.lines.length) : ['It was not one complete <svg> element.'];
    if (svg && !bad.length) return svg;
    note = `\n\nYour last drawing had these problems, fix them:\n- ${bad.slice(0, 6).join('\n- ')}`;
  }
  return null;
}

export interface LoopTool { name: string; description: string; input_schema: Record<string, unknown> }
export interface ToolUse { id: string; name: string; input: unknown }
/**
 * The deep teacher's loop: it chooses tools, reads what came back, and goes on until it is done.
 * `run` carries out one tool and says what happened. When it answers `stop`, no further call is made.
 */
export async function loop(label: string, system: string, user: string, tools: LoopTool[], run: (t: ToolUse) => Promise<{ text: string; ok: boolean; stop?: boolean }>, opts: { rounds?: number; ms?: number; effort?: 'low' | 'medium' } = {}): Promise<{ rounds: number; tools: string[]; text: string; ended: 'done' | 'stopped' | 'rounds' | 'time' }> {
  const model = SKETCH, until = Date.now() + (opts.ms ?? 45_000), used: string[] = [], first = goesFirst(label);
  const messages: Turn[] = [{ role: 'user', content: user }];
  let text = '';
  for (let n = 1; ; n++) {
    guard(0.05);
    const left = until - Date.now();
    if (left <= 0) return { rounds: n - 1, tools: used, text, ended: 'time' };
    const byClaude = () => step(label, { kind: 'llm', by: 'anthropic', model, in: { messages: [{ role: 'system', content: system }, ...messages.map((m) => ({ role: m.role, content: wordsOf(m.content) }))] } }, async (end) => {
      const res = await client().beta.messages.stream({
        model, max_tokens: 6000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: opts.effort ?? 'low' },
        system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
        tools: tools as Anthropic.Beta.BetaTool[], messages: messages as Anthropic.Beta.BetaMessageParam[],
      }, { ...patience(), signal: AbortSignal.timeout(left) }).finalMessage();
      record(`claude:${label}`, { usd: cost(model, res.usage, end) });
      end.out = { messages: [{ role: 'assistant', content: res.content.map((b) => (b.type === 'text' ? b.text : b.type === 'tool_use' ? toolWords(b) : '')).filter(Boolean).join('\n') }] };
      return { content: res.content as Anthropic.Beta.BetaContentBlockParam[], stop_reason: res.stop_reason };
    });
    // The spare goes on from wherever Claude had come to.
    const bySpare = async () => {
      const a = await spare(label, system, messages, { tools, ms: Math.max(1000, until - Date.now()), model: first?.model });
      return { content: [...(a.text ? [{ type: 'text' as const, text: a.text }] : []), ...a.uses.map((u) => ({ type: 'tool_use' as const, ...u }))] as Anthropic.Beta.BetaContentBlockParam[], stop_reason: a.uses.length ? 'tool_use' : 'end_turn' };
    };
    const claudes = () => byClaude().catch((e) => { if (!isOut(e)) throw e; rest(label, e); return bySpare(); });
    const res = Date.now() < restsUntil ? await bySpare() : first ? await bySpare().catch((e) => { if (e instanceof BudgetError) throw e; failed(label, e); return claudes(); }) : await claudes();
    text = res.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
    if (res.stop_reason === 'end_turn') return { rounds: n, tools: used, text, ended: 'done' };
    if (res.stop_reason !== 'tool_use') throw new Error(`Claude stopped early: ${res.stop_reason}`);
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    let stop = false;
    // One after the other: a change to the plan has to be in place before something is taught with it.
    for (const b of res.content) if (b.type === 'tool_use') {
      used.push(b.name);
      const r = await run({ id: b.id, name: b.name, input: b.input });
      stop ||= !!r.stop;
      results.push({ type: 'tool_result', tool_use_id: b.id, content: r.text || 'Done.', ...(r.ok ? {} : { is_error: true }) });
    }
    if (stop) return { rounds: n, tools: used, text, ended: 'stopped' };
    if (n >= (opts.rounds ?? 4)) return { rounds: n, tools: used, text, ended: 'rounds' };
    // The model's own turn goes back exactly as it came.
    messages.push({ role: 'assistant', content: res.content }, { role: 'user', content: results });
  }
}
