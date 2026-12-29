/** A break in the internet just as a 3D model, or the part of the app that draws it, is loaded: it still comes. A newer version of the app put in place while a lesson is open: the page renews itself and the lesson is still there. A file that is gone is not answered with the start page.
 * Nothing is sent to a model, so it costs nothing. `npx tsx e2e/broken.ts <url> <out folder>` */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { BODIES, note, settle } from '../shared/play/bodies.ts';
const [url, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = BODIES.lungs, l = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../evals/fixtures/light.json'), 'utf8'));
Object.assign(l, { id: 'aaaaaa', kind: 'topic', intro: [], steps: l.steps.map((s: any) => ({ ...s, state: 'full', slide: { ...s.slide, kind: 'made', cite: undefined, visual: { type: 'model', body: b.id, shows: settle(b, [note(b, 'whole')]) } } })) });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let bad = 0; const ok = (what: string, yes: unknown, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
for (const what of ['app part', 'model file', 'new version']) {
  const p = await (await browser.createBrowserContext()).newPage(); let failed = 0, loads = 0, html = '';
  await p.setViewport({ width: 390, height: 844 }); await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url()), json = (x: unknown) => r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
    if (r.isNavigationRequest()) { loads++; if (what === 'new version' && loads === 1) return r.respond({ status: 200, contentType: 'text/html', body: html }); }
    if (what === 'new version' && loads === 1 && /old\.js/.test(u.pathname)) return r.respond({ status: 200, contentType: 'text/javascript', body: script });
    if (what === 'app part' && /assets\/Model-.*js/.test(u.pathname) && failed < 2) { failed++; return r.abort('internetdisconnected'); }
    if (what === 'new version' && loads === 1 && /assets\/Model-.*js/.test(u.pathname)) { failed++; return r.respond({ status: 404, body: '' }); }
    if (what === 'model file' && /lungs\.glb/.test(u.pathname) && failed < 2) { failed++; return r.abort('internetdisconnected'); }
    if (u.pathname === '/api/speech') return r.respond({ status: 404, body: '{}' });
    if (u.pathname.startsWith('/api/lessons')) return json(u.pathname.endsWith('/aaaaaa') ? l : null);
    return r.continue();
  });
  // The version that was open before: the same app under another name.
  const now = await (await fetch(url)).text(), main = now.match(/\/assets\/index-[\w-]+\.js/)![0]; html = now.replace(main, '/assets/index-old.js'); const script = await (await fetch(url + main)).text();
  await p.goto(`${url}/#/lesson/aaaaaa`); await p.waitForSelector('.big'); await p.click('.big');
  if (what === 'new version') { for (let i = 0; i < 40 && loads < 2; i++) await new Promise((r) => setTimeout(r, 500)); ok('new version: the page renews itself, once', loads === 2, loads); await p.waitForSelector('.big', { timeout: 15_000 }); ok('new version: the lesson is still there', p.url().endsWith('#/lesson/aaaaaa'), p.url()); await p.click('.big'); }
  ok(`${what}: the model comes after all`, await p.waitForSelector('.model.ready', { timeout: 30_000 }).then(() => true, () => false), { failed, loads }); ok(`${what}: it had failed first`, failed > 0);
  await p.screenshot({ path: `${out}/${what.replace(' ', '-')}.png` as `${string}.png` }); await p.close();
}
for (const [at, status] of [['/models/gone.glb', 404], ['/assets/gone.js', 404], ['/.env', 404], ['/some/page', 200], ['/', 200]] as const) { const r = await fetch(url + at); ok(`${at} is answered with ${status}`, r.status === status, r.status); }
await browser.close(); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
