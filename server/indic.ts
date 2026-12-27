/**
 * Two more Sarvam services: Translate, for a line in a language the learner doesn't read, and embeddings, which find the right
 * passage in a long PDF even when the question is in another language than the page.
 */
import { language, type Lang } from '../shared/languages.ts';
import { guard, record } from './budget.ts';
import { sarvamKey } from './sarvam.ts';
import { step } from './smith.ts';

const BASE = 'https://api.sarvam.ai', wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function post<T>(path: string, body: unknown, tries = 3): Promise<T> {
  for (let n = 1; ; n++) {
    const res = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', 'api-subscription-key': sarvamKey() }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) }).catch((e) => { if (n >= tries) throw e; return null; });
    if (res?.ok) return await res.json() as T;
    if (res && (n >= tries || (res.status !== 429 && res.status < 500))) throw new Error(`Sarvam ${path} answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
    await res?.body?.cancel();
    await wait(400 * 2 ** n);
  }
}

const PER_LETTER = 20 / 10_000;
/** Mayura takes 1,000 letters at a time, so longer text is cut where a sentence ends. */
export function pieces(text: string, most = 950): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > most) {
    const part = rest.slice(0, most), end = Math.max(...['. ', '? ', '! ', '। ', '\n'].map((x) => part.lastIndexOf(x))), at = end > most / 3 ? end + 1 : part.lastIndexOf(' ') > 0 ? part.lastIndexOf(' ') : most;
    out.push(rest.slice(0, at).trim()); rest = rest.slice(at).trim();
  }
  return rest ? [...out, rest] : out;
}
/** Into the way the learner speaks: for Hinglish the English words stay English. */
export const translate = (text: string, lang: Lang, man = false): Promise<string> => step('translate', { kind: 'tool', by: 'sarvam', model: 'mayura:v1', in: { text, lang } }, async (end) => {
  const parts = pieces(text), inr = text.length * PER_LETTER;
  guard(inr / 85);
  const done = await Promise.all(parts.map((input) => post<{ translated_text: string }>('/translate', { input, source_language_code: 'auto', target_language_code: language(lang).tts, model: 'mayura:v1', mode: lang === 'hinglish' ? 'code-mixed' : lang === 'en' ? 'formal' : 'modern-colloquial', speaker_gender: man ? 'Male' : 'Female' })));
  record('translate', { inr }); end.inr = inr;
  const all = done.map((x) => x.translated_text.trim()).join(' ');
  if (!all) throw new Error('Nothing came back from Translate.');
  end.out = { text: all };
  return all;
});

export type Vector = number[];
const PER_TOKEN = 2 / 1_000_000;
/** What is searched, and what is looked for, are marked differently, as the model asks for. */
export const embed = (texts: string[], as: 'text' | 'query'): Promise<Vector[]> => step('embed', { kind: 'tool', by: 'sarvam', model: 'embeddinggemma-2', in: { n: texts.length, as } }, async (end) => {
  const input = texts.map((t) => (as === 'query' ? `task: search result | query: ${t.slice(0, 2000)}` : `title: none | text: ${t.slice(0, 6000)}`)), about = input.reduce((n, t) => n + t.length, 0) / 2 * PER_TOKEN;
  guard(about / 85);
  const out: Vector[] = [];
  for (let i = 0; i < input.length; i += 32) {
    const r = await post<{ data: { index: number; embedding: Vector }[] }>('/v2/embeddings', { model: 'embeddinggemma-2', input: input.slice(i, i + 32) });
    for (const d of r.data) out[i + d.index] = d.embedding;
  }
  record('embed', { inr: about }); end.inr = about;
  return out;
});
/** They all have length one, so this is how alike two of them are, up to 1. */
export const alike = (a: Vector, b: Vector) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i] * b[i]; return n; };
