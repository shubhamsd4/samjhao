import type { Look, LookAsk } from '../../shared/types.ts';
import type { Tutor } from './tutor.ts';

/** One picture: the JPEG that is sent, and a tiny grey copy for telling whether anything changed. */
export interface Shot { jpeg: string; grey: ArrayLike<number> }
export interface Lens { shot(): Shot | null; close(): void }
export type EyesState = 'off' | 'asking' | 'on' | 'blocked' | 'missing';

const WIDE = 512, SMALL = [32, 24] as const;
/** `every` is how often a picture is taken, `gap` the least time between two looks and `calm` what it grows to while all is well, `rest` the longest while nothing changes, `wary` the longest while they seem to need something, `late` when an answer no longer counts. */
export const PACE = { every: 1500, gap: 6000, calm: 10_000, rest: 12_000, wary: 8000, late: 10_000 };
/** How different two pictures are, 0 to 255. A person sitting still, with camera noise, is about 1 to 3. */
export const change = (a: ArrayLike<number>, b: ArrayLike<number>) => { let n = 0; for (let i = 0; i < a.length; i++) n += Math.abs(a[i] - b[i]); return n / Math.max(1, a.length); };
const MOVED = 6;

/** The camera, and the teacher's glances through it. It knows nothing about what it sees: the server decides that. */
export class Eyes {
  state: EyesState = 'off';
  stream: MediaStream | null = null;
  /** For checking the cost and the speed. */
  looks = 0;
  private lens: Lens | null = null;
  private timer?: ReturnType<typeof setInterval>;
  private run = 0;
  private busy = false;
  private gap = PACE.gap;
  private wary = false;
  private last: Shot[] = [];
  private seen: { grey: ArrayLike<number>; at: number; key: string } | null = null;
  private listeners = new Set<() => void>();

  constructor(private tutor: Pick<Tutor, 'state' | 'moment' | 'notice' | 'setCamera' | 'frame'>, private ask: (id: string, a: LookAsk) => Promise<Look>, private open: (gone: () => void) => Promise<{ lens: Lens; stream: MediaStream | null }> = openCamera) {}

  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  snapshot = () => this.state;
  private set(s: EyesState) { this.state = s; this.listeners.forEach((f) => f()); }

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
      this.tutor.frame = () => this.lens?.shot()?.jpeg;
      this.timer = setInterval(() => this.tick(), PACE.every);
      this.set('on');
    } catch (e) { if (mine === this.run) this.off(/NotAllowed|Security/.test((e as Error).name) ? 'blocked' : 'missing'); }
  }
  /** Stops the camera itself, so its light goes out. */
  off(why: EyesState = 'off') {
    this.run++;
    clearInterval(this.timer);
    this.lens?.close();
    if (this.lens) this.tutor.setCamera(false);
    Object.assign(this, { lens: null, stream: null, busy: false, last: [], seen: null, gap: PACE.gap, wary: false });
    this.set(why);
  }

  private tick() {
    const shot = this.lens?.shot();
    if (!shot) return;
    this.last = [...this.last, shot].slice(-3);
    const m = this.tutor.moment(), id = this.tutor.state.lesson?.id, now = Date.now();
    if (!m || !id || this.busy || this.last.length < 3) return;
    const key = `${m.step} ${m.stage} ${m.holding}`, since = this.seen ? now - this.seen.at : Infinity;
    const moved = !this.seen || change(this.seen.grey, shot.grey) > MOVED || this.seen.key !== key;
    if (since < (moved ? this.gap : this.wary ? PACE.wary : PACE.rest)) return;
    if (this.seen?.key !== key) this.gap = PACE.gap;
    this.seen = { grey: shot.grey, at: now, key };
    this.busy = true;
    this.looks++;
    const mine = this.run;
    this.ask(id, { frames: [this.last[0].jpeg, shot.jpeg], ...m }).then((l) => {
      if (mine === this.run) this.wary = (l.with ?? 'yes') !== 'yes' || ['puzzled', 'bored', 'tired'].includes(l.seems ?? '');
      if (mine === this.run) this.gap = l.do === 'nothing' && moved && !this.wary ? Math.min(PACE.calm, this.gap * 1.5) : PACE.gap;
      const after = mine === this.run ? this.tutor.moment() : null;
      // Too late, or the learner spoke, or the lesson went on: what was seen no longer fits.
      if (!after || Date.now() - now > PACE.late || after.quietFor < m.quietFor) return;
      // Someone who has drifted off is still away when the lesson moves on to its next part. Anything else was about that moment.
      if (l.with !== 'drifting' && (after.step !== m.step || after.stage !== m.stage)) return;
      this.tutor.notice(l);
    }).catch((e: Error) => console.warn('camera:', e.message)).finally(() => { if (mine === this.run) this.busy = false; });
  }
}

/** Opens the real camera and takes small pictures from it. Nothing is recorded. */
async function openCamera(gone: () => void): Promise<{ lens: Lens; stream: MediaStream }> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false });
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
      shot() {
        const w = video.videoWidth, h = video.videoHeight;
        if (!w || !h) return null;
        big.width = Math.min(WIDE, w); big.height = Math.round((big.width * h) / w);
        big.getContext('2d')!.drawImage(video, 0, 0, big.width, big.height);
        pen.drawImage(big, 0, 0, ...SMALL);
        const px = pen.getImageData(0, 0, ...SMALL).data, grey = new Uint8Array(SMALL[0] * SMALL[1]);
        for (let i = 0; i < grey.length; i++) grey[i] = (px[i * 4] + 2 * px[i * 4 + 1] + px[i * 4 + 2]) / 4;
        return { jpeg: big.toDataURL('image/jpeg', 0.7).split(',')[1], grey };
      },
    },
  };
}
