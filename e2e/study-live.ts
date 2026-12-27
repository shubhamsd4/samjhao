/**
 * Talks to the real services through the real microphone path, with recorded clips, and plays the real video. It costs money: a few cents.
 * npx tsx e2e/study-live.ts <port> <pictures> <pdf> <folder with clips> <voice|video ...>
 */
import fs from 'node:fs';
import { kit, launch, read, rest, tally, watch, type Kit } from './study-kit.ts';

const [port, out, pdf, clips, ...groups] = process.argv.slice(2), url = `http://localhost:${port}`, b = await launch(true);
const hear = (k: Kit, name: string, loud = 1) => k.p.evaluate((x, l) => (window as any).__hear(x, l) as Promise<number>, fs.readFileSync(`${clips}/${name}.wav`).toString('base64'), loud);
const side = (k: Kit) => k.p.evaluate(() => (document.querySelector('.beside') as HTMLElement)?.innerText.replace(/\s+/g, ' ').slice(0, 260) ?? document.body.innerText.slice(0, 200));
/** Says it, and how long after the end of the clip something is true. */
async function say(k: Kit, name: string, what: string, f: () => Promise<unknown>, ms = 15_000) { const long = await hear(k, name); await rest(long * 1000); const t = Date.now(), ok = await k.until(`"${name}": ${what}`, f, ms); console.log(`     ${ok ? `${Date.now() - t} ms after they stopped` : 'never'} · ${await side(k)}`); }
/** Her own words: what the learner said stands in the same place. */
const hers = (k: Kit) => k.p.evaluate(() => !!document.querySelector('.says .line:not(.heard)') && !!document.querySelector('.drawing, .says .line:not(.heard)'));
const has = (k: Kit, s: string) => k.p.evaluate((x) => !!document.querySelector(x), s), page = (k: Kit) => k.text('.turner span');
const GROUPS: Record<string, () => Promise<void>> = {
  async voice() {
    const k = await kit(b, url, out, 'live-voice', { live: true }); await read(k, url, [pdf]); const t = Date.now(); await k.until('she greets them', () => has(k, '.says .line'), 40_000); console.log(`     ${Date.now() - t} ms · ${await side(k)}`); await rest(5000);
    const l = await k.line(1); await k.p.mouse.click(l.x, l.y); await k.until('she offers to explain the line', async () => (await has(k, '.chip')) && (await has(k, '.says .line'))); await rest(3500);
    await say(k, 'haan', 'she explains it', async () => (await hers(k)) && !/samjhaun\?/i.test(await k.caption())); await k.until('with a drawing', () => has(k, '.drawing svg'), 25_000); await k.shot('1');
    await hear(k, 'stop'); await rest(2600); console.log(`     after "ruko": ${await side(k)}`); await rest(1500);
    await say(k, 'why', 'a question is answered', () => hers(k)); await rest(9000); await k.shot('2');
    await say(k, 'next', 'the page turns', async () => /^Page 2 /.test(await page(k))); await say(k, 'quiz', 'the quiz starts', () => has(k, '.practice ol'), 25_000); await k.shot('3'); k.ok('no errors', !k.errors.length, k.errors);
  },
  async video() {
    // YouTube often plays nothing for a browser without a window. The player is then made up, and everything else stays real.
    const k = await kit(b, url, out, 'live-video', { live: true, player: true }); await watch(k, url); await k.until('the video is there', () => k.p.evaluate(() => !(document.querySelector('.bar button') as HTMLButtonElement)?.disabled && !!document.querySelector('.script li')), 40_000); await rest(6000);
    await k.p.evaluate(() => { const e = [...document.querySelectorAll<HTMLElement>('.script li')].map((li) => li.querySelector('button') ?? li); (e[Math.min(e.length - 1, 12)] as HTMLElement).click(); }); await rest(800); console.log('    ', await k.text('.bar'), '·', await side(k));
    if (await k.p.evaluate(() => !!document.querySelector('[aria-label="Play the video"]'))) await k.press('Play the video'); await k.until('it plays', () => k.p.evaluate(() => !!document.querySelector('[aria-label="Pause the video"]')), 12_000); const at = await k.text('.bar'); await rest(2500); k.ok('and the time moves', (await k.text('.bar')) !== at, at); await k.shot('1');
    const long = await hear(k, 'video', 0.5); await rest(Math.min(long, 22) * 1000 + 2000); k.ok('its own sound doesn’t stop it', await k.p.evaluate(() => !!document.querySelector('[aria-label="Pause the video"]')), await side(k)); console.log('    ', await k.text('.bar'), '·', await side(k)); await k.shot('2');
    await say(k, 'area', 'a question stops it and is answered', async () => (await k.p.evaluate(() => !!document.querySelector('[aria-label="Play the video"]'))) && (await hers(k))); await rest(7000); await k.shot('3'); console.log('    ', await side(k)); k.ok('no errors', !k.errors.length, k.errors);
  },
};
await Promise.all(groups.map((g) => GROUPS[g]().catch((e) => { tally.bad++; console.log('FAIL', g, 'stopped:', e.message.slice(0, 200)); })));
console.log(`${groups.join(' ')}: ${tally.good} fine, ${tally.bad} wrong`); await b.close();
