import fs from 'node:fs';
import { expect, test } from 'vitest';
import { LANGUAGES } from '../shared/languages.ts';
import { TEACHERS } from '../shared/teachers.ts';

const read = (id: string) => JSON.parse(fs.readFileSync(new URL(`../src/lib/page/${id}.json`, import.meta.url), 'utf8'));
const shape = (x: any): any => (Array.isArray(x) ? x.map(shape) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, shape(x[k])])) : x.trim() ? 'text' : 'empty');
const texts = (x: any): string[] => (typeof x === 'string' ? [x] : Object.values(x).flatMap(texts));

test.each(LANGUAGES)('the start page is whole in $id, for every teacher', (l) => {
  const p = read(l.id);
  expect(shape(p)).toEqual(shape(read('en')));
  expect(Object.keys(p.by).sort()).toEqual(TEACHERS.map((t) => t.id).sort());
  expect(JSON.stringify(p)).not.toContain('"empty"');
  expect(p.page.more[0]).toContain('{question}');
  expect(p.page.can[5]).toContain(String(LANGUAGES.length));
  expect(p.page.models).toHaveLength(4); expect(p.page.lesson).toContain('3D');
  for (const t of TEACHERS) { expect(p.by[t.id].lines).toHaveLength(4); }
  if (l.id === 'hinglish') return;
  // Every text is in the language's own script.
  const own = new RegExp(`\\p{Script=${l.script}}`, 'u');
  expect(texts(p).filter((x) => !own.test(x) && /\p{L}/u.test(x))).toEqual([]);
});
test('each teacher teaches in their own words', () => { for (const l of LANGUAGES) { const by = read(l.id).by; expect(new Set(TEACHERS.map((t) => by[t.id].lines.join())).size).toBe(TEACHERS.length); } });
