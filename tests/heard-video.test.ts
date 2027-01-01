import { afterEach, describe, expect, it, vi } from 'vitest';
import { hearVideo, pieces } from '../server/heard-video.ts';
import { readVideo } from '../server/youtube.ts';

const key = vi.hoisted(() => ({ value: '' }));
vi.mock('../server/env.ts', async (load) => { const e = await load<typeof import('../server/env.ts')>(); return { ...e, ours: (n: string) => (n === 'GEMINI_API_KEY' ? key.value : e.ours(n)) }; });
vi.mock('../server/budget.ts', async (load) => ({ ...(await load<object>()), record: () => {}, guard: () => {} }));

describe('a video YouTube will not give a server', () => {
  const real = globalThis.fetch;
  afterEach(() => { globalThis.fetch = real; key.value = ''; });
  const answers = (reason: string, gemini: (url: string, body: any) => Response = () => new Response('', { status: 500 })) => {
    globalThis.fetch = (async (url: string, init?: any) => (String(url).includes('youtubei') ? Response.json({ playabilityStatus: { status: 'LOGIN_REQUIRED', reason } })
      : String(url).includes('oembed') ? Response.json({ title: 'Light' }) : gemini(String(url), JSON.parse(init.body)))) as typeof fetch;
  };
  const BOT = 'Sign in to confirm you’re not a bot';

  it('is not blamed on the video', async () => {
    answers(BOT); await expect(readVideo('jNQXAC9IVRw', 's1')).rejects.toThrow(/^YouTube videos can’t be read here/);
    answers('This is a private video'); await expect(readVideo('jNQXAC9IVRw', 's1')).rejects.toThrow(/^This video is private/);
  });
  it.each(['LOGIN_REQUIRED Please sign in', 'ERROR This video is unavailable', 'UNPLAYABLE The page needs to be reloaded.', 'ERROR '])('is read through Gemini whatever YouTube says to a server: %s', async (x) => {
    key.value = 'k'; vi.spyOn(console, 'error').mockImplementation(() => {});
    const [status, ...reason] = x.split(' '), words = JSON.stringify([5, 20, 40].map((n) => ({ at: `0:${String(n).padStart(2, '0')}`, text: 'Light moves through the air and then it meets the water.' })));
    for (const title of [true, false]) {
      globalThis.fetch = (async (url: string) => (String(url).includes('youtubei') ? Response.json({ playabilityStatus: { status, reason: reason.join(' ') } })
        : String(url).includes('oembed') ? (title ? Response.json({ title: 'Light' }) : new Response('', { status: 401 }))
        : Response.json(String(url).includes('countTokens') ? { promptTokensDetails: [{ modality: 'AUDIO', tokenCount: 60 * 32 }] } : { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: words }] } }] }))) as typeof fetch;
      expect(await readVideo('jNQXAC9IVRw', 's1')).toMatchObject({ name: title ? 'Light' : 'YouTube video', kind: 'video' });
    }
  });
  it('is read through Gemini when its captions come back empty', async () => {
    key.value = 'k'; vi.spyOn(console, 'error').mockImplementation(() => {});
    globalThis.fetch = (async (url: string) => (String(url).includes('youtubei') ? Response.json({ playabilityStatus: { status: 'OK' }, captions: { playerCaptionsTracklistRenderer: { captionTracks: [{ languageCode: 'en', baseUrl: 'https://www.youtube.com/api/timedtext?x=1' }] } } })
      : String(url).includes('timedtext') ? new Response('') : String(url).includes('oembed') ? Response.json({ title: 'Light' }) : new Response('{}', { status: 403 }))) as typeof fetch;
    await expect(readVideo('jNQXAC9IVRw', 's1')).rejects.toThrow(/has to be public/);
  });
  it('is read through Gemini in pieces, in order', async () => {
    key.value = 'k'; const asked: string[] = [];
    answers(BOT, (url, body) => {
      if (url.includes('countTokens')) return Response.json({ promptTokensDetails: [{ modality: 'AUDIO', tokenCount: 400 * 32 }] });
      const from = parseInt(body.contents[0].parts[0].videoMetadata.startOffset); asked.push(body.contents[0].parts[0].videoMetadata.endOffset);
      const at = (n: number) => `${Math.floor((from + n) / 60)}:${String((from + n) % 60).padStart(2, '0')}`;
      return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify([{ at: at(1), text: `Part ${from} begins with light moving through the air today.` }, { at: at(20), text: 'Then it meets water and slows down a lot.' }, { at: '99:00', text: 'Not in this piece.' }]) }] } }] });
    });
    const s = await readVideo('jNQXAC9IVRw', 's1');
    expect(asked).toEqual(['200s', '400s']);
    expect(s).toMatchObject({ kind: 'video', name: 'Light', videoId: 'jNQXAC9IVRw' });
    expect(s.moments!.map((m) => m.start)).toEqual([1, 20, 201, 220]);
    expect(s.moments!.every((m) => m.end > m.start) && !JSON.stringify(s).includes('Not in this')).toBe(true);
  });
  it('says so when Gemini cannot open it, or it is too long', async () => {
    key.value = 'k';
    answers(BOT, () => new Response('{}', { status: 403 })); await expect(readVideo('jNQXAC9IVRw', 's1')).rejects.toThrow(/has to be public/);
    answers(BOT, () => Response.json({ promptTokensDetails: [{ modality: 'AUDIO', tokenCount: 7300 * 32 }] })); await expect(readVideo('jNQXAC9IVRw', 's1')).rejects.toThrow(/longer than 2 hours/);
  });
  it('asks the other model when one is full', async () => {
    key.value = 'k'; const used: string[] = [];
    answers(BOT, (url) => {
      if (url.includes('countTokens')) return Response.json({ promptTokensDetails: [{ modality: 'AUDIO', tokenCount: 60 * 32 }] });
      used.push(url.match(/gemini-[\d.]+/)![0]);
      if (used.length === 1) return Response.json({ error: { details: [{ retryDelay: '20s' }] } }, { status: 429 });
      return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify([1, 12, 24, 40].map((n) => ({ at: `00:${String(n).padStart(2, '0')}`, text: 'Light moves in a straight line until it meets something.' }))) }] } }] });
    });
    expect((await readVideo('jNQXAC9IVRw', 's1')).moments!.length).toBeGreaterThan(2);
    expect(used).toEqual(['gemini-3.5', 'gemini-3.1']);
  });
  it('gets at most six pieces', () => { expect(pieces(60)).toEqual([[0, 60]]); expect(pieces(7200)).toHaveLength(6); expect(pieces(7200).at(-1)![1]).toBe(7200); });

  it('keeps the title when the words take longer than the title may', async () => {
    key.value = 'k'; const about = Response.json({ title: 'Light' });
    globalThis.fetch = (async (url: string) => {
      if (String(url).includes('oembed')) return about;
      if (String(url).includes('countTokens')) return Response.json({ promptTokensDetails: [{ modality: 'AUDIO', tokenCount: 32 * 60 }] });
      if (!about.bodyUsed) await about.body!.cancel(); // what its time limit does to an answer nobody has read
      return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '[{"at":"00:01","text":"Light bends."}]' }] } }] });
    }) as typeof fetch;
    expect((await hearVideo('aircAruvnKk')).title).toBe('Light');
  });
});
