import type { PhraseKey } from '../../shared/phrases.ts';
import type { Judged, Lesson, Line, Progress, ReplyPart } from '../../shared/types.ts';

async function check(res: Response): Promise<Response> {
  if (res.ok) return res;
  const body = await res.json().catch(() => null) as { error?: string } | null;
  throw new Error(body?.error ?? 'The tutor can’t be reached. Check that it is running, then try again.');
}
const post = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

/** Calls `each` for every line of a reply as it arrives. */
async function read<T>(res: Response, each: (x: T) => void) {
  const from = (await check(res)).body!.getReader(), text = new TextDecoder();
  let rest = '';
  for (;;) {
    const { done, value } = await from.read();
    rest += text.decode(value, { stream: !done });
    const rows = rest.split('\n');
    rest = rows.pop()!;
    for (const r of rows) if (r) each(JSON.parse(r));
    if (done) { if (rest) each(JSON.parse(rest)); return; }
  }
}

export interface Where { step: number; stage: string; line: string; history: { heard: string; said: string }[] }

export const api = {
  async create(input: { text: string; lang: string; files: File[] }, each: (p: Progress) => void, signal: AbortSignal) {
    const form = new FormData();
    form.append('text', input.text);
    form.append('lang', input.lang);
    input.files.forEach((f) => form.append('files', f));
    await read<Progress>(await fetch('/api/lessons', { method: 'POST', body: form, signal }), each);
  },
  lesson: async (id: string) => (await check(await fetch(`/api/lessons/${id}`))).json() as Promise<Lesson>,
  phrases: async (lang: string) => (await check(await fetch(`/api/phrases/${lang}`))).json() as Promise<Record<PhraseKey, Line>>,
  async reply(id: string, heard: string, at: Where, each: (p: ReplyPart | { part: 'error' }) => void, signal: AbortSignal) {
    await read(await fetch(`/api/lessons/${id}/reply`, { ...post({ heard, ...at }), signal }), each);
  },
  judge: async (id: string, step: number, heard: string) => (await check(await fetch(`/api/lessons/${id}/judge`, post({ step, heard })))).json() as Promise<Judged>,
  /** The picture arrives in pieces. Each call has everything drawn so far, and null means it couldn't be drawn. */
  draw: async (id: string, slide: string, each: (svg: string | null) => void) => read<{ svg: string | null }>(await fetch(`/api/lessons/${id}/draw/${slide}`, { method: 'POST' }), (x) => each(x.svg)),
  speech: async (text: string, lang: string) => (await check(await fetch('/api/speech', post({ text, lang })))).blob(),
};
