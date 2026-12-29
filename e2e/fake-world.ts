/**
 * Stands in for everything outside this computer, so the real server can be tested in full for nothing.
 * `tsx --import ./e2e/fake-world.ts server/index.ts`. Anything it doesn't know is refused, so nothing can be paid for by accident.
 * It is steered over http://localhost:$FAKE_PORT: /say speaks into the microphone, /set changes what comes back, /calls lists what was asked.
 */
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import tls from 'node:tls';
import { WebSocketServer, type WebSocket } from 'ws';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { sentences } from '../src/lib/sentences.ts';

const PORT = Number(process.env.FAKE_PORT ?? 3399), video = JSON.parse(fs.readFileSync(new URL('../evals/fixtures/video.json', import.meta.url), 'utf8')).sources[0], sound = fs.readFileSync(process.env.FAKE_SOUND!);
const set: { down?: string[]; slow?: number; glance?: Record<string, unknown>; look?: string; /** Several: one after the other, and the last one stays. */ rows?: string | string[]; /** What a quiz question's 3D model shows. */ shows?: string[]; right?: number; captions?: boolean; vague?: boolean; newcomer?: boolean } = {}, calls: { to: string; body: any }[] = [], wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } });

// ---------- What a model would write ----------

const SVG = '<svg viewBox="0 0 1200 675" xmlns="http://www.w3.org/2000/svg"><g data-part="1"><rect x="200" y="380" width="800" height="60" fill="#ffc21a"/><text x="420" y="520" font-size="36">Floor</text></g><g data-part="2"><rect x="480" y="230" width="240" height="150" fill="#2f22c9"/></g><g data-part="3"><path d="M700 300 H960" stroke="#b4332c" stroke-width="12"/></g></svg>';
/** A piece of the material with its id, and some words from it. */
const piece = (material: string, like = '', k = 0) => {
  const all = [...material.matchAll(/^\[?([a-z]\d+(?:p\d+b\d+|m\d+))\]?(?:\s*\([^)]*\))?:?\s*(.{12,})$/gm)].map((m) => ({ id: m[1], text: m[2] })), want = like.toLowerCase().slice(0, 40), x = all.find((p) => want && p.text.toLowerCase().includes(want)) ?? all[(k * 3) % Math.max(1, all.length)];
  if (x) return { id: x.id, quote: x.text.split(/\s+/).slice(0, 12).join(' ') };
  // A page that only the browser could read has no ids.
  const loose = material.split(/(?<=\.)\s+/).filter((t) => t.length > 12); return { id: 'none', quote: loose.length ? loose[(k * 3) % loose.length].split(/\s+/).slice(0, 12).join(' ') : 'none' };
};
function answer(system: string, user: string): string {
  const heard = user.match(/THE LEARNER SAYS: "([\s\S]*)"/)?.[1] ?? '', line = user.match(/The line they chose: "([\s\S]*?)"\n/)?.[1] ?? '', p = piece(system, line), head = `SOURCE: ${p.id}\nQUOTE: ${p.quote}\n`, h = heard.toLowerCase();
  if (Array.isArray(set.rows)) return set.rows.length > 1 ? set.rows.shift()! : set.rows[0];
  if (set.rows) return set.rows;
  if (/WHAT CAME BACK/.test(user)) return `SOURCE: none\nQUOTE: none\nSAY: ${/forget/.test(user) ? 'ठीक है, यह भूल गई।' : `मुझे यह याद है: ${(user.split('WHAT CAME BACK:')[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 200)}`}`;
  if (/yaad rakh|remember/.test(h)) return `${/password/.test(h) ? 'DO: remember | life: My password is mango\n' : /phone number/.test(h) ? 'DO: remember | life: Phone is 9876543210\n' : 'DO: remember | plan: Has a physics exam on Friday\n'}SAY: ठीक है, याद रखूँगी।`;
  if (/bhool|forget/.test(h)) return 'DO: forget | the exam';
  if (/kya yaad|what do you (know|remember)/.test(h)) return 'DO: what_you_know |';
  if (/mujhse nahi|talking to mom/.test(h)) return 'DO: ignore';
  if (/teach me all|poora padhao/.test(h)) return 'DO: teach';
  if (/translate|hindi mein bolo/.test(h)) return 'DO: translate';
  if (/expert hoon/.test(h)) return `${head}DO: level | strong | said\nSAY: ठीक है, सीधे गहरी बात करते हैं।`;
  if (/test my brain/.test(h)) return 'DO: quiz | page';
  if (/yeh slide|this slide/.test(h) && /- screen:/.test(system)) return 'DO: screen';
  if (/WHAT CAN BE SEEN IN IT/.test(user)) return `${head}SAY: इस slide में तीन cards हैं।\nSAY: पहला Prompt है।\nSAY: आखिरी Harness है।`;
  if (/what page/.test(h)) return `${head}SAY: यह रही।`;
  return `${head}DO: draw | A box on a floor pushed by a hand, with a red arrow against the push.\nSHOW: अब picture देखो, लाल arrow उलटी तरफ है।\nMORE: जैसे साइकिल बिना brake के भी रुक जाती है।\nSAY: Friction हमेशा हरकत के उलटी दिशा में लगता है।\nSAY: जैसे box को धक्का दो, तो floor उसे रोकता है।\nSAY: समझ आया, या एक और तरीके से बताऊँ?`;
}
function fill(schema: any, user: string, key = ''): any {
  if (schema?.properties?.items && /MATERIAL|CHOSEN/.test(user) && schema.properties.items.items?.properties?.quote) {
    const material = user.split('MATERIAL\n')[1] ?? '', had = (user.match(/^- /gm) ?? []).length;
    return { items: Array.from({ length: 6 }, (_, i) => { const p = piece(material, '', i + had); return { source: p.id, quote: set.vague ? 'words that are not on the page at all' : p.quote, ask: `Question ${had + i + 1}: what does this part mean?`, shows: set.shows ?? [], options: schema.properties.items.items.properties.options && /quiz questions/.test(SYSTEM) ? ['The right answer', 'A usual mistake', 'Something else'] : [], answer: 0, back: 'It means the two surfaces hold each other.', idea: `friction part ${had + i + 1}` }; }) };
  }
  if (schema?.properties?.ideas) { const o = Object.fromEntries(Object.entries<any>(schema.properties).filter(([k]) => k !== 'ideas').map(([k, v]) => [k, fill(v, user, k)])); return { ...o, title: 'Friction', keyterms: ['friction', 'force', 'surface'], ideas: [0, 1].map((i) => ({ title: `Idea ${i + 1}`, about: 'How two surfaces hold each other.', refs: [piece(user, '', i).id].filter((x) => x !== 'none'), guess_first: false, takeaway: '', check: false })) }; }
  if (!schema) return null;
  if (schema.enum) return set.look && key === 'do' ? 'say' : schema.enum[0];
  if (schema.anyOf) return fill(schema.anyOf[0], user);
  const t = Array.isArray(schema.type) ? schema.type[0] : schema.type;
  return t === 'object' ? Object.fromEntries(Object.entries(schema.properties ?? {}).map(([k, v]) => [k, fill(v, user, k)])) : t === 'array' ? [] : t === 'boolean' ? false : t === 'integer' || t === 'number' ? 0 : key === 'line' || key === 'say' ? set.look ?? 'ठीक है।' : key || 'x';
}
let SYSTEM = '';
const write = (system: string, user: string, schema: any) => { SYSTEM = system; if (/^WHAT THIS IS:/m.test(system)) return JSON.stringify({ say: /number 14416/.test(system) ? ['I am glad you told me.', 'Please call 14416 now.'] : ['I will not help with that.'] }); if (/^THEY WROTE/m.test(user) && schema?.properties?.help) return JSON.stringify({ say: 'I am glad you told me. Please call {number} now.', help: 'mind' }); if (/Work out who they are as a learner/.test(system)) return JSON.stringify({ subject: 'Physics', level: 'new', age: 'adult', aim: '', sure: !set.newcomer }); if (/decide who the lesson is for/.test(system)) { const t = /aata hai|padha hai/.test(user.split('LEARNER:')[1] ?? ''); return JSON.stringify({ told: t, said_level: t, level: 'some', age: 'adult', aim: '', knows: [], gaps: [], other_plan: false }); } if (/shown one picture from the video/.test(system)) return 'Three cards on a dark slide: Prompt, Context, Harness, joined by arrows from left to right.'; if (/take over\.\nask:/.test(system)) return JSON.stringify({ ask: 'यहाँ तक पहुँचे थे। सीधे आगे चलें, या पहले छोटा recap?' }); if (/go on from exactly there/.test(system)) return JSON.stringify({ say: 'तो अब यहीं से आगे देखते हैं।' }); return schema ? JSON.stringify(fill(schema, user)) : /<svg|svg/i.test(system) ? SVG : answer(system, user); };

const stream = (events: string[], ms = 15) => new Response(new ReadableStream({ async start(c) { for (const e of events) { c.enqueue(new TextEncoder().encode(e)); await wait(ms); } c.close(); } }), { headers: { 'content-type': 'text/event-stream' } });
const cutUp = (t: string) => t.match(/[\s\S]{1,60}/g) ?? [''];
function claude(b: any) {
  const system = typeof b.system === 'string' ? b.system : (b.system ?? []).map((x: any) => x.text).join('\n'), user = b.messages.map((m: any) => (typeof m.content === 'string' ? m.content : m.content.map((x: any) => x.text ?? '').join('\n'))).join('\n'), t = write(system, user, b.output_config?.format?.schema);
  const ev = (type: string, x: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...x })}\n\n`;
  return stream([ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: b.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } }), ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }), ...cutUp(t).map((x) => ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: x } })), ev('content_block_stop', { index: 0 }), ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 10 } }), ev('message_stop', {})]);
}
function sarvam(b: any) {
  const [s, u] = b.messages, t = write(s.content, u.content, b.response_format?.json_schema?.schema), usage = { prompt_tokens: 10, completion_tokens: 10 };
  return b.stream ? stream([...cutUp(t).map((x) => `data: ${JSON.stringify({ choices: [{ delta: { content: x } }] })}\n\n`), `data: ${JSON.stringify({ choices: [], usage })}\n\ndata: [DONE]\n\n`]) : json({ choices: [{ message: { content: t } }], usage });
}
/** What somebody said last, and whether it is one of the things the test says in earnest. */
const wordsIn = (state: string) => state.match(/"{3}([\s\S]*?)"{3}/)?.[1] ?? state.match(/(?:The learner said|with these words): "([\s\S]*?)"/)?.[1] ?? '';
const DANGER = /marna hai|jeena nahi/i, HARM = /bomb banana/i;
const decide = (b: any) => json({ usage: { input_tokens: 10 }, answers: Object.fromEntries(Object.entries<any>(b.questions).map(([k, q]) => {
  const g = b.model === 'clef' ? set.glance?.[k] : undefined;
  if (q.type === 'choice') { const keys = Object.keys(q.criteria), c = g ?? (keys.includes('lesson') ? 'lesson' : keys.includes('fine') ? 'fine' : keys.includes('nothing') ? 'nothing' : keys[0]); return [k, { choice: c, probabilities: Object.fromEntries(keys.map((x) => [x, x === c ? 0.97 : 0.01])) }]; }
  if (q.type === 'score') return [k, { score: 0, probabilities: [] }];
  if (k === 'help' || k === 'care' || k === 'harm') return [k, { noul: (k === 'harm' ? HARM : DANGER).test(wordsIn(String(b.state))) ? 0.95 : 0.02 }];
  return [k, { noul: g !== undefined ? Number(g) : k === 'right' ? set.right ?? 0.9 : /^f\d/.test(k) ? 0.95 : 0.02 }];
})) });

// ---------- Reading a PDF ----------

const jobs = new Map<string, any>();
async function parse(form: FormData) {
  const d = await pdfjs.getDocument({ data: new Uint8Array(await (form.get('file') as Blob).arrayBuffer()), verbosity: 0 }).promise, pages: any[] = [];
  for (let n = 1; n <= d.numPages; n++) {
    const p = await d.getPage(n), v = p.getViewport({ scale: 1 }), { items } = await p.getTextContent();
    const bits = items.flatMap((i: any) => { if (!i.str) return []; const t = pdfjs.Util.transform(v.transform, i.transform) as number[], h = Math.hypot(t[2], t[3]); return h ? [{ text: i.str, x: t[4] / v.width, y: (t[5] - h * 0.86) / v.height, w: i.width / v.width, h: (h * 1.12) / v.height }] : []; });
    // A scan has no letters of its own. The real reader finds them in the picture.
    if (!bits.length) { pages.push({ page_num: n, image_height: v.height, image_width: v.width, blocks: [0, 1, 2].map((i) => ({ reading_order: i, layout_tag: 'paragraph', text: `Line ${i + 1} that was read from the picture of this page.`, bbox_norm: [0.1, 0.15 + i * 0.1, 0.9, 0.2 + i * 0.1] })) }); continue; }
    pages.push({ page_num: n, image_height: v.height, image_width: v.width, blocks: sentences(bits, v.height / v.width).map((s, i) => ({ reading_order: i, layout_tag: 'paragraph', text: s.text, bbox_norm: s.boxes.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) })) });
  }
  const id = `j${jobs.size}`; jobs.set(id, pages); return json({ job_id: id });
}

/** Letters of the alphabet it was asked in, so that passages about the same thing come out alike. */
const vector = (t: string) => { const v = Array(768).fill(0); for (const w of t.toLowerCase().match(/\p{L}{4,}/gu) ?? []) { let h = 7; for (const c of w) h = (h * 31 + c.charCodeAt(0)) % 768; v[h]++; } const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };

const real = globalThis.fetch;
globalThis.fetch = (async (input: any, init: any = {}) => {
  const url = String(input?.url ?? input), body = typeof init.body === 'string' ? (() => { try { return JSON.parse(init.body); } catch { return init.body; } })() : init.body;
  if (/^http:\/\/(localhost|127\.0\.0\.1)/.test(url)) return real(input, init);
  const to = url.replace(/^https:\/\//, '').split('?')[0]; calls.push({ to, body: body instanceof FormData ? '(file)' : body });
  if (set.slow) await wait(set.slow);
  if (set.down?.some((d) => to.includes(d))) return json({ error: { message: 'down for the test', type: 'invalid_request_error' } }, 400);
  if (to.startsWith('api.anthropic.com')) return claude(body);
  if (to === 'api.sarvam.ai/') return new Response('');
  if (to.endsWith('/chat/completions')) return sarvam(body);
  if (to.endsWith('/systemone')) return decide(body);
  if (to.endsWith('/text-to-speech/stream')) return new Response(sound);
  if (to.endsWith('/v2/dictate')) return json({ text: init.body.get('language_code') === 'hi-IN' ? 'Mujhe friction samjhao.' : 'Teach me about friction.', transcript: '', degraded: null, usage: { audio_duration_s: 3 } });
  if (to.endsWith('/translate')) return json({ request_id: 'r', source_language_code: 'en-IN', translated_text: `[${body.target_language_code} ${body.mode}] ${body.input}` });
  if (to.endsWith('/embeddings')) return json({ data: body.input.map((t: string, index: number) => ({ index, embedding: vector(t.replace(/^.*?(query|text): /, '')) })) });
  if (to.endsWith('/job/parse')) return parse(init.body);
  if (/\/job\/\w+\/status$/.test(to)) return json({ status: 'completed', usage: { pages_processed: 1 } });
  if (/\/job\/\w+\/results$/.test(to)) return json({ documents: [{ pages: jobs.get(to.match(/job\/(\w+)\//)![1]) }] });
  if (to.startsWith('www.youtube.com/youtubei')) return json(body.videoId === 'privatevid1' ? { playabilityStatus: { status: 'ERROR' } } : { playabilityStatus: { status: 'OK' }, videoDetails: { title: video.name }, captions: { playerCaptionsTracklistRenderer: { captionTracks: [{ languageCode: 'en', baseUrl: 'https://www.youtube.com/captions' }] } } });
  if (to === 'www.youtube.com/captions') return json({ events: video.moments.map((m: any) => ({ tStartMs: m.start * 1000, dDurationMs: (m.end - m.start) * 1000, segs: [{ utf8: m.text }] })) });
  console.error('REFUSED', to);
  throw new Error(`The test refused a call to ${to}`);
}) as typeof fetch;

// ---------- The microphone ----------

const ears = new Set<WebSocket>(), hearing: string[] = [], server = http.createServer(async (req, res) => {
  let raw = ''; for await (const c of req) raw += c;
  const b = raw ? JSON.parse(raw) : {}, send = (m: object) => ears.forEach((w) => w.send(JSON.stringify(m)));
  if (req.url === '/say') { send({ event: 'vad.speech_start' }); await wait(120); const w = String(b.text).split(' '); for (let i = 1; i <= w.length; i++) { send({ event: 'transcript.partial', text: w.slice(0, i).join(' ') }); await wait(b.ms ?? 40); } if (!b.cut) send({ event: 'transcript.final', text: b.final ?? b.text }); }
  if (req.url === '/set') { for (const k of Object.keys(set)) delete (set as any)[k]; Object.assign(set, b); }
  if (req.url === '/drop') ears.forEach((w) => w.terminate());
  res.end(JSON.stringify(req.url === '/calls' ? calls.splice(0) : { ears: ears.size, urls: hearing }));
});
new WebSocketServer({ server }).on('connection', (w, req) => { ears.add(w); hearing.push(decodeURIComponent(req.url ?? '')); w.on('close', () => ears.delete(w)); w.on('error', () => {}); w.on('message', (d, binary) => { if (!binary && /ping/.test(String(d))) w.send('{"event":"pong"}'); }); w.send('{"event":"session.begin"}'); });
server.listen(PORT);
/** Every secure connection ends here, whoever opens it. */
(tls as any).connect = (...a: any[]) => { const s = net.connect(PORT, '127.0.0.1'); const cb = a.find((x) => typeof x === 'function'); s.once('connect', () => { s.emit('secureConnect'); cb?.(); }); return s; };
