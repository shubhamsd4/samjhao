/** The heart in 3D while reading by oneself: in an answer and in a quiz. Free, with e2e/study-server.sh. `npx tsx e2e/study-model.ts <port> <out folder> <a pdf about the heart>` */
import { kit, launch, read, rest, world } from './study-kit.ts';
const [port, out, pdf] = process.argv.slice(2), url = `http://localhost:${port}`, set = (x: object) => fetch(`http://localhost:${Number(port) + 1}/set`, { method: 'POST', body: JSON.stringify(x) }).then((r) => r.text()), b = await launch(); void world;
const HI = 'SOURCE: none\nQUOTE: none\nDO: model | lv open=100; aortic\nSAY: दिल का यह हिस्सा खून को पूरे शरीर में भेजता है।\nSHOW: यह left ventricle है, इसकी दीवार सबसे मोटी है।\nSHOW: यहाँ से खून aorta में जाता है।';
const MR = 'SOURCE: none\nQUOTE: none\nDO: model | lv\nSAY: हा हृदयाचा भाग आहे आणि तो रक्त पाठवतो.\nSHOW: हे आहे left ventricle.';
let bad = 0;
for (const [name, w, h] of [['computer', 1280, 800], ['phone', 390, 844]] as const) {
  await set({ rows: [MR, HI], shows: ['whole', 'lv open=100'] });
  const k = await kit(b, url, out, name, { w, h, touch: name === 'phone', text: true });
  await read(k, url, [pdf]); await k.p.waitForFunction(() => (document.querySelector('.sheet .hidden')?.textContent ?? '').length > 40, { timeout: 30_000 }); await rest(1200);
  const t0 = Date.now(); await k.type('left side ki deewar moti kyun hai?');
  await k.until('the heart is there', async () => !!(await k.p.$('.answer .model.ready')), 12_000); console.log(`     after ${Date.now() - t0} ms`);
  await k.until('the last part has its name', async () => /aort/i.test(await k.text('.answer .tag span')), 8000);
  const said = await k.text('.answer .lines'); k.ok('no Marathi was shown', !/aahe|आहे/.test(said) && /dil/i.test(said), said);
  await rest(1800); await k.shot('1-answer');
  const KEEP = 'DO: remember | plan: Has a physics exam on Friday\n'; await set({ rows: [`${KEEP}SAY: हा हृदयाचा भाग आहे आणि तो रक्त पाठवतो.`, `${KEEP}SAY: ठीक है, याद रखूँगी।`] });
  await k.type('yaad rakhna, Friday ko physics exam hai'); await k.until('what they asked to keep is saved', async () => /physics exam/.test(await (await fetch(`${url}/api/student`, { headers: { 'x-student': k.me } })).text()), 6000); await rest(1200);
  await set({ shows: ['whole', 'lv open=100'] }); const kept = (await (await fetch(`${url}/api/student`, { headers: { 'x-student': k.me } })).text()).split('physics exam').length - 1; k.ok('it is saved once', kept === 1, String(kept));
  await k.press('Quiz me'); await k.until('the quiz has the heart', async () => !!(await k.p.$('.q.seen .model.ready')), 12_000);
  k.ok('nothing is named before the answer', !(await k.p.$('.q.seen .tag'))); await rest(1200); await k.shot('2-ask');
  await k.click('.q.seen ol button'); await k.until('the answer lights up its part', async () => !!(await k.p.$('.q.seen .tag')), 5000); await rest(1500); await k.shot('3-shown');
  k.ok('nothing sticks out', await k.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.q.seen *')].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)));
  k.ok('no errors', !k.errors.length, k.errors.join('; ')); if (k.errors.length) bad++;
}
await b.close();
const { tally } = await import('./study-kit.ts') as any; console.log(tally); process.exit(tally.bad || bad ? 1 : 0);
