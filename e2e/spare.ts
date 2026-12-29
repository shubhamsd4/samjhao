/** A new lesson is begun and a question asked while Claude answers nothing at all, in real Chrome. It checks who is asked instead. The made-up world can't write a whole lesson, so this says nothing about how good one is. Free. `sh e2e/study-server.sh <folder> <port> <mp3>`, then `npx tsx e2e/spare.ts <port> <out folder>` */
import { kit, launch, rest, tally, world } from './study-kit.ts';

const [port, out] = process.argv.slice(2), url = `http://localhost:${port}`, w = world(Number(port)), b = await launch();
await w.set({ down: ['anthropic'] }); await w.calls();
const k = await kit(b, url, out, 'spare'), has = (sel: string) => k.p.evaluate((s) => !!document.querySelector(s), sel), models: Record<string, number> = {}, all: { to: string; body: any }[] = [];
const collect = async () => { for (const c of await w.calls()) { all.push(c); if (/completions/.test(c.to)) models[c.body.model] = (models[c.body.model] ?? 0) + 1; } };
await k.p.goto(url); await k.p.waitForSelector('form'); await k.p.type('input[type=text]', 'Friction kya hota hai'); await rest(200); await k.p.click('.go');
await k.until('the lesson begins', () => has('.head-end'), 40_000); await k.shot('1');
await rest(1500); await k.shot('2'); await collect();
await w.say('friction kam kaise kare'); await rest(6000); await collect(); await k.shot('3');
const live = all.filter((c) => /completions/.test(c.to) && c.body.model === 'gemma4' && /friction kam kaise kare/i.test(JSON.stringify(c.body)));
k.ok('the question was answered by the quick spare', live.length > 0, models); k.ok('the drawing came from the deep one', (models['glm5.3'] ?? 0) > 0, models); k.ok('the lesson was written by Sarvam 105B', (models['sarvam-105b'] ?? 0) > 0, models);
k.ok('no error is on the screen', !/went wrong|could not|try again/i.test(await k.p.evaluate(() => document.body.innerText)), (await k.p.evaluate(() => document.body.innerText)).slice(0, 300)); k.ok('no errors in the browser', !k.errors.length, k.errors);
console.log('asked:', JSON.stringify(models), 'Claude tried:', all.filter((c) => /anthropic/.test(c.to)).length);
console.log(`${tally.good} fine, ${tally.bad} wrong`); await b.close(); process.exit(tally.bad ? 1 : 0);
