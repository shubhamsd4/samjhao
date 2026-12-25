/** The first picture comes late, and someone else is spoken to, in real Chrome. Voice and drawing are faked, so it is nearly free. `npx tsx e2e/late.ts <url> <out folder> <saved lesson id with a drawn first slide> [phone]` */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const [url, out, id, size = 'desktop'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const wav = (() => { const n = 8000 * 1.5, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; })();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0, art = '', first = '';
const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lesson = await (await fetch(`${url}/api/lessons/${id}`)).json() as any, slide = lesson.steps[0].slide;
art = slide.visual.svg; delete slide.visual.svg; delete slide.cite; first = slide.lines[0].caption; lesson.intro = [];
const p = await browser.newPage(); await p.setViewport(size === 'phone' ? { width: 390, height: 844 } : { width: 1231, height: 840 }); if (size === 'phone') await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; });
await p.setRequestInterception(true);
p.on('request', async (r) => {
  const u = new URL(r.url());
  if (u.pathname.startsWith('/api/speech')) return r.respond({ status: 200, contentType: 'audio/wav', body: wav });
  if (u.pathname === `/api/lessons/${id}` && r.method() === 'GET') return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(lesson) });
  if (u.pathname.includes('/draw/')) { await rest(7000); return r.respond({ status: 200, contentType: 'application/x-ndjson', body: JSON.stringify({ svg: art }) + '\n' }).catch(() => {}); }
  if (u.pathname.endsWith('/log')) return r.respond({ status: 200, body: '{}' });
  return r.continue();
});
const cap = () => p.$eval('.caption', (e) => (e as HTMLElement).innerText).catch(() => '');
const until = (f: string, ms: number) => p.waitForFunction(f, { timeout: ms }).then(() => true, () => false);
await p.goto(`${url}/#/lesson/${id}`); await p.waitForSelector('.big'); await p.click('.big');
ok('the drawing is on its way', await until(`!!document.querySelector('.sketching')`, 15_000));
ok('the teacher says so', await until(`/\\bban|draw/i.test(document.querySelector('.caption')?.innerText ?? '')`, 5000), await cap()); await p.screenshot({ path: `${out}/late-${size}.png` as `${string}.png` });
await rest(2000); ok('and does not talk about it yet', !!(await p.$('.sketching')) && (await cap()) !== first, await cap());
ok('the picture comes', await until(`!!document.querySelector('.art svg')`, 8000));
ok('and then it is explained', await until(`document.querySelector('.caption')?.innerText === ${JSON.stringify(first)}`, 3000), [await cap(), first]);
const ask = 'Rahul, darwaza khol de yaar, koi aaya hai', caps = new Set<string>(), lines = slide.lines.map((x: any) => x.caption);
await p.keyboard.press('R'); await p.waitForSelector('.typing'); await p.type('.typing', ask.slice(1)); await p.keyboard.press('Enter');
for (let i = 0; i < 40; i++) { caps.add(await cap()); await rest(100); }
const other = [...caps].filter((c) => c && !lines.includes(c) && !lines.some((l: string) => l.includes(c)) && !ask.includes(c));
ok('talk to someone else is not answered', !other.length, other);
await browser.close(); console.log(bad ? `${bad} failed` : 'All passed'); process.exit(bad ? 1 : 0);
