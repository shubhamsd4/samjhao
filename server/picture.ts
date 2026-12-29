/** Makes the pictures of a scene that can be played with: the place, and each thing cut out by itself so that it can move. */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { guard, record } from './budget.ts';
import { DATA, ours } from './env.ts';

const MODEL = 'gpt-image-2.6-flare', IN = 8, OUT = 30; // dollars per million tokens
const DIR = path.join(DATA, 'play-pictures');
const LOOK = 'Premium photorealistic 3D educational render, soft daylight from the upper left, physically real materials, rich natural colour. Absolutely no text, letters, numbers, arrows, labels, logos or flags. No recognisable real person.';
const place = (x: string) => `${x}. Seen straight from the side at eye level, very wide and calm. The ground, floor or water of this same place runs on, flat, level and empty, to the lower edge of the picture: no table, ledge, step or second surface in front. The middle is empty: nothing stands there. ${LOOK}`;
/** A place that is itself what the idea is about. */
const world = (x: string) => `${x}. One wide, breathtaking view like a still from a nature documentary, seen from the side and a little above, everything that matters large and easy to make out, nothing cut off. ${LOOK}`;
const thing = (x: string) => `${x}. One whole object, nothing cut off, exact side view, upright and level, centred and filling most of the picture. Nothing else in the picture: no ground, no shadow, no water. Transparent background. ${LOOK}`;
const edit = (x: string, clear: boolean) => `Edit this exact picture. Keep the camera, framing, light, size and position of everything identical. Change only this: ${x}. ${clear ? 'Keep the transparent background, with no ground and no shadow. ' : ''}No text.`;

export const canDraw = () => !!ours('OPENAI_API_KEY');
const jobs = new Map<string, Promise<Buffer>>();
const file = (id: string) => path.join(DIR, `${id}.webp`);
const idOf = (...x: string[]) => createHash('sha256').update(['2', ...x].join('\n')).digest('hex').slice(0, 20);

async function draw(prompt: string, clear: boolean, from?: Buffer): Promise<Buffer> {
  const v: Record<string, unknown> = { model: MODEL, prompt, size: clear ? '1024x1024' : '1536x864', quality: 'low', output_format: 'webp', output_compression: 85, ...(clear ? { background: 'transparent' } : {}) };
  let body: FormData | string = JSON.stringify(v);
  if (from) { body = new FormData(); for (const [k, x] of Object.entries(v)) body.set(k, String(x)); body.set('image', new Blob([new Uint8Array(from)], { type: 'image/webp' }), 'a.webp'); }
  for (let n = 0; ; n++) {
    guard(0.05);
    const r = await fetch(`https://api.openai.com/v1/images/${from ? 'edits' : 'generations'}`, { method: 'POST', headers: { authorization: `Bearer ${ours('OPENAI_API_KEY')}`, ...(from ? {} : { 'content-type': 'application/json' }) }, body, signal: AbortSignal.timeout(60_000) }).catch((e) => { if (n >= 2) throw e; return null; });
    // The line can drop for a moment. That is no reason to be without the picture.
    if (!r) { await new Promise((go) => setTimeout(go, 600)); continue; }
    const j: any = await r.json().catch(() => ({}));
    if (r.ok) { record('openai:play-picture', { usd: ((j.usage?.input_tokens ?? 0) * IN + (j.usage?.output_tokens ?? 0) * OUT) / 1e6 }); return Buffer.from(j.data[0].b64_json, 'base64'); }
    if (n || (r.status !== 429 && r.status < 500)) throw new Error(`Picture: ${r.status} ${String(j.error?.code ?? '')}`);
    await new Promise((go) => setTimeout(go, 1500));
  }
}
function start(id: string, work: () => Promise<Buffer>): Promise<Buffer> {
  let job = jobs.get(id);
  if (!job) {
    job = fs.existsSync(file(id)) ? fs.promises.readFile(file(id)) : work().then((b) => { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(file(id), b); return b; });
    jobs.set(id, job);
    // A picture that failed can be asked for again later.
    job.catch((e) => { console.error('play:', (e as Error).message); jobs.delete(id); });
  }
  return job;
}
/** Starts a picture, and the same one as it is later. Returns the names they can be fetched by. */
export function picture(kind: 'place' | 'world' | 'thing', words: string, later?: string): { src: string; src2?: string } {
  const clear = kind === 'thing', src = idOf(kind, words), first = start(src, () => draw(({ thing, place, world })[kind](words), clear));
  if (!later) return { src };
  const src2 = idOf(kind, words, later);
  start(src2, async () => draw(edit(later, clear), clear, await first));
  return { src, src2 };
}
/** Only pictures that this server has started or made. */
export const pictureOf = (id: string): Promise<Buffer> | null => (/^[a-f0-9]{20}$/.test(id) ? jobs.get(id) ?? (fs.existsSync(file(id)) ? fs.promises.readFile(file(id)) : null) : null);
