/** Someone logged in with a made-up name asks broadly, tells that they know the subject, and the lesson is made anew for them. Real models and voice; the learner types.
 * `SAMJHAO_DATA=<the server's own folder> npx tsx e2e/level.ts <url> <out folder> [a language: says nothing at all]` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { Accounts } from '../server/accounts.ts';
import { Memory } from '../server/memory.ts';
const [url, out] = process.argv.slice(2), data = process.env.SAMJHAO_DATA!; fs.mkdirSync(out, { recursive: true });
const a = new Accounts(path.join(data, 'accounts.db')), m = new Memory(path.join(data, 'memory.db')), u = a.enter(`e2e-${Date.now()}`, 'Asha Rao', 'asha@example.test'), cookie = 'samjhao-login';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, defaultViewport: { width: 1440, height: 900 }, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=/dev/null'] });
await b.setCookie({ name: cookie, value: a.login(u.id), domain: new URL(url).hostname, path: '/', httpOnly: true });
const p = await b.newPage(), rest = (ms: number) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(), errors: string[] = []; let bad = 0, last = '', n = 0;
p.on('pageerror', (e: any) => errors.push(e.message));
await p.evaluateOnNewDocument(() => { (globalThis as any).__name = (f: unknown) => f; localStorage.setItem('samjhao:lang', new URLSearchParams(location.search).get('l') ?? 'en'); });
const at = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6), ok = (w: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', w, yes ? '' : JSON.stringify(more)); }, shot = (name: string) => p.screenshot({ path: `${out}/${++n}-${name}.png` as `${string}.png` });
const look = () => p.evaluate(() => { const q = (s: string) => document.querySelector(s)?.textContent?.trim() ?? ''; return { cls: (document.querySelector('.live')?.className ?? '').replace('live', '').trim(), cap: q('.caption'), h1: q('main h1'), id: location.hash.split('/')[2] ?? '' }; });
const heard: string[] = [];
const until = async (what: string, f: (l: Awaited<ReturnType<typeof look>>) => boolean, ms: number) => { for (const end = Date.now() + ms; Date.now() < end; await rest(80)) { const l = await look(), row = `[${l.cls}] ${l.h1.slice(0, 140)} | ${l.cap}`; if (row !== last) { console.log(at(), row); last = row; if (l.cap || l.h1) heard.push(l.cap || l.h1); } if (f(l)) return l; } throw new Error(`never: ${what}`); };
const say = async (t: string) => { console.log(at(), '>>', t); await p.keyboard.type(t[0]); await p.waitForSelector('.typing', { timeout: 4000 }); await p.type('.typing', t.slice(1)); await p.keyboard.press('Enter'); return Date.now(); };
try {
  if (process.argv[4]) {
    // The same question in another language, from someone who says nothing at all.
    await p.goto(`${url}/?l=${process.argv[4]}`); await p.waitForSelector('form'); await p.type('input[type=text]', 'investing in shares'); await rest(200); await p.click('form .go');
    await until('a question', (l) => /[?？]/.test(l.h1), 20_000); await until('first slide', (l) => /made|film/.test(l.cls) && !!l.h1, 60_000); await rest(6000); await shot('quiet'); ok('nothing is kept from silence', !m.skills(u.student).length, m.skills(u.student)); throw new Error('done');
  }
  await p.goto(url); await p.waitForSelector('form'); ok('is logged in', (await p.evaluate(async () => (await (await fetch('/api/me')).json()).user?.name)) === 'Asha Rao');
  await p.type('input[type=text]', 'investing in shares'); await rest(200); await p.click('form .go');
  const q1 = await until('first question', (l) => /\?/.test(l.h1), 20_000); await rest(4000); await shot('question');
  await say('I have been doing SIPs in mutual funds for ten years, but I have never picked a company myself');
  const q2 = await until('second question', (l) => /\?/.test(l.h1) && l.h1 !== q1.h1, 25_000); await rest(4500); await shot('second');
  const t = await say('I want to choose good companies on my own');
  const first = await until('first slide', (l) => /made|film/.test(l.cls) && !!l.h1, 90_000); console.log(`first slide ${((Date.now() - t) / 1000).toFixed(1)} s after the last answer`); await rest(5000); await shot('slide');
  await until('the address', (l) => !!l.id, 60_000);
  const l = await (await fetch(`${url}/api/lessons/${(await look()).id}`)).json(); console.log(l.steps.map((s: any) => `- ${s.idea}`).join('\n'));
  ok('the lesson does not start at what a share is', !/what (is )?a share|share is/i.test(l.steps[0].idea), l.steps[0].idea); ok('who it is for is not sent out', !('pitch' in l)); ok('stays in English', !heard.some((x) => /[\u0900-\u0dff]/.test(x)), heard.filter((x) => /[\u0900-\u0dff]/.test(x))); ok('the opening is told', l.intro.some((x: any) => heard.includes(x.caption)), l.intro); ok('says the name now and then, not all the time', heard.filter((x) => /Asha/.test(x)).length <= 3, heard); console.log('name said in', heard.filter((x) => /Asha/.test(x)));
  const k = m.skills(u.student); ok('their level is kept as they told it', k.length === 1 && k[0].level !== 'new' && k[0].said, k); console.log(JSON.stringify(k)); void q2; void first;
  await p.goto(`${url}/#/you`); await p.waitForSelector('.known select'); await rest(800); await shot('page'); ok('the page says where the name comes from', /from your Google account/.test(await p.$eval('.known', (e) => e.textContent!)));
} catch (e) { if ((e as Error).message !== 'done') { bad++; console.log('FAILED', (e as Error).message); await shot('failed').catch(() => {}); } }
console.log('ERRORS', errors.length ? errors.join('\n') : 'none', `\n${bad} failed`); await b.close(); process.exit(bad ? 1 : 0);
