import { afterEach, beforeEach, expect, test, vi } from 'vitest';
const pick = vi.hoisted(() => ({ best: 1, asked: 0 }));
vi.mock('../server/claude.ts', async (real) => ({ ...(await real<object>()), hasClaude: () => true, claude: async (label: string) => { if (label !== 'photo') throw new Error('no drawing in this test'); pick.asked++; return JSON.stringify({ best: pick.best, alt: 'A white marble building.' }); } }));
vi.mock('node:fs', async (real) => { const fs = await real<any>(); return { ...fs, default: { ...fs.default, writeFileSync: () => {}, mkdirSync: () => {} } }; });
import { findPhoto, isOpen, kindOf, plain, PHOTO_FILE } from '../server/photos.ts';
import { pagesIn, sitesNamed } from '../server/web.ts';
import { draw, toVisual } from '../server/lesson.ts';
import type { MadeSlide } from '../shared/types.ts';

const JPG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, ...Array(60).fill(1)]);
const page = (over: any = {}, meta: any = {}) => ({ index: over.index ?? 1, title: over.title ?? 'File:Taj.jpg', imageinfo: [{ mime: 'image/jpeg', width: 2000, height: 1200, thumbwidth: 960, thumbheight: 576, url: 'https://upload.wikimedia.org/a.jpg', thumburl: 'https://thumb.wikimedia.org/a.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Taj.jpg', ...over, extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' }, Artist: { value: '<a href="x">Asha</a>' }, ObjectName: { value: 'Taj Mahal' }, ...meta } }] });
let pages: any[], image: () => Response | Promise<Response>, search: (() => Response)[], calls: string[];
beforeEach(() => {
  Object.assign(pick, { best: 1, asked: 0 }); pages = [page()]; image = () => new Response(JPG); search = []; calls = [];
  vi.stubGlobal('fetch', async (u: string | URL) => { const url = String(u); calls.push(url); return url.includes('api.php') ? (search.shift()?.() ?? Response.json({ query: { pages } })) : image(); });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const ask = { search: 'Taj Mahal Agra', shows: 'The Taj Mahal', title: 'Taj Mahal' };

test('only licences that allow use and changes are taken', () => {
  for (const l of ['Public domain', 'CC0', 'CC BY 2.0', 'CC BY-SA 4.0', 'CC BY-SA 3.0 de', 'PD-old']) expect(isOpen(l), l).toBe(true);
  for (const l of ['CC BY-NC 2.0', 'CC BY-ND 4.0', 'CC BY-NC-SA 3.0', 'Fair use', 'GFDL', 'All rights reserved', '']) expect(isOpen(l), l).toBe(false);
});
test('a photo comes with its maker, licence and page', async () => {
  expect(await findPhoto(ask)).toMatchObject({ title: 'Taj Mahal', by: 'Asha', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', page: 'https://commons.wikimedia.org/wiki/File:Taj.jpg', alt: 'A white marble building.', file: expect.stringMatching(PHOTO_FILE) });
});
test('a photo whose licence needs a name, but has none, is left out', async () => { pages = [page({}, { Artist: { value: '' } })]; expect(await findPhoto(ask)).toBeNull(); expect(pick.asked).toBe(0); });
test('nothing is fetched from any other host', async () => { pages = [page({ thumburl: 'https://evil.example/a.jpg' })]; expect(await findPhoto(ask)).toBeNull(); expect(calls.some((c) => c.includes('evil'))).toBe(false); });
test('a file that is not really a picture is refused', async () => { image = () => new Response('<html>not a photo</html>', { headers: { 'content-type': 'image/jpeg' } }); expect(await findPhoto(ask)).toBeNull(); });
test('a file that is too big is refused, whatever its header says', async () => { image = () => new Response(new Uint8Array(7 * 1024 * 1024).fill(0xff)); expect(await findPhoto(ask)).toBeNull(); });
test('one failed download does not lose the others', async () => {
  pages = [page(), page({ index: 2, thumburl: 'https://thumb.wikimedia.org/b.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:B.jpg' })];
  let n = 0; image = () => { if (!n++) throw new Error('timed out'); return new Response(JPG); };
  expect((await findPhoto(ask))?.page).toContain('File:B.jpg');
});
test('a busy search is tried again', async () => { search = [() => Response.json({ error: { code: 'cirrussearch-too-busy-error' } })]; expect(await findPhoto(ask)).not.toBeNull(); });
test('a photo already in the lesson is not used twice', async () => { expect(await findPhoto(ask, ['https://commons.wikimedia.org/wiki/File:Taj.jpg'])).toBeNull(); });
test('without a suitable photo the slide turns into its drawing', async () => {
  pick.best = 0;
  const visual = toVisual({ type: 'photo', items: ['Taj'], values: [], values2: [], names: [], unit: '', formula: '', brief: 'A dome', search: 'Taj Mahal', shows: 'The Taj Mahal' } as any);
  expect(visual.type).toBe('photo');
  const s: MadeSlide = { id: 'x', kind: 'made', title: 'Taj', visual, lines: [{ say: 'a', caption: 'a', focus: [] }] };
  await draw(s).catch(() => {});
  expect(s.visual).toMatchObject({ type: 'diagram', brief: 'A dome' });
});
test('small helpers', () => { expect(plain('<b>A</b> &amp; <i>B</i>')).toBe('A & B'); expect(kindOf(new Uint8Array([1, 2, 3]))).toBeNull(); expect(PHOTO_FILE.test('../../.env.local')).toBe(false); });
test('a source has to be a page the search returned', () => {
  const pages = pagesIn([{ type: 'web_search_tool_result', content: [{ url: 'https://www.isro.gov.in/a', title: 'Missions | ISRO' }, { url: 'javascript:alert(1)', title: 'x' }] }] as any);
  expect(pages).toEqual([{ name: 'ISRO', title: 'Missions | ISRO', url: 'https://www.isro.gov.in/a' }]);
  expect(sitesNamed('FROM: https://www.isro.gov.in/a/ https://made-up.com/b\nSAY: x', pages)).toEqual(pages);
  expect(sitesNamed('FROM: none\nSAY: x', pages)).toEqual([]);
});
