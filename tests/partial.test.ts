import { expect, it } from 'vitest';
import { finished, finishedItems } from '../server/partial.ts';
import { labelPages } from '../server/sarvam.ts';

const full = JSON.stringify({ title: 'a "b" [c', lines: [{ say: 'one } ]' }, { say: 'two' }], n: 3, quiz: { ask: 'q' } });
it('hands over only finished pieces, at every cut point', () => {
  for (let i = 0; i <= full.length; i++) {
    const cut = full.slice(0, i), items = finishedItems<{ say: string }>(cut, 'lines'), quiz = finished<{ ask: string }>(cut, 'quiz');
    items.forEach((x, k) => expect(x.say).toBe(['one } ]', 'two'][k]));
    if (quiz) expect(quiz.ask).toBe('q');
  }
  expect(finishedItems(full, 'lines')).toHaveLength(2);
  expect(finishedItems(full.slice(0, full.indexOf('two')), 'lines')).toHaveLength(1);
  expect(finished(full, 'missing')).toBeUndefined();
});

const page = (num: number, label: string) => ({ num, label, ratio: 1, blocks: [] });
it('trusts printed page numbers only when they agree', () => {
  expect(labelPages([page(1, ''), page(2, '42'), page(3, '43')]).map((p) => p.label)).toEqual(['41', '42', '43']);
  expect(labelPages([page(1, '7'), page(2, '3')]).map((p) => p.label)).toEqual(['1', '2']);
});
