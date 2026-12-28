import { expect, test } from 'vitest';
import { LANGUAGES } from '../shared/languages.ts';
import { command } from '../shared/commands.ts';
import { langTag, SCREEN, words } from '../src/lib/words.ts';

const marks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
/** Names that stay in Latin letters everywhere. */
const NAMES = /\{\w+\}|PDF|YouTube|AI|3D/g;

test.each(LANGUAGES)('$id has every text, with its blanks, in its own script', (l) => {
  const t = SCREEN[l.id] as Record<string, string>, en = SCREEN.en as Record<string, string>;
  expect(Object.keys(t).sort()).toEqual(Object.keys(en).sort());
  const own = new RegExp(`^\\p{Script=${l.roman ? 'Latin' : l.script}}$`, 'u');
  for (const [k, v] of Object.entries(t)) {
    expect(v.trim(), k).toBeTruthy();
    expect(marks(v), k).toEqual(marks(en[k]));
    const wrong = [...v.replace(NAMES, '').replace('Google', '')].filter((c) => /\p{L}/u.test(c) && !own.test(c));
    expect(wrong, `${k}: ${v}`).toEqual([]);
    expect(v, k).not.toMatch(/(?![0-9])\p{Nd}/u);
  }
});

test('the server’s words for a place are said in the lesson’s language', () => {
  const t = words('hi');
  expect(t.where('page 41')).toBe('पेज 41');
  expect(t.where('Biology, page 41')).toBe('Biology का पेज 41');
  expect(t.where('4:05')).toBe('4:05');
  expect(t.nth(3, 8)).toBe('8 में से 3');
  expect([langTag('hinglish'), langTag('od'), langTag('ta')]).toEqual(['hi-Latn', 'or', 'ta']);
});

test('the tutor’s own messages are translated, and others are kept', () => {
  expect(words('ta').told(SCREEN.en.again)).toBe(SCREEN.ta.again);
  expect(words('ta').told('Something else')).toBe('Something else');
});

test.each(LANGUAGES)('$id: what the hints say to say is understood at once', (l) => {
  const t = SCREEN[l.id], said = (s: string) => command(s.match(/“(.+?)”/)![1]);
  expect(said(t.stop)).toBe('stop');
  expect(['go', 'next']).toContain(said(t.paused));
  expect(['go', 'next']).toContain(said(t.holding));
  expect(said(t.page)).toBe('back');
  expect(said(t.more)).toBe('go');
  expect(said(t.trying)).toBe('next');
});
