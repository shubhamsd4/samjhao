/** Looks at, prepares and photographs 3D models for lessons. The skill add-3d-model tells when to use what.
 *   npx tsx scripts/model/model.ts look  <file>                         what is in it: licence, parts, size, animations
 *   npx tsx scripts/model/model.ts make  <file> <id> [--turn x,y,z] [--triangles 120000] [--texture 1024] [--force]    writes public/models/<id>.glb
 *   A model that is made by code: <file> is a module in scripts/model/from, and --source is the folder with its own files.
 *   npx tsx scripts/model/model.ts see   <file or id> [--out folder]    pictures of every side and every part
 *   npx tsx scripts/model/model.ts slide <id> [--lang hi] [--part x] [--set open=100,turn=30] [--out folder]    the real lesson screen, on a computer and a phone */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { BODIES } from '../../shared/play/bodies.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const { positionals: [what, input, id], values: o } = parseArgs({ args: process.argv.slice(2).join('\n').replace(/^(--\w+)\n(-?\d)/gm, '$1=$2').split('\n'), allowPositionals: true, options: { turn: { type: 'string', default: '0,0,0' }, triangles: { type: 'string', default: '120000' }, texture: { type: 'string', default: '1024' }, out: { type: 'string' }, force: { type: 'boolean', default: false }, source: { type: 'string' }, lang: { type: 'string', default: 'hinglish' }, part: { type: 'string', default: '' }, set: { type: 'string', default: '' } } });
process.stdout.on('error', () => process.exit(0));
const stop = (m: string): never => { console.error(m); process.exit(1); };
if (!['look', 'make', 'see', 'slide'].includes(what) || !input) stop(fs.readFileSync(import.meta.filename, 'utf8').split('*/')[0].slice(4));
const known = Object.hasOwn(BODIES, input), file = known ? path.join(ROOT, 'public', BODIES[input].file) : path.resolve(input);
if (!fs.existsSync(file)) stop(`There is no file ${file}${what === 'slide' || what === 'see' ? `, and no model with the id ${input}. Is its card in BODIES?` : '.'}`);
if (what === 'see' && !known && !['.glb', '.gltf'].includes(path.extname(file).toLowerCase())) stop('Pictures need a .glb. Run make first.');
if (what === 'slide' && !known) stop(`${input} has no card in BODIES yet.`);
const kind = path.extname(file).toLowerCase(); if (!['.glb', '.gltf', '.obj', '.fbx', '.stl', '.ts'].includes(kind)) stop(`${kind || 'This'} cannot be read. It has to be .glb, .gltf, .obj, .fbx or .stl. Unpack a .zip first; a .blend has to be exported from Blender as .glb.`);
const size = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.ceil(n / 1e3)} KB`), n3 = (a: number[]) => a.map((x) => +x.toPrecision(3)).join(' x ');

/** What the file says about itself, read without running anything. */
function head(): any {
  if (kind === '.gltf') return JSON.parse(fs.readFileSync(file, 'utf8')); if (kind !== '.glb') return null;
  const f = fs.readFileSync(file); if (f.toString('latin1', 0, 4) !== 'glTF') stop('This is not a real .glb. A download page or a Git LFS pointer often hides behind the name: open it as text to see.');
  return JSON.parse(f.toString('utf8', 20, 20 + f.readUInt32LE(12)));
}
const j = head();
if (what === 'make') {
  if (!/^[a-z][a-z0-9-]*$/.test(id ?? '')) stop('Give it an id: small letters, such as volcano.');
  if (fs.existsSync(path.join(ROOT, 'public/models', `${id}.glb`)) && !o.force) stop(`public/models/${id}.glb is already there. Add --force to replace it.`);
}
const out = what === 'make' ? path.join(ROOT, 'public/models') : path.resolve(o.out ?? path.join(os.tmpdir(), `samjhao-models${ROOT.replace(/\W+/g, '-')}`)); fs.mkdirSync(out, { recursive: true });

const vite = await createServer({ root: ROOT, configFile: path.join(ROOT, 'vite.config.ts'), logLevel: 'error', cacheDir: path.join(os.tmpdir(), `samjhao-models-vite${ROOT.replace(/\W+/g, '-')}`), server: { fs: { allow: [ROOT, fs.realpathSync(path.join(ROOT, 'node_modules'))] }, port: 0, host: '127.0.0.1', hmr: false, watch: null }, appType: 'mpa', optimizeDeps: { entries: ['scripts/model/*.html'] }, plugins: [{ name: 'model', configureServer(s) {
  s.middlewares.use('/given/', (req, res) => { const dir = path.resolve(o.source ?? path.dirname(file)), p = path.resolve(dir, '.' + decodeURIComponent(new URL(req.url!, 'http://x').pathname)); if (!p.startsWith(dir + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { res.statusCode = 404; return void res.end(); } fs.createReadStream(p).pipe(res); });
  s.middlewares.use('/save/', (req, res) => { const p = path.join(out, path.basename(decodeURIComponent(req.url!))); req.pipe(fs.createWriteStream(p)).on('finish', () => res.end('ok')); });
} }] });
await vite.listen(); const url = `http://127.0.0.1:${(vite.httpServer!.address() as any).port}`;
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 600_000, args: ['--mute-audio', '--enable-unsafe-swiftshader'] });
let failed = false;
try {
  const page = await browser.newPage(), tell = new Set<string>(); await page.setRequestInterception(true);
  // A file from the internet may not call home.
  page.on('request', (r) => { if (r.url().startsWith(url) || /^(blob|data):/.test(r.url())) void r.continue(); else { tell.add(`It wanted something from the internet, which was refused: ${r.url().slice(0, 120)}`); void r.abort(); } });
  page.on('console', (m) => { if (['error', 'warn'].includes(m.type()) && !/GPU stall|swiftshader|favicon/i.test(m.text())) tell.add(m.text().slice(0, 240)); }); page.on('pageerror', (e) => tell.add(String(e).slice(0, 240)));
  const call = async <T>(name: string, ...a: unknown[]): Promise<T> => { await page.goto(`${url}/scripts/model/page.html`); await page.waitForFunction('window.tool', { timeout: 120_000 }); return page.evaluate((n, a) => (window as any).tool[n](...a), name, a) as Promise<T>; };
  const given = known ? BODIES[input].file : kind === '.ts' ? '/' + path.relative(ROOT, file) : `/given/${encodeURIComponent(path.basename(file))}`;
  if (what === 'look') {
    const r = await call<any>('look', given), total = r.shapes.reduce((n: number, s: any) => n + s.triangles, 0);
    console.log(`${path.basename(file)}: ${size(fs.statSync(file).size)}, ${total.toLocaleString('en')} triangles, ${n3(r.size)} (x right, y up, z to the learner)`);
    if (j) {
      console.log(`Made with: ${j.asset?.generator ?? 'not said'}\nRights in the file: ${j.asset?.copyright ?? 'not said'}${j.asset?.extras ? `\nMore in the file: ${JSON.stringify(j.asset.extras).slice(0, 600)}` : ''}`);
      console.log(`Pictures on it: ${j.images?.length ?? 0}. Extensions: ${j.extensionsUsed?.join(', ') || 'none'}`);
    }
    console.log(`Animations: ${r.animations.length ? r.animations.map((a: any) => `"${a.name}" ${a.seconds.toFixed(1)} s, ${a.moves} tracks`).join('; ') : 'none'}`);
    console.log(`\n${r.shapes.length} shape(s): name | inside | triangles | material | middle | size`);
    r.shapes.slice(0, 150).forEach((s: any) => console.log(`${s.name || '(no name)'} | ${s.inside || '-'} | ${s.triangles} | ${s.material || '-'} | ${s.middle.map((x: number) => +x.toPrecision(3)).join(', ')} | ${n3(s.size)}`)); if (r.shapes.length > 150) console.log(`and ${r.shapes.length - 150} more`);
  } else if (what === 'make') {
    const turn = o.turn!.split(',').map(Number); if (turn.length !== 3 || turn.some((x) => !Number.isFinite(x))) throw new Error('--turn needs three numbers, such as -90,0,0.');
    const r = await call<any>('make', given, id, { turn, triangles: Number(o.triangles), texture: Number(o.texture) });
    console.log(`public/models/${id}.glb: ${size(fs.statSync(file).size)} became ${size(r.bytes)}, ${r.before.toLocaleString('en')} triangles became ${r.after.toLocaleString('en')}.`); if (r.bytes > 3e6) console.log('That is more than 3 MB, slow on a phone. Try fewer --triangles or a smaller --texture.');
  } else if (what === 'see') {
    const r = await call<any>('see', known ? input : given, known ? input : path.basename(file, kind)); console.log(r.files.map((f: string) => path.join(out, f)).join('\n'));
    if (r.unseen.length) { console.log(`Cannot be seen when lit: ${r.unseen.join(', ')}.${known ? ' Put them in `inside`, turn `cut`, or join them with another part.' : ' They are inside or tiny.'}`); failed = known; } else console.log(`All ${r.parts} parts can be seen when lit.`);
  } else {
    const set = Object.fromEntries(o.set!.split(',').filter(Boolean).map((x) => { const [k, v] = x.split('='); return [k, Number(v)]; }));
    for (const [name, w, h] of [['computer', 1280, 800], ['phone', 375, 812]] as const) {
      await page.setViewport({ width: w, height: h, deviceScaleFactor: name === 'phone' ? 2 : 1 }); await page.goto(`${url}/scripts/model/slide.html`); await page.waitForFunction('window.slide && window.show', { timeout: 120_000 });
      await page.evaluate((...a) => (window as any).slide(...a), input, o.lang, o.part, set); await page.waitForSelector('.model.ready, .model.failed', { timeout: 60_000 }); await new Promise((ok) => setTimeout(ok, 4000));
      if (await page.$('.model.failed')) { failed = true; console.log('The model could not be opened on the slide.'); }
      const p = path.join(out, `${input}-${o.lang}-${name}.png`); await page.screenshot({ path: p as `${string}.png` }); console.log(p);
    }
  }
  if (tell.size) console.log(`\nSaid while loading:\n${[...tell].slice(0, 12).join('\n')}`);
} catch (e) { failed = true; console.error(`It did not work: ${(e as Error).message}`); }
finally { await browser.close(); await vite.close(); }
process.exit(failed ? 1 : 0);
