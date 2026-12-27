/** Something more is asked for once the lesson is over: the page says that it is over, and begins what was added. */
import { afterEach, expect, it, vi } from 'vitest';
import type { Step } from '../shared/types.ts';
import { lessonOf, line, start, upTo } from './fake.ts';
afterEach(() => { vi.useRealTimers(); });

it('begins the new idea instead of saying goodbye again', async () => {
  const more = lessonOf(2).steps[1], stages: string[] = [], lesson = lessonOf(1);
  const x = start(lesson, { reply: async (_i, _heard, at, each) => {
    stages.push(at.stage); const l = line('I WILL ADD IT');
    each({ part: 'line', line: l }); each({ part: 'steer', wishes: [], lang: lesson.lang, steps: [...x.t.state.lesson!.steps, structuredClone(more) as Step] } as never);
    each({ part: 'end', reply: { do: 'answer', heard: '', lines: [l], slides: [], from: 'made', ...(at.stage === 'done' ? { then: 'goto', to: more.id } : {}) } as never });
  } });
  await x.waits('quiz'); x.t.pick(0); await upTo(() => x.t.state.view.kind === 'done' && x.t.state.mode === 'wait', 'the end');
  await x.say('Ab sunset bhi padhao'); await upTo(() => x.voice.said.includes('i2 line 1'), 'the new idea');
  expect(stages).toEqual(['done']);
});
