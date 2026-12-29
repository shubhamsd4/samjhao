/** Not one idea of a lesson could be written: the page says so, and not that the lesson is over. */
import { afterEach, expect, it, vi } from 'vitest';
import { lessonOf, start, tick, upTo } from './fake.ts';
afterEach(() => { vi.useRealTimers(); });

it('says that the lesson could not be made when every idea is lost', async () => {
  const x = start(lessonOf(2, () => ({ state: 'dropped' })));
  await upTo(() => !!x.t.state.error, 'the message'); await tick(5000);
  expect(x.t.state.view.kind).toBe('prep');
});
it('still ends as usual when only one of the ideas is lost', async () => {
  const x = start(lessonOf(2, (_s, i) => (i ? { state: 'dropped' } : {})));
  await x.waits('quiz'); x.t.pick(0); await upTo(() => x.t.state.view.kind === 'done', 'the end');
  expect(x.t.state.error).toBe('');
});
