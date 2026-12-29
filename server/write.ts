import { claude, hasClaude } from './claude.ts';
import { chat, type Ask } from './sarvam.ts';

/** Claude's schemas don't take length limits, so those stay in the prompt and are checked in code. */
export const loosen = (s: any): any => Array.isArray(s) ? s.map(loosen)
  : s && typeof s === 'object' ? Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'maxItems' && k !== 'minItems').map(([k, v]) => [k, loosen(v)])) : s;

/** Lesson writing: Claude first because accuracy matters most here, Sarvam 105B when Claude can't be reached. */
export async function write<T>(a: Ask, onText?: (soFar: string) => void): Promise<T> {
  if (hasClaude() && process.env.SAMJHAO_WRITER !== 'sarvam') {
    try { return JSON.parse(await claude(a.label ?? 'write', a.system, a.user, { effort: 'low', schema: loosen(a.schema), onText, alone: true })) as T; }
    catch (e) { if ((e as Error).name === 'BudgetError') throw e; console.error('Claude failed, using Sarvam:', (e as Error).message.slice(0, 200)); }
  }
  return chat<T>(a);
}
