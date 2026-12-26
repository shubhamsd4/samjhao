import { describe, expect, it } from 'vitest';
import { dropPicture, session } from '../server/session.ts';

describe('a camera picture', () => {
  it('is gone as soon as its answer is done, with what was read in it', () => {
    const s = session('drop', 'a'); s.frame = 'PICTURE'; s.sees = 'a page'; dropPicture(s, 'PICTURE');
    expect(JSON.stringify([...Object.values(session('drop', 'a'))])).not.toMatch(/PICTURE|a page/);
  });
  it('of a newer question stays until that one is answered', () => {
    const s = session('drop', 'b'); s.frame = 'NEW'; dropPicture(s, 'OLD'); expect(s.frame).toBe('NEW'); dropPicture(s, 'NEW'); expect(s.frame).toBeUndefined();
  });
  it('leaves nothing behind from a question without one', () => { const s = session('drop', 'c'); s.sees = 'x'; dropPicture(s, undefined); expect(s.sees).toBeUndefined(); });
});
