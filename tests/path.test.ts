/** The chapters are something to look at, never answers to pick from. */
import { createElement } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { expect, it } from 'vitest';
import { LANGUAGES } from '../shared/languages.ts';
import { words } from '../src/lib/words.ts';
import { Ahead, Along } from '../src/ui/Path.tsx';

const chapters = ['One', 'Two', 'Three'].map((idea, i) => ({ id: `i${i}`, idea, where: i ? '' : 'page 4' })) as any[];
it('lists what is coming, with nothing to press', () => {
  const x = html(createElement(Ahead, { chapters, t: words('hinglish') }));
  expect(x).toContain('Iske baad, 3 chapters'); expect(x).toContain('Page 4'); expect(x.match(/<li>/g)).toHaveLength(3); expect(x).not.toMatch(/<button|<a |tabindex/i);
});
it('shows what is done, where they are and what is left', () => {
  const x = html(createElement(Along, { chapters, at: 2, place: '2 of 3' }));
  expect([...x.matchAll(/<li[^>]*class="(\w*)"/g)].map((m) => m[1])).toEqual(['past', 'here', '']); expect(x).toContain('aria-label="2 of 3"'); expect(x).toContain('<b>Two</b>'); expect(x).not.toContain('<b>One</b>');
});
it('counts the chapters in every language', () => { for (const l of LANGUAGES) { const t = words(l.id); expect(t.ahead(4), l.id).toContain('4'); expect(t.ahead(1), l.id).toContain('1'); expect(t.ahead(4)).not.toContain('{'); expect(t.justSay).toBeTruthy(); } });
