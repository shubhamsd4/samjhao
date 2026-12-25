import { realColours } from '../shared/colours.ts';
/** Lets through only plain drawing markup, so a generated diagram can never run code or load anything. */
const TAGS = new Set(['svg', 'g', 'path', 'line', 'rect', 'circle', 'ellipse', 'polyline', 'polygon', 'text', 'tspan', 'defs', 'marker', 'title']);
const ATTRS = new Set(['viewbox', 'd', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'dx', 'dy', 'width', 'height', 'points', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'stroke-dasharray', 'opacity', 'fill-opacity', 'transform', 'text-anchor', 'dominant-baseline', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'id', 'data-part', 'data-draw', 'data-move', 'data-flow', 'data-turn', 'data-pulse', 'marker-end', 'marker-start', 'markerwidth', 'markerheight', 'refx', 'refy', 'orient', 'markerunits']);
const CASED: Record<string, string> = { viewbox: 'viewBox', markerwidth: 'markerWidth', markerheight: 'markerHeight', refx: 'refX', refy: 'refY', markerunits: 'markerUnits' };

export function cleanSvg(raw: string): string | null {
  const start = raw.search(/<svg[\s>]/i), stop = raw.toLowerCase().lastIndexOf('</svg>');
  if (start < 0 || stop < start) return null;
  const body = raw.slice(start, stop + 6).replace(/<!--[\s\S]*?-->/g, '').replace(/<(style|script|foreignObject)[\s\S]*?<\/\1>/gi, '');
  const open: string[] = [];
  let ok = true;
  const out = body.replace(/<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|</g, (all, close: string, name: string, rest: string) => {
    if (!name) return '&lt;';
    const tag = name.toLowerCase();
    if (!TAGS.has(tag)) return '';
    if (close) { if (open.pop() !== tag) ok = false; return `</${tag}>`; }
    const self = /\/\s*$/.test(rest);
    if (!self) open.push(tag);
    const attrs: string[] = [];
    for (const m of rest.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      const key = m[1].toLowerCase(), value = m[2] ?? m[3];
      if (!ATTRS.has(key) || (key === 'data-move' && !/^-?\d+ -?\d+$/.test(value)) || (key === 'data-turn' && !/^-?\d+$/.test(value)) || /javascript:|url\((?!#)|[<>]/i.test(value)) continue;
      attrs.push(` ${CASED[key] ?? key}="${value.replace(/"/g, '&quot;')}"`);
    }
    return `<${tag}${tag === 'svg' ? ' xmlns="http://www.w3.org/2000/svg"' : ''}${attrs.join('')}${self ? '/' : ''}>`;
  });
  return ok && !open.length ? realColours(out) : null;
}

export function svgProblems(svg: string, parts: number): string[] {
  const bad: string[] = [];
  const box = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  if (!box) return ['The svg needs viewBox="0 0 860 640".'];
  const [w, h] = [Number(box[1]), Number(box[2])];
  const found = new Set([...svg.matchAll(/data-part="(\d+)"/g)].map((m) => Number(m[1])));
  for (let i = 1; i <= parts; i++) if (!found.has(i)) bad.push(`There is no <g data-part="${i}">.`);
  // Text outside any transform must stay inside the picture.
  if (!/transform=/.test(svg)) for (const m of svg.matchAll(/<text([^>]*)>([\s\S]*?)<\/text>/g)) {
    const at = (k: string) => Number(m[1].match(new RegExp(`\\b${k}="([-\\d.]+)"`))?.[1] ?? NaN);
    const size = at('font-size') || 26, words = m[2].replace(/<[^>]+>/g, '').trim(), wide = words.length * size * 0.55, x = at('x'), y = at('y');
    const anchor = m[1].match(/text-anchor="(\w+)"/)?.[1] ?? 'start';
    const left = anchor === 'middle' ? x - wide / 2 : anchor === 'end' ? x - wide : x;
    if (left < -12 || left + wide > w + 12 || y < size * 0.6 || y > h) bad.push(`The text "${words}" runs outside the picture.`);
  }
  return bad;
}
