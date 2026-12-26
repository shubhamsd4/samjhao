import type { Glance, GlanceAsk, Look, LookAsk, Why } from '../../shared/types.ts';
import { Notice, READS, telling } from './notice.ts';
import type { Tutor } from './tutor.ts';
import { ready } from '../../shared/ready.ts';

/** One picture: the JPEG that is sent, and a tiny grey copy for telling whether anything changed. */
export interface Shot { jpeg: string; grey: ArrayLike<number> }
export interface Lens { shot(wide?: boolean): Shot | null; close(): void }
export interface Sight { glance(id: string, a: GlanceAsk): Promise<Glance>; look(id: string, a: LookAsk): Promise<Look> }
export type EyesState = 'off' | 'asking' | 'on' | 'blocked' | 'missing';

const WIDE = 512, READ = 1024, SMALL = [32, 24] as const;
/** `every` is how often a picture is taken, `rest` how long an unchanged one is not sent again, `late` when an answer no longer counts. */
export const PACE = { every: 3000, rest: 5500, late: 20_000, page: 30_000, /** After something that may matter, the next picture is taken this soon, a few times in a row. */ soon: 1200, times: 3 };
/** How different two pictures are, 0 to 255. A person sitting still, with camera noise, is about 1 to 3. */
export const change = (a: ArrayLike<number>, b: ArrayLike<number>) => { let n = 0; for (let i = 0; i < a.length; i++) n += Math.abs(a[i] - b[i]); return n / Math.max(1, a.length); };
const MOVED = 4;
/** Something small has come into the picture, such as a phone, while all the rest stayed as it was: at least one part in fifty is clearly different. */
export const appeared = (a: ArrayLike<number>, b: ArrayLike<number>) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 28) n++; return n / Math.max(1, a.length) >= 0.02; };

/** The camera, and the teacher's glances through it. A quick watcher sorts every picture, notice.ts decides whether that means anything, and only then does the teacher look closer. */
export class Eyes {
  state: EyesState = 'off';
  stream: MediaStream | null = null;
  /** What the teacher is looking at closely just now, for the learner to see. */
  closer: Why | null = null;
  /** What the last picture showed, for the learner to see. */
  sees: Glance | null = null;
  /** For checking the cost and the speed. */
  looks = 0; glances = 0;
  private lens: Lens | null = null;
  private timer?: ReturnType<typeof setInterval>;
  private run = 0;
  private quick?: ReturnType<typeof setTimeout>;
  private inRow = 0;
  /** On a weak connection pictures come less often, so that they leave room for what is said. */
  private after = 0;
  private busy = false;
  private older: { shot: Shot; at: number }[] = [];
  private took = -1e9;
  private known: { grey: ArrayLike<number>; at: number; key: string; g: Glance } | null = null;
  private notes = new Notice();
  private read = '';
  private listeners = new Set<() => void>();

  constructor(private tutor: Pick<Tutor, 'state' | 'place' | 'moment' | 'glimpse' | 'notice' | 'reading' | 'setCamera' | 'frame'> & { talking?(): boolean }, private ask: Sight, private open: (gone: () => void) => Promise<{ lens: Lens; stream: MediaStream | null }> = openCamera) {}

  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  snapshot = () => `${this.state} ${this.closer ?? ''} ${this.sees ? JSON.stringify(this.sees) : ''}`;
  private set(s: EyesState) { this.state = s; this.tell(); }
  private tell() { this.listeners.forEach((f) => f()); }

  toggle() { if (this.state === 'on' || this.state === 'asking') this.off(); else void this.on(); }
  async on() {
    this.off();
    const mine = this.run;
    this.set('asking');
    try {
      const { lens, stream } = await this.open(() => { if (mine === this.run) this.off('missing'); });
      // Turned off again, or the lesson was left, while the browser was asking.
      if (mine !== this.run) { lens.close(); return; }
      this.lens = lens; this.stream = stream;
      this.tutor.setCamera(true);
      this.tutor.frame = () => this.lens?.shot(true)?.jpeg;
      this.timer = setInterval(() => void this.tick(), PACE.every);
      this.set('on');
      this.soon();
    } catch (e) { if (mine === this.run) this.off(/NotAllowed|Security/.test((e as Error).name) ? 'blocked' : 'missing'); }
  }
  /** Stops the camera itself, so its light goes out. */
  off(why: EyesState = 'off') {
    this.run++;
    clearInterval(this.timer); clearTimeout(this.quick);
    this.lens?.close();
    if (this.lens) this.tutor.setCamera(false);
    Object.assign(this, { lens: null, stream: null, busy: false, older: [], took: -1e9, known: null, notes: new Notice(), read: '', closer: null, sees: null, inRow: 0, after: 0 });
    this.tutor.reading?.(false);
    this.set(why);
  }

  private soon() { clearTimeout(this.quick); this.quick = setTimeout(() => void this.tick(), PACE.soon); }
  private async tick() {
    const shot = this.lens?.shot(), at = this.tutor.place(), id = this.tutor.state.lesson?.id, mine = this.run, now = Date.now();
    if (!shot || !at || !id || this.busy || now - this.took < 1000 || now < this.after || this.tutor.talking?.()) return;
    this.took = now;
    const key = `${at.step} ${at.stage}`, k = this.known, older = this.older.findLast((x) => now - x.at >= 2300)?.shot ?? this.older[0]?.shot;
    this.older = [...this.older, { shot, at: now }].slice(-5);
    // Someone who sits still and follows needn't be looked at again at once.
    const same = !!k && k.key === key && now - k.at < PACE.rest && change(k.grey, shot.grey) < MOVED && !appeared(k.grey, shot.grey) && ['lesson', 'away', 'dark'].includes(k.g.doing) && k.g.shows === 'nothing' && !k.g.hand;
    let g = k?.g;
    if (!same) {
      this.busy = true; this.glances++;
      const began = Date.now();
      try { g = await this.ask.glance(id, { frame: shot.jpeg, ...at }); } catch (e) { console.warn('camera:', (e as Error).message); return; } finally { if (mine === this.run) { this.busy = false; this.after = Date.now() + Math.max(0, Date.now() - began - 1500); } }
      if (mine !== this.run || Date.now() - now > PACE.late) return;
      this.known = { grey: shot.grey, at: now, key, g };
    }
    this.notes.add(g!, now);
    this.tutor.glimpse(g!);
    this.sees = g!; this.tell();
    if (!telling(g!)) this.inRow = 0; else if (this.inRow++ < PACE.times) this.soon();
    const m = this.tutor.moment(), why = m && this.notes.why({ holding: m.holding, struggling: !!m.struggling, quietFor: m.quietFor, paused: m.paused }, now);
    // At the end there is nothing to be called back to, but a question is still welcome. A clip is stopped only for what can't wait.
    if (!m || !why || (m.stage === 'done' && why !== 'hand') || (m.stage === 'clip' && !['hand', 'phone', 'gone', 'back'].includes(why))) return;
    // A hand that is plainly up needs no second opinion: a good teacher stops right away.
    if (why === 'hand' && (g!.surely || !g!.hand)) { this.notes.took(why, now); if (!this.say(why)) this.notes.missed(why, now); return; }
    await this.look(id, why, m, [older ?? shot, shot]);
  }
  /** Says the words that are always there. False when it can't be said now. */
  private say(why: 'hand' | 'phone') { return this.tutor.notice({ sees: '', do: 'ask', with: why === 'hand' ? 'yes' : 'drifting', seems: 'fine', line: ready(why, this.tutor.state.lesson?.lang ?? '') }, why) !== false; }
  /** The teacher looks closer, once, and says something only when there is a reason to. */
  private async look(id: string, why: Why, m: NonNullable<ReturnType<Tutor['moment']>>, [older, shot]: Shot[]) {
    const mine = this.run, now = Date.now(), reads = READS.includes(why), big = reads ? this.lens?.shot(true) : null;
    this.notes.took(why, now);
    this.busy = true; this.looks++; this.closer = why;
    this.tutor.reading(reads || why === 'hand'); this.tell();
    try {
      const l = await this.ask.look(id, { frames: reads ? [(big ?? shot).jpeg] : [older.jpeg, shot.jpeg], why, ...(reads && this.read ? { before: this.read } : {}), ...m });
      if (mine !== this.run) return;
      const after = this.tutor.moment();
      // Too late, or the learner spoke, or the lesson went on: what was seen no longer fits.
      if (!after || Date.now() - now > (reads ? PACE.page : PACE.late) || after.quietFor < m.quietFor) return this.notes.missed(why, now);
      // Someone who has drifted off is still away when the lesson moves on to its next part. Anything else was about that moment.
      if (l.with !== 'drifting' && (after.step !== m.step || after.stage !== m.stage)) return this.notes.missed(why, now);
      if (l.with === 'drifting' && l.do === 'nothing') this.notes.missed(why, now);
      // Only what the teacher took in counts as read, so a page that was dropped is read afresh.
      if (l.work?.text) this.read = l.work.text;
      if (this.tutor.notice(l, why) === false) this.notes.missed(why, now);
    } catch (e) { console.warn('camera:', (e as Error).message); if (mine === this.run && !((why === 'hand' || why === 'phone') && this.tutor.moment() && this.say(why))) this.notes.missed(why, now); }
    finally { if (mine === this.run) { this.busy = false; this.closer = null; this.tutor.reading(false); this.tell(); } }
  }
}

/** Opens the real camera and takes small pictures from it. Nothing is recorded. */
async function openCamera(gone: () => void): Promise<{ lens: Lens; stream: MediaStream }> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: 'user' }, audio: false });
  const video = document.createElement('video'), big = document.createElement('canvas'), small = document.createElement('canvas');
  Object.assign(video, { srcObject: stream, muted: true, playsInline: true });
  [small.width, small.height] = SMALL;
  const pen = small.getContext('2d', { willReadFrequently: true })!;
  stream.getVideoTracks().forEach((t) => t.addEventListener('ended', gone));
  const close = () => { stream.getTracks().forEach((t) => t.stop()); video.srcObject = null; };
  try { await video.play(); } catch (e) { close(); throw e; }
  return {
    stream,
    lens: {
      close,
      shot(wide = false) {
        const w = video.videoWidth, h = video.videoHeight;
        if (!w || !h) return null;
        big.width = Math.min(wide ? READ : WIDE, w); big.height = Math.round((big.width * h) / w);
        big.getContext('2d')!.drawImage(video, 0, 0, big.width, big.height);
        pen.drawImage(big, 0, 0, ...SMALL);
        const px = pen.getImageData(0, 0, ...SMALL).data, grey = new Uint8Array(SMALL[0] * SMALL[1]);
        for (let i = 0; i < grey.length; i++) grey[i] = (px[i * 4] + 2 * px[i * 4 + 1] + px[i * 4 + 2]) / 4;
        return { jpeg: big.toDataURL('image/jpeg', wide ? 0.8 : 0.7).split(',')[1], grey };
      },
    },
  };
}
