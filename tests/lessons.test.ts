import fs from 'node:fs';
import { expect, test } from 'vitest';
import { LANGUAGES } from '../shared/languages.ts';
import { CARDS, EVERY, FRONT, inSubject, SUBJECTS } from '../shared/lessons.ts';
import { BODIES, bodyFor } from '../shared/play/bodies.ts';
import { guideFor } from '../server/lesson.ts';
import { seek, type Library } from '../src/lib/library.ts';

const at = (path: string) => new URL(`../${path}`, import.meta.url), read = (id: string): Library => JSON.parse(fs.readFileSync(at(`src/lib/library/${id}.json`), 'utf8'));
test('every 3D model has one ready lesson, with a picture and a place in a subject', () => {
  expect(Object.values(CARDS).map((c) => c.model).sort()).toEqual(Object.keys(BODIES).sort());
  expect([...EVERY].sort()).toEqual(Object.keys(CARDS).sort());
  for (const id of EVERY) expect(fs.existsSync(at(`public/lessons/${id}.svg`)), id).toBe(true);
  for (const s of SUBJECTS) for (const id of s.first) expect(inSubject(s)).toContain(id);
  for (const id of FRONT) expect(EVERY).toContain(id);
});
test.each(LANGUAGES)('the ready lessons are whole in $id', (l) => {
  const lib = read(l.id), en = read('en'), own = new RegExp(`\\p{Script=${l.script}}`, 'u');
  for (const part of ['ui', 'subjects', 'chapters', 'lessons'] as const) expect(Object.keys(lib[part]).sort()).toEqual(Object.keys(en[part]).sort());
  expect(Object.keys(lib.lessons).sort()).toEqual(Object.keys(CARDS).sort());
  for (const [k, x] of Object.entries(en.ui)) expect((lib.ui[k as 'all'].match(/\{\w+\}/g) ?? []).sort(), k).toEqual((x.match(/\{\w+\}/g) ?? []).sort());
  for (const [id, x] of Object.entries(lib.lessons)) { expect(x, id).toHaveLength(5); expect(new Set(x).size, id).toBe(5); }
  const all = [...Object.values(lib.ui), ...Object.values(lib.subjects), ...Object.values(lib.chapters), ...Object.values(lib.lessons).flat()];
  expect(all.filter((x) => !x.trim())).toEqual([]);
  if (l.id !== 'hinglish') expect(all.filter((x) => !own.test(x) && !/^[\d, ]+$/.test(x) && !/^(DNA|\{n\})$/.test(x))).toEqual([]);
});
test('a lesson is found by its name in any of the languages they mix, however it is spelled', () => {
  expect(seek(read('ta'), 'volcano')).toContain('volcano'); expect(seek(read('hinglish'), 'jwaalamukhi')).toContain('volcano'); expect(seek(read('hi'), 'दिल')).toContain('heart'); expect(seek(read('en'), 'xyzzy')).toEqual([]);
});
test('the 3D model of the chosen lesson wins over one that the words would find', () => {
  expect(bodyFor('human heart')).toBe(BODIES.heart);
  expect(guideFor('human heart', 'en', 'volcano')).toBe(guideFor('nothing at all', 'en', 'volcano')); expect(guideFor('human heart', 'en', 'volcano')).not.toBe(guideFor('human heart', 'en'));
});
