/** The owner's page with made-up people, a pretend Google and no models, so it costs nothing and shows nobody real.
 * To look around: `npx tsx e2e/dash.ts`, then open http://localhost:3293/#/dashboard and log in.
 * To check it in real Chrome: `npx tsx e2e/dash.ts check <out folder>` */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';

const check = process.argv[2] === 'check', out = process.argv[3], PORT = Number(process.env.PORT || (check ? 3295 : 3293)), GOOGLE = PORT + 1;
if (check && !out) throw new Error('Give an out folder.');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'samjhao-dash-')), OWNER = 'owner@example.com';
Object.assign(process.env, { SAMJHAO_DATA: dir, SAMJHAO_LEDGER: path.join(dir, 'spend.jsonl') });
const { Accounts } = await import('../server/accounts.ts'), { Memory } = await import('../server/memory.ts');

const MIN = 60_000, DAY = 86_400_000, now = Date.now(), today = new Date(now).setHours(0, 0, 0, 0);
const a = new Accounts(path.join(dir, 'accounts.db')), m = new Memory(path.join(dir, 'memory.db'));
fs.mkdirSync(path.join(dir, 'lessons'));
const line = (file: string, x: object) => fs.appendFileSync(path.join(dir, file), JSON.stringify(x) + '\n');
const iso = (t: number) => new Date(t).toISOString();
/** The same made-up world every time. */
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), any = <T>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];

const TOPICS: [string, string, string[]][] = [
  ['Why is the sky blue?', 'topic', ['Sunlight has many colours', 'Air scatters blue more', 'Blue arrives from every direction', 'Why not violet?', 'Red clouds at dusk']],
  ['Resonance in sound', 'topic', ['Everything has a natural frequency', 'Pushing at the right time', 'How an air column sounds', 'Water in a bottle', 'Making it stronger or stopping it']],
  ['Balancing a ledger', 'pdf', ['Two sides of every entry', 'Which errors upset the balance', 'Correct, wrong, then rectify', 'The suspense account']],
  ['How habits form', 'video', ['Cue, action, reward', 'Start with two minutes', 'Tie it to something you already do', 'When you miss a day']],
  ['Percentages in marks', 'pdf', ['Points and percent', 'What a rank tells', 'A target as marks']],
];
const PEOPLE: [string | null, number[]][] = [['Asha Rao', [6, 6, 4, 1, 0]], ['Imran Shaikh', [6, 5]], [null, [6]], ['Meenakshi Subramaniam Venkataraghavan', [4, 4, 3, 2, 0]], [null, [4]], [null, [3, 3]], ['Joseph D’Souza', [2, 1]], [null, [2]], ['Kavya N', [1, 0]], [null, [1]], [null, [0]]];
const SAY = ['haan samajh aa gaya', 'why does that happen?', 'can you give one more example', 'the second one', 'aur ek baar batao'], TELL = ['Good. The air bends the short waves much more than the long ones, so blue spreads everywhere.', 'Think of a swing. A small push at the right moment makes it go higher.', 'Bilkul sahi. Ab agla idea dekhte hain.'];
let count = 0;
const owner = a.enter('g-owner', 'The Owner', OWNER);
for (const [name, days] of PEOPLE) {
  const student = name ? a.enter(`g-${name}`, name, `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`).student : `guest-${String(++count).padStart(20, '0')}`;
  days.forEach((ago, i) => {
    const [title, kind, ideas] = any(TOPICS), id = `lesson-${++count}-made-up`, at = Math.min(now - 40 * MIN, today - ago * DAY + (9 + i * 2 + rnd() * 6) * 60 * MIN), steps = ideas.map((idea, k) => ({ id: `s${k}`, idea, state: 'full' })), got = Math.floor(rnd() * (ideas.length + 1)), long = got ? got * (1.2 + rnd() * 2) : rnd() < 0.4 ? 0 : 0.4;
    fs.writeFileSync(path.join(dir, 'lessons', `${id}.json`), JSON.stringify({ id, title, topic: kind === 'topic' ? title.toLowerCase() : undefined, kind, lang: any(['hinglish', 'en', 'ml']), teacher: any(['meera', 'meera', 'kabir', 'zoya', 'dadi']), pitch: { subject: 'x', level: any(['new', 'some']), age: any(['teen', 'adult']), aim: '', sure: true }, sources: kind === 'video' ? [{ id: 's1', kind, name: title }] : [], keyterms: [], steps }));
    a.visit(id, student, at);
    for (let t = 0; t <= long; t += 0.5) line('turns.jsonl', { at: iso(at + t * MIN), lesson: id, ...(rnd() < 0.75 ? { heard: any(SAY) + (t ? '' : ' ji'), did: rnd() < 0.85 ? `answered: ${any(TELL)}` : 'answering' } : { heard: '(silence)', did: 'Aap wahan ho? Koi baat nahi, aaram se.' }) });
    for (let k = 0; k < got; k++) m.went(student, { lesson: id, step: `s${k}`, title, idea: ideas[k], outcome: any(['first', 'first', 'second', 'missed', 'skipped']) });
    const day = new Date(at + 5.5 * 3_600_000).toISOString().slice(0, 10);
    line('spend.jsonl', { at: iso(at), what: 'made up', usd: 0.04 + long * 0.05, who: [createHash('sha256').update(`${day}|visitor|${student}`).digest('hex').slice(0, 12)] });
    line('trace.jsonl', { at: iso(at), lesson: id, who: 'fast', what: 'haiku: words', ms: 900 + Math.round(rnd() * 500) });
  });
}
// Study with me: they read or watch, and the teacher helps.
const STUDIES: [string | null, number, string, 'pdf' | 'video', number, number, string[]][] = [
  ['Asha Rao', 1, 'Cell structure', 'pdf', 9, 12, ['what does this word mean', 'stuck', 'yes', 'quiz', 'translate']], ['Imran Shaikh', 5, 'How vaccines work', 'video', 14, 14, ['why twice', 'quiz', 'cards']],
  ['Kavya N', 0, 'Photosynthesis', 'pdf', 3, 20, ['explain this simply', 'stuck', 'teach']], ['Asha Rao', 0, 'The French Revolution', 'pdf', 2, 31, ['fast']], [null, 2, 'Compound interest', 'video', 6, 18, []], ['Joseph D’Souza', 1, 'Newton’s laws', 'pdf', 7, 10, ['what is inertia', 'give an example', 'stuck', 'yes']],
];
for (const [name, ago, title, kind, n, of, did] of STUDIES) {
  const student = name ? a.enter(`g-${name}`, name, `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`).student : 'guest-00000000000000009999', id = `study-${++count}-made-up`, at = Math.min(now - 30 * MIN, today - ago * DAY + (17 + rnd() * 2) * 60 * MIN);
  fs.writeFileSync(path.join(dir, 'lessons', `${id}.json`), JSON.stringify({ id, title, self: true, kind, lang: 'hinglish', teacher: any(['meera', 'kabir', 'rao']), sources: [{ id: 's1', kind, name: title }], keyterms: [], steps: [] }));
  a.visit(id, student, at); for (let s = 0; s <= n * 45; s += 15) a.here(id, student, { n, of }, at + s * 1000);
  did.forEach((x, i) => { const own = ['stuck', 'fast', 'yes', 'quiz', 'cards', 'translate', 'teach'].includes(x); line('turns.jsonl', { at: iso(at + (i + 1) * MIN), lesson: id, heard: own ? '(study)' : x, did: own ? x : `answered: ${any(TELL)}` }); });
  if (did.includes('quiz')) ['What a membrane does', 'Where energy is made', 'Why cells divide'].forEach((idea, k) => m.went(student, { lesson: id, step: `q${k}`, title, idea, outcome: k === 1 ? 'missed' : 'first' }));
}
// Someone from before visitors were kept, and the owner's own lesson, which must not be counted.
for (const [id, title] of [['lesson-from-before', 'Why do cats purr?'], ['lesson-of-the-owner', 'The owner’s own lesson']]) fs.writeFileSync(path.join(dir, 'lessons', `${id}.json`), JSON.stringify({ id, title, kind: 'topic', lang: 'en', teacher: 'rao', sources: [], keyterms: [], steps: [] }));
a.visit('lesson-of-the-owner', owner.student);
a.close(); m.close();

let as = { sub: 'g-owner', name: 'The Owner', email: OWNER };
createServer(async (req, res) => {
  const u = new URL(req.url!, 'http://localhost');
  if (u.pathname === '/auth') { const back = new URL(u.searchParams.get('redirect_uri')!); back.searchParams.set('state', u.searchParams.get('state')!); back.searchParams.set('code', Buffer.from(u.searchParams.get('nonce')!).toString('hex')); return void res.writeHead(302, { location: String(back) }).end(); }
  let body = ''; for await (const b of req) body += b;
  const nonce = Buffer.from(new URLSearchParams(body).get('code') ?? '', 'hex').toString();
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ id_token: `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'us', exp: Date.now() / 1000 + 600, nonce, email_verified: true, ...as })).toString('base64url')}.x` }));
}).listen(GOOGLE, '127.0.0.1');

const server = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { cwd: path.join(import.meta.dirname, '..'), stdio: check ? 'ignore' : 'inherit', env: { PATH: process.env.PATH, HOME: process.env.HOME, PORT: String(PORT), SAMJHAO_DATA: dir, SAMJHAO_LEDGER: path.join(dir, 'spend.jsonl'), SAMJHAO_GOOGLE: `http://localhost:${GOOGLE}`, GOOGLE_CLIENT_ID: 'us', GOOGLE_CLIENT_SECRET: 'shh', SAMJHAO_OWNER: OWNER } });
const end = (code = 0) => { server.kill(); fs.rmSync(dir, { recursive: true, force: true }); process.exit(code); };
process.on('SIGINT', () => end()); process.on('SIGTERM', () => end()); server.on('exit', () => end(1));

if (check) {
  const { default: puppeteer } = await import('puppeteer-core');
  fs.mkdirSync(out, { recursive: true });
  const url = `http://localhost:${PORT}`, rest = (ms: number) => new Promise((r) => setTimeout(r, ms)); let bad = 0;
  const ok = (what: string, yes: boolean, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
  for (let i = 0; i < 60 && !(await fetch(url).then((r) => r.ok, () => false)); i++) await rest(500);
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  for (const [size, w] of [['desktop', 1440], ['phone', 390]] as const) {
    console.log(`\n${size}`);
    const p = await (await browser.createBrowserContext()).newPage(), errors: string[] = []; await p.setViewport({ width: w, height: 900 }); p.setDefaultTimeout(15_000);
    p.on('pageerror', (e: any) => errors.push(e.message)); p.on('console', (x) => { if (x.type() === 'error' && !/404/.test(x.text())) errors.push(x.text()); });
    const text = () => p.evaluate(() => document.body.innerText), press = (t: string) => p.evaluate((x) => { const b = [...document.querySelectorAll<HTMLElement>('.dash button, .dash a')].find((e) => e.innerText.trim().startsWith(x)); if (!b) throw new Error(`No ${x}`); b.click(); }, t).then(() => rest(250));
    const enter = async () => { await Promise.all([p.waitForNavigation(), press('Log in with Google')]); await p.waitForSelector('.dash-top nav, .dash-door button'); await rest(300); };
    const fits = async (where: string) => { const x = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll<HTMLElement>('.dash button, .dash a, .dash select')].filter((e) => e.offsetHeight < 44 && !e.closest('.dash-bars')).map((e) => e.innerText) })); ok(`${where} fits, and everything is big enough to tap`, x.wide <= 0 && !x.small.length, x); await p.screenshot({ path: path.join(out, `${size}-${where}.png`), fullPage: true }); };

    await p.goto(`${url}/#/dashboard`); await p.waitForSelector('.dash-door button'); ok('a guest sees nothing', /private/.test(await text()) && !/Asha/.test(await text()));
    as = { sub: 'g-Asha Rao', name: 'Asha Rao', email: 'asha.rao@example.com' }; await enter(); ok('a learner who is logged in sees nothing', /private/.test(await text()) && !(await p.$('.dash-top nav')));
    as = { sub: 'g-owner', name: 'The Owner', email: OWNER }; await enter(); const t = await text();
    ok('the owner sees the overview, without their own lesson', /How people use Samjhao/.test(t) && !/The owner’s own/.test(t), t.slice(0, 200)); await fits('overview');
    const n = Number(t.match(/in (\d+) lessons/)?.[1]), shown = await p.$$eval('.dash-lr', (x) => x.length); ok('every lesson is in the list', n === shown, [n, shown]);
    const chips = await p.$$eval('.dash-chips b', (x) => x.map((e) => Number(e.textContent))); ok('the endings add up', chips[0] === chips.slice(1).reduce((x, y) => x + y, 0), chips);
    const talked = await p.$$eval('.dash-lr', (x) => x.findIndex((e) => Number((e.children[4] as HTMLElement).innerText) > 2)); await (await p.$$('.dash-lr'))[talked].click(); await p.waitForSelector('.dash-said li'); ok('a lesson opens with what was said', /What was said/.test(await text()) && (await p.$$('.dash-said .them')).length > 0); await fits('open');
    await press('Study with me'); const st = await text(), rows = await p.$$eval('.dash-lr small', (x) => x.map((e) => (e as HTMLElement).innerText));
    ok('Study with me shows its own numbers and only its own lessons', rows.length === 6 && rows.every((r) => r.endsWith('Study with me')) && ['Got through', 'Asked for help', 'Took an offer of help', 'Quiz answers right'].every((x) => st.includes(x)) && /of 4 the teacher made/.test(st) && /Let the teacher take over/.test(st), [rows, st.slice(0, 900)]);
    await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('.dash-lr')].find((e) => /Cell structure/.test(e.innerText))!.click()); await p.waitForSelector('.dash-said .note'); ok('its details say what happened', /offered help 1 time\. They took it 1 time/.test(await text()) && /They said yes/.test(await text()) && /page 9 of 12/.test(await text())); await fits('study');
    await press('Teach me'); ok('Teach me leaves them out', !/Study with me/.test(await p.$eval('.dash-lessons', (e) => (e as HTMLElement).innerText)) && /Reached the end/.test(await text())); await press('Both');
    await press('By week'); ok('coming back can be counted by week', /Week 0/.test(await text())); await press('Guests'); ok('guests only', !/Asha/.test(await p.$eval('.dash-lessons', (e) => (e as HTMLElement).innerText))); await press('Today'); await press('Signed in'); await fits('today');
    await press('People'); await p.waitForSelector('.dash-people'); ok('people have names and emails', /Asha Rao/.test(await text()) && /asha\.rao@example\.com/.test(await text())); await fits('people');
    await press('Asha Rao'); await p.waitForSelector('.dash-select'); const one = await text(); ok('a name opens that person', one.includes('asha.rao@example.com') && /7 lessons/.test(one) && /days later/.test(one), one.slice(0, 300)); await fits('person');
    const other = await p.$$eval('.dash-select option', (x) => (x.find((o) => /Kavya/.test(o.textContent!)) as HTMLOptionElement).value); await p.select('.dash-select select', other); await rest(300); ok('the list changes the person', /Kavya N/.test(await p.$eval('h1', (e) => e.textContent!)));
    await p.goBack(); await rest(300); ok('back goes to the one before', /Asha Rao/.test(await p.$eval('h1', (e) => e.textContent!)));
    await p.goto('about:blank'); await p.goto(`${url}/#/dashboard`); await p.waitForSelector('.dash-lr'); await press('See this').catch(() => {}); await (await p.$$('.dash-lr'))[2].click(); await rest(300); const whose = await p.$$eval('.dash-lr', (x) => (x[2].children[1] as HTMLElement).innerText); await press('See this person'); ok('See this person opens the right one', (await p.$eval('h1', (e) => e.textContent)) === whose, whose);
    await press('Samjhao'); await rest(800); ok('the app itself still opens', !(await p.$('.dash')) && !!(await p.$('.shell')));
    ok('no errors', !errors.length, errors);
  }
  await browser.close(); console.log(bad ? `\n${bad} failed` : '\nall ok'); end(bad ? 1 : 0);
}
