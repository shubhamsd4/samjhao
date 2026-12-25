import { LANGUAGES } from '../../shared/languages.ts';

/** Each language is listed by its own name. */
export function Language({ value, pick }: { value: string; pick: (id: string) => void }) {
  return <select aria-label="Language" value={value} onChange={(e) => pick(e.target.value)}>{LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>;
}
