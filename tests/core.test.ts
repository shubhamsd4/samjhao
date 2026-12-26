import { describe, expect, it } from 'vitest';
import { cleanSvg, svgProblems } from '../server/svg.ts';
import { isExactQuote, needsNativeScript } from '../server/words.ts';
import { readVideo, toMoments, videoId } from '../server/youtube.ts';
import { toVisual, tidyBlocks, shortQuote } from '../server/lesson.ts';
import { verdictFrom } from '../server/tutor.ts';
import type { Source } from '../shared/types.ts';

describe('diagram safety', () => {
  it('removes anything that can run or load', () => {
    const s = cleanSvg('Here: <svg viewBox="0 0 860 640" onload="x()"><script>alert(1)</script><style>*{}</style><g data-part="1"><path d="M0 0" onclick="a()" fill="url(http://x)"/><image href="http://x"/><a href="javascript:x"><text x="10" y="40">a &lt; b</text></a></g></svg> done')!;
    expect(s).not.toMatch(/script|onload|onclick|image|href|http:\/\/x|style/i);
    expect(s).toContain('data-part="1"');
  });
  it('rejects broken markup', () => { expect(cleanSvg('<svg viewBox="0 0 1 1"><g></svg>')).toBeNull(); expect(cleanSvg('no drawing')).toBeNull(); });
  it('notices missing parts and text outside the picture', () => {
    const p = svgProblems('<svg viewBox="0 0 860 640"><g data-part="1"><text x="840" y="50" font-size="30">far too long</text></g></svg>', 2);
    expect(p.join()).toMatch(/data-part="2"/); expect(p.join()).toMatch(/outside/);
  });
});

describe('quotes', () => {
  it('accepts only words that are in the source', () => {
    const src = 'As light enters the glass from air, the ray bends towards the normal.';
    expect(isExactQuote('the ray bends towards the normal', src)).toBe(true);
    expect(isExactQuote('the ray bends away from the normal', src)).toBe(false);
    expect(isExactQuote('ray', src)).toBe(false);
  });
});

it('spots Hindi written in Latin letters', () => {
  expect(needsNativeScript('Light mudti hai', 'hinglish')).toBe(true);
  expect(needsNativeScript('Light मुड़ती है', 'hinglish')).toBe(false);
  expect(needsNativeScript('Light bends to the normal', 'en')).toBe(false);
});

it.each([['https://www.youtube.com/watch?v=WUvTyaaNkzM&t=3', 'WUvTyaaNkzM'], ['youtu.be/WUvTyaaNkzM', 'WUvTyaaNkzM'], ['https://m.youtube.com/shorts/WUvTyaaNkzM', 'WUvTyaaNkzM'], ['https://youtube.com.evil.com/watch?v=WUvTyaaNkzM', null], ['https://youtube.com/@channel', null]])('video id of %s', (u, id) => expect(videoId(u as string)).toBe(id));

it('joins captions into sentence-sized moments', () => {
  const m = toMoments([{ start: 0, end: 4, text: 'Light is fast' }, { start: 4, end: 8, text: 'in air.' }, { start: 20, end: 24, text: '[MUSIC]' }, { start: 24, end: 26, text: 'Next part' }], 'v');
  expect(m.map((x) => x.text)).toEqual(['Light is fast in air.', 'Next part']);
});

const raw = { items: [], values: [], values2: [], names: [], unit: '', formula: '', brief: '' };
it('never draws a chart from numbers that do not line up', () => {
  expect(toVisual({ ...raw, type: 'compare', items: ['Air', 'Glass'], values: [3, 2] }).type).toBe('compare');
  expect(toVisual({ ...raw, type: 'compare', items: ['Air', 'Glass'], values: [3] }).type).toBe('points');
  expect(toVisual({ ...raw, type: 'chart', items: ['0', '10', '5'], values: [1, 2, 3] }).type).toBe('points');
});

it('keeps a figure together with its caption, on one page', () => {
  const b = (id: string, tag: string) => ({ id, tag, text: id, box: [0, 0, 1, 1] as [number, number, number, number] });
  const src: Source[] = [{ id: 's', kind: 'pdf', name: 'a', moments: [], pages: [{ num: 1, label: '1', ratio: 1, blocks: [b('p', 'paragraph'), b('f', 'image'), b('c', 'image-caption')] }, { num: 2, label: '2', ratio: 1, blocks: [b('z', 'paragraph')] }] }];
  expect(tidyBlocks(src, ['[p]', 'f', 'z'])!.ids).toEqual(['p', 'f', 'c']);
  expect(tidyBlocks(src, ['nope'])).toBeNull();
});

it('picks a whole sentence to quote', () => expect(shortQuote('Hm. The pencil is not bent, the light is. So')).toBe('The pencil is not bent, the light is.'));

it('marks an explanation only when both checks agree', () => {
  expect(verdictFrom([0.9, 0.8], [true, true], 0.1, false).verdict).toBe('yes');
  expect(verdictFrom([0.9, 0.1], [true, false], 0.1, false).verdict).toBe('partly');
  expect(verdictFrom([0.1, 0.1], [false, false], 0.1, false).verdict).toBe('no');
  expect(verdictFrom([0.9, 0.9], [true, true], 0.9, true).verdict).toBe('no');
});

describe('steering', async () => {
  const { rearrange } = await import('../server/tutor.ts'), { spokenIn } = await import('../shared/languages.ts');
  const steps = () => ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, state: 'planned' })) as any[];
  const go = (order: number[], out: number[], at = 1) => { const s = steps(); rearrange(s, at, order, out); return s.map((x) => x.id + (x.state === 'dropped' ? '-' : '')).join(' '); };
  it('puts later ideas first, and never touches earlier ones', () => { expect(go([4], [])).toBe('a b e c d'); expect(go([4, 0, 1, 9, 4, 3], [])).toBe('a b e d c'); expect(go([], [])).toBe('a b c d e'); });
  it('leaves ideas out', () => { expect(go([], [2])).toBe('a b c- d e'); expect(go([4], [3, 0])).toBe('a b e c d-'); });
  it('speaks each line in the language it is written in', () => {
    expect(spokenIn('Light glass में slow हो जाती है', 'hinglish')).toBe('hinglish'); expect(spokenIn('Light slows down when it enters the glass.', 'hinglish')).toBe('en');
    expect(spokenIn('ஒளி கண்ணாடியில் மெதுவாகும்', 'hinglish')).toBe('ta'); expect(spokenIn('Refraction!', 'hinglish')).toBe('hinglish'); expect(spokenIn('Light slows down in glass.', 'en')).toBe('en'); expect(spokenIn('प्रकाश धीमा होता है', 'en')).toBe('hi');
  });
});

it('YouTube refusing the server is not blamed on the video', async () => {
  const real = globalThis.fetch, says = (reason: string) => { globalThis.fetch = (async () => Response.json({ playabilityStatus: { status: 'LOGIN_REQUIRED', reason } })) as typeof fetch; };
  try {
    says('Sign in to confirm you’re not a bot'); await expect(readVideo('jNQXAC9IVRw', 's1')).rejects.toThrow(/^YouTube videos can’t be read here/);
    says('This is a private video'); await expect(readVideo('jNQXAC9IVRw', 's1')).rejects.toThrow(/^This video is private/);
  } finally { globalThis.fetch = real; }
});
