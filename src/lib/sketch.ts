import { realColours } from '../../shared/colours.ts';
/** What the learner guessed. `marks` are the lines they drew, in the picture's own coordinates. `svg` is the tutor's picture. */
export interface Guessed { text: string; marks: string[]; svg: string; before: number }

const PINK = '#d6145f';
/** The size of the tutor's picture, so a drawing on top of it lands in the same place. */
export const boxOf = (svg: string): [number, number] => { const m = svg.match(/viewBox="0 0 (\d+) (\d+)"/); return m ? [+m[1], +m[2]] : [860, 640]; };

async function paint(g: Guessed, parts: number): Promise<string> {
  const [w, h] = boxOf(g.svg), doc = new DOMParser().parseFromString(realColours(g.svg), 'image/svg+xml').documentElement;
  doc.querySelectorAll('[data-part]').forEach((x) => { if (Number(x.getAttribute('data-part')) > parts) x.remove(); });
  doc.setAttribute('width', String(w)); doc.setAttribute('height', String(h));
  for (const d of g.marks) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); Object.entries({ d, fill: 'none', stroke: PINK, 'stroke-width': '12', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }).forEach(([k, v]) => p.setAttribute(k, v)); doc.append(p); }
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas'), x = c.getContext('2d')!;
    c.width = 688; c.height = Math.round((688 * h) / w);
    x.fillStyle = '#f7d98f'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.75).split(',')[1];
  } finally { URL.revokeObjectURL(url); }
}
/** The learner's drawing before the outcome was shown, and on top of the outcome. */
export const snapshots = async (g: Guessed): Promise<string[]> => (g.marks.length && g.svg ? Promise.all([paint(g, g.before - 1), paint(g, 99)]) : []);
