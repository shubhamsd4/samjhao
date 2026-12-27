/** What the tests of reading and watching by oneself share: a browser with a made-up camera and microphone, and a YouTube player that plays nothing. */
import fs from 'node:fs';
import puppeteer, { type Page } from 'puppeteer-core';

export const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const world = (port: number) => { const call = async (at: string, b?: object) => (await fetch(`http://localhost:${port + 1}${at}`, { method: 'POST', body: JSON.stringify(b ?? {}) })).json() as Promise<any>; return { say: (text: string, more: object = {}) => call('/say', { text, ...more }), set: (b: object) => call('/set', b), drop: () => call('/drop'), calls: () => call('/calls') as Promise<{ to: string; body: any }[]>, ears: () => call('/ears') }; };
const PLAYER = `(() => { class Player { constructor(el, o) { this.o = o; this.t = o.playerVars.start || 0; this.s = 5; this.f = document.createElement('iframe'); el.replaceWith(this.f); window.__player = this; setTimeout(() => { if (o.videoId === 'blockedvid1') return o.events.onError({ data: 150 }); o.events.onReady({ target: this }); }, 50); this.i = setInterval(() => { if (this.s === 1) this.t += 0.25; }, 250); }
  getIframe() { return this.f; } playVideo() { this.s = 1; } pauseVideo() { this.s = 2; } seekTo(t) { this.t = t; } getCurrentTime() { return this.t; } getDuration() { return 1024; } getPlayerState() { return this.s; } mute() {} destroy() { clearInterval(this.i); this.f.remove(); } }
  window.YT = { Player }; })();`;
/** `live`: the real services and the real YouTube may be reached. That costs money. */
export async function launch(live = false) {
  return puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--auto-accept-this-tab-capture', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--mute-audio', /** Nothing outside this computer is reached. */ ...(live ? [] : ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'])] });
}
export interface Kit { p: Page; ok(what: string, yes: unknown, more?: unknown): void; until(what: string, f: () => Promise<unknown>, ms?: number): Promise<boolean>; shot(n: string): Promise<unknown>; text(sel: string): Promise<string>; click(sel: string): Promise<void>; press(label: string): Promise<void>; line(n?: number): Promise<{ x: number; y: number; text: string }>; errors: string[]; me: string; type(t: string): Promise<void>; caption(): Promise<string> }
export const tally = { bad: 0, good: 0 };
export async function kit(b: Awaited<ReturnType<typeof launch>>, url: string, out: string, name: string, o: { w?: number; h?: number; touch?: boolean; text?: boolean; lang?: string; who?: string; noMedia?: string; ls?: Record<string, string>; me?: string; /** The real YouTube player, and a microphone that hears only what `__hear` plays into it. */ live?: boolean; /** With `live`: the made-up player all the same. */ player?: boolean } = {}): Promise<Kit> {
  fs.mkdirSync(out, { recursive: true });
  const p = await (await b.createBrowserContext()).newPage(), errors: string[] = [], me = o.me ?? `study-${name}-${Date.now()}`;
  p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text()); });
  await p.setViewport({ width: o.w ?? 1440, height: o.h ?? 900, hasTouch: !!o.touch, isMobile: !!o.touch });
  await p.evaluateOnNewDocument((set: Record<string, string>, none: string) => { (globalThis as any).__name = (f: unknown) => f; for (const [k, v] of Object.entries(set)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    const real = navigator.mediaDevices?.getUserMedia.bind(navigator.mediaDevices); if (none && real) navigator.mediaDevices.getUserMedia = (c) => ((none.includes('mic') && c?.audio) || (none.includes('cam') && c?.video) ? Promise.reject(new DOMException('no', none.includes('missing') ? 'NotFoundError' : 'NotAllowedError')) : real(c)); },
  { 'samjhao:student': me, 'samjhao:lang': o.lang ?? 'hinglish', 'samjhao:teacher': o.who ?? 'meera', ...(o.text ? { 'samjhao:text': '1' } : {}), ...o.ls }, o.noMedia ?? '');
  if (!o.live || o.player) await p.evaluateOnNewDocument(PLAYER);
  if (o.live) await p.evaluateOnNewDocument(() => {
    let c: AudioContext, out: MediaStreamAudioDestinationNode; const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (w) => { if (!w?.audio) return real(w); c ??= new AudioContext(); await c.resume(); out ??= c.createMediaStreamDestination(); return out.stream.clone(); };
    (window as any).__hear = async (b64: string, loud = 1) => { const b = await c.decodeAudioData(Uint8Array.from(atob(b64), (x) => x.charCodeAt(0)).buffer), s = c.createBufferSource(), g = c.createGain(); g.gain.value = loud; s.buffer = b; s.connect(g).connect(out); s.start(); return b.duration; };
  });
  const k: Kit = {
    p, errors, me,
    ok(what, yes, more = '') { if (yes) tally.good++; else tally.bad++; console.log(yes ? 'ok  ' : 'FAIL', `${name}: ${what}`, yes ? '' : JSON.stringify(more)); },
    async until(what, f, ms = 9000) { const end = Date.now() + ms; let last: unknown; do { try { last = await f(); } catch (e) { last = String(e); } if (last === true || (last && typeof last !== 'string')) { k.ok(what, true); return true; } await rest(80); } while (Date.now() < end); k.ok(what, false, { last, now: (await p.evaluate(() => document.querySelector('.beside')?.textContent ?? document.body.innerText)).slice(0, 300) }); await k.shot(`FAIL-${what.replace(/\W+/g, '-').slice(0, 40)}`); return false; },
    shot: (n) => p.screenshot({ path: `${out}/${name}-${n}.png` as `${string}.png` }),
    text: (sel) => p.$eval(sel, (e) => e.textContent ?? '').catch(() => ''), click: async (sel) => { await p.waitForSelector(sel, { timeout: 5000 }); await p.click(sel); },
    async press(label) { const h = await p.evaluateHandle((l) => [...document.querySelectorAll<HTMLElement>('button, a')].find((e) => e.offsetParent && (e.textContent?.trim() === l || e.getAttribute('aria-label') === l)) ?? null, label); const e = h.asElement(); if (!e) throw new Error(`No button "${label}"`); await (e as any).click(); },
    line: async (n = 0) => { const r = await p.evaluate(() => { const s = [...document.querySelectorAll<HTMLElement>('.sheet')].find((e) => e.querySelector('.hidden')!.textContent!.length > 40 && e.getBoundingClientRect().bottom > 260)!.getBoundingClientRect(); return { l: s.left, t: s.top, w: s.width, h: s.height }; }); return { x: r.l + r.w * 0.6, y: Math.max(130, r.t + r.h * 0.42) + n * 46, text: '' }; },
    type: async (t) => { await p.focus('.chat input'); await p.keyboard.type(t); await p.keyboard.press('Enter'); },
    caption: () => k.text('.says .line'),
  };
  return k;
}
/** From the start screen into the reading screen with a PDF. */
export async function watch(k: Kit, url: string, id = 'WUvTyaaNkzM') { await k.p.goto(url); await k.p.waitForSelector('.start input[type=text]'); await k.p.type('.start input[type=text]', `https://www.youtube.com/watch?v=${id}`); await k.p.waitForSelector('.how-learn'); await k.p.click('.how-learn button:nth-of-type(2)'); }
export async function read(k: Kit, url: string, files: string[]) { await k.p.goto(url); await k.p.waitForSelector('.start input[type=file]'); await ((await k.p.$('.start input[type=file]')) as any).uploadFile(...files); await k.p.waitForSelector('.how-learn'); await k.p.click('.how-learn button:nth-of-type(2)'); }
