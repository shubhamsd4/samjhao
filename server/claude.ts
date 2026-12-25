import Anthropic from '@anthropic-ai/sdk';
import { env } from './env.ts';
import { guard, record } from './budget.ts';
import { cleanSvg, svgProblems } from './svg.ts';

const MODEL = 'claude-opus-5-6';
/** Looks at the learner. It runs many times in a lesson, so it has to be quick and cost almost nothing. */
const EYES = 'claude-haiku-5-5';
const PRICE = { [MODEL]: { in: 4, out: 20 }, [EYES]: { in: 0.1, out: 0.5 } }; // dollars per million tokens

let made: Anthropic | null = null;
const client = () => (made ??= new Anthropic({
  apiKey: env('ANTHROPIC_API_KEY'),
  // The key isn't tied to one workspace, so every request has to name it.
  defaultHeaders: env('ANTHROPIC_WORKSPACE_ID') ? { 'anthropic-workspace-id': env('ANTHROPIC_WORKSPACE_ID') } : undefined,
}));
export const hasClaude = () => !!env('ANTHROPIC_API_KEY');

export async function claude(label: string, system: string, content: string | Anthropic.Beta.BetaContentBlockParam[], opts: { effort?: 'low' | 'medium' | 'high'; eyes?: boolean; schema?: Record<string, unknown>; onText?: (soFar: string) => void } = {}): Promise<string> {
  const model = opts.eyes ? EYES : MODEL;
  guard(opts.eyes ? 0.005 : 0.12);
  const run = client().beta.messages.stream({
    model, max_tokens: opts.eyes ? 3000 : 16000, system,
    ...(opts.eyes ? {} : { betas: ['server-side-fallback-2026-07-01' as const], fallbacks: 'default' as const }),
    output_config: { effort: opts.effort ?? 'low', ...(opts.schema ? { format: { type: 'json_schema' as const, schema: opts.schema } } : {}) },
    messages: [{ role: 'user', content }],
  });
  if (opts.onText) run.on('text', (_, soFar) => opts.onText!(soFar));
  const res = await run.finalMessage();
  const u = res.usage;
  record(`claude:${label}`, { usd: ((u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 1.25) * PRICE[model].in + u.output_tokens * PRICE[model].out) / 1e6 });
  if (res.stop_reason !== 'end_turn') throw new Error(`Claude stopped early: ${res.stop_reason}`);
  return res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
}

export const DIAGRAM_RULES = `You draw one teaching diagram as SVG for a slide. Reply with the <svg> element only.

Canvas: viewBox="0 0 860 640". No background rectangle; the slide behind it is sand coloured (#f7d98f).
Colours: ink #17132e for lines and text, indigo #2f22c9 for the thing the lesson is about, white #ffffff for filled areas, marigold #ffc21a sparingly. Nothing else.
Lines: 5 to 9 px, round caps. Text: font-size 26 to 40, font-weight 600, at least 14 px clear of lines and other text, fully inside the canvas. Use only the labels you are given, spelled exactly, each once.
Make it physically and mathematically correct: directions, angles, proportions and order must be right. One simple picture, big, filling the canvas. No title.
Draw like a teacher at a whiteboard: decide the layout in a few words, use round whole-number coordinates, place things by eye, and start drawing at once. Do not calculate exact geometry; the picture only has to look right and be true. At most 25 elements.
Structure: put the drawing in groups <g data-part="1">, <g data-part="2"> and so on, one for each spoken line, in order. Each group holds only what that line introduces, so the picture builds up as the tutor speaks. Add data-draw="1" to the main strokes that should draw themselves.
Allowed elements: g, path, line, rect, circle, ellipse, polyline, polygon, text, tspan. Draw arrowheads as small paths. No style, script, image, gradient, filter or animation.`;

export interface DiagramAsk { title: string; brief: string; labels: string[]; lines: string[] }
export const diagramPrompt = (d: DiagramAsk) =>
  `Slide title: ${d.title}\nPicture to draw: ${d.brief}\nLabels: ${d.labels.map((l) => `"${l}"`).join(', ') || 'none'}\nSpoken lines:\n${d.lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`;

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
    const svg = cleanSvg(await claude('diagram', DIAGRAM_RULES, diagramPrompt(d) + note, { onText: n ? undefined : watch }));
    const bad = svg ? svgProblems(svg, d.lines.length) : ['It was not one complete <svg> element.'];
    if (svg && !bad.length) return svg;
    note = `\n\nYour last drawing had these problems, fix them:\n- ${bad.slice(0, 6).join('\n- ')}`;
  }
  return null;
}
