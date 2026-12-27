/**
 * Decides, from what the quick watcher saw in the last half minute, whether this is a moment for the teacher to look closer.
 * Mostly it is not. One glance is never enough, because a single picture is often misread, and nobody likes a teacher who comments on everything.
 */
import type { Glance, Why } from '../../shared/types.ts';

/** `gap`: the least time between two closer looks. `retry`: when to try again after nothing came of it. `again`: how long the same thing is left alone after it was dealt with. */
export const REST = { gap: 10_000, urgent: 3000, retry: 15_000, /** A phone that is picked up again after they had come back is a new moment. */ anew: 12_000, /** The phone, when nothing came of the last look. */ soon: 6000, /** This long a raised hand is still answered. */ hand: 8000, again: { back: 3000, gone: 30_000, phone: 25_000, elsewhere: 90_000, hand: 20_000, work: 10_000, object: 30_000, blur: 45_000, stuck: 60_000, puzzled: 60_000, bored: 150_000, tired: 240_000, clicked: 240_000, thumb: 45_000, dark: 3_600_000 } satisfies Record<Why, number> };
/** What the lesson adds to a picture. `struggling`: something else says so too, such as a wrong answer or a long silence. */
export interface Now { holding: boolean; struggling: boolean; quietFor: number; /** The learner asked for quiet, to work on something. */ paused?: boolean }

const OFF = (g: Glance) => g.doing === 'phone' || g.doing === 'elsewhere', GONE = (g: Glance) => g.doing === 'away' || g.doing === 'person';
const HERE = (g: Glance) => g.doing === 'lesson' || g.doing === 'writing';

/** Worth another picture at once, so that the teacher knows sooner whether it is really so. */
export const telling = (g: Glance) => g.hand || g.good || OFF(g) || GONE(g) || g.shows !== 'nothing' || g.seems === 'tired';

export class Notice {
  private seen: { g: Glance; at: number }[] = [];
  private did = new Map<Why, number>();
  private last = -1e9;
  /** There is something on the page, or in their hand, that has not been looked at yet. */
  private newPage = true;
  private newThing = true;
  /** They have been with the lesson again since they were last called back from their phone. */
  private returned = false;
  /** When a hand was last seen up that nobody has answered yet. It stays for a moment, because it may go up while the teacher can't stop. */
  private raised = -1e9;
  /** They wrote on a page and have stopped. */
  private wrote = false;

  add(g: Glance, at: number) {
    this.seen = [...this.seen, { g, at }].filter((x) => at - x.at < 40_000).slice(-45);
    if (g.hand) this.raised = at;
    if (g.doing === 'writing') { this.newPage = true; this.wrote = true; }
    if (this.all(2, HERE)) this.returned = true;
    if (this.all(2, (x) => x.shows !== 'page')) this.newPage = true;
    if (this.all(2, (x) => x.shows !== 'object')) this.newThing = true;
  }
  private tail(n: number) { return this.seen.slice(-n).map((x) => x.g); }
  private all(n: number, f: (g: Glance) => boolean) { const t = this.tail(n); return t.length === n && t.every(f); }
  private lastRun(f: (g: Glance) => boolean) { let n = 0; while (n < this.seen.length && f(this.seen[this.seen.length - 1 - n].g)) n++; return n; }
  /** How long the last n pictures cover. They can come quickly after one another, and a short look away is nothing. */
  private span(n: number) { const t = this.seen.slice(-n); return t.length === n ? t[n - 1].at - t[0].at : 0; }
  /** Seen in at least k pictures and in most of those of the last while, over a certain time. A face is judged by time, not by the number of pictures, because they come faster when somebody moves. */
  private lasted(f: (g: Glance) => boolean, k: number, share: number, over: number) {
    const now = this.seen.at(-1)?.at ?? 0, near = this.seen.filter((x) => now - x.at <= over + 6500), hits = near.filter((x) => f(x.g));
    return hits.length >= k && hits.length / near.length >= share && hits.at(-1)!.at - hits[0].at >= over;
  }
  /** What the teacher would look at if the next picture showed the same. So that look can begin now, while the next picture makes sure. */
  likely(m: Now, at: number): Why | null {
    const g = this.seen.at(-1)?.g; if (!g) return null;
    const next = Object.assign(new Notice(), this, { did: new Map(this.did) }) as Notice;
    next.add(g, at + 1500);
    return next.why(m, at + 1500);
  }

  /** Why to look closer now, or null. Asking changes nothing: `took` does. */
  why(m: Now, at: number): Why | null {
    const may = (w: Why, gap = REST.gap) => at - (this.did.get(w) ?? -1e9) >= REST.again[w] && at - this.last >= gap;
    // While the lesson waits for them, only their return matters.
    if (m.holding) return this.all(1, HERE) && may('back', REST.urgent) ? 'back' : null;
    // Once they have spoken, the hand has done its work.
    if (at - this.raised <= REST.hand && m.quietFor * 1000 >= at - this.raised && may('hand', REST.urgent)) return 'hand';
    const page = (g: Glance) => g.shows === 'page' && g.doing !== 'writing';
    if (this.newPage && this.all(2, (g) => page(g) && g.readable) && may('work')) return 'work';
    if (this.all(3, (g) => page(g) && !g.readable) && this.span(3) >= 2500 && may('blur')) return 'blur';
    if (this.newThing && this.all(2, (g) => g.shows === 'object' && g.doing !== 'phone') && may('object')) return 'object';
    // They stopped on a page that was read already, and nothing new has come for a while.
    if (this.wrote && !this.newPage && this.all(4, (g) => page(g) && g.readable) && this.span(this.lastRun((g) => page(g) && g.readable)) >= 9000 && m.quietFor > 10 && may('stuck')) return 'stuck';
    // They asked to be left alone, so nothing else is worth a word.
    if (m.paused) return null;
    if (this.all(2, GONE) && may('gone')) return 'gone';
    // A phone takes all of somebody's attention, so it is dealt with at once, and again if it stays or comes back.
    const phone = at - (this.did.get('phone') ?? -1e9);
    if (this.all(2, (g) => g.doing === 'phone') && at - this.last >= REST.urgent && phone >= (this.returned ? REST.anew : REST.again.phone)) return 'phone';
    if (this.all(4, OFF) && this.span(this.lastRun(OFF)) >= 6000 && may('elsewhere') && phone >= REST.again.elsewhere) return 'elsewhere';
    // A face alone is a weak sign. It counts sooner when the lesson points the same way.
    if (m.quietFor > 8 && (m.struggling ? this.lasted((g) => g.seems === 'puzzled', 3, 0.7, 6000) : this.lasted((g) => g.seems === 'puzzled', 5, 0.8, 12_000)) && may('puzzled')) return 'puzzled';
    if (this.all(1, (g) => g.good) && may('thumb', REST.urgent)) return 'thumb';
    if ((this.lasted((g) => g.seems === 'tired', 3, 0.6, 6000) || (this.all(2, (g) => g.seems === 'tired' && !!g.plain) && this.span(2) >= 900)) && may('tired')) return 'tired';
    if (this.lasted((g) => g.seems === 'bored', 5, 0.8, 12_000) && may('bored')) return 'bored';
    if (this.all(2, (g) => g.seems === 'pleased' || g.good) && this.did.has('puzzled') && at - this.did.get('puzzled')! < 240_000 && may('clicked')) return 'clicked';
    if (this.all(6, (g) => g.doing === 'dark') && this.span(this.lastRun((g) => g.doing === 'dark')) >= 15_000 && may('dark')) return 'dark';
    return null;
  }
  /** That was looked at. */
  took(w: Why, at: number) {
    this.did.set(w, at); this.last = at;
    if (w === 'phone') this.returned = false;
    if (w === 'hand') this.raised = -1e9;
    if (w === 'work') this.newPage = false;
    if (w === 'object') this.newThing = false;
    if (w === 'stuck') this.wrote = false;
  }
  /** Nothing came of it, because it was too soon or came too late. If it is still so in a while, it is looked at again. */
  missed(w: Why, at: number) {
    this.did.set(w, at - REST.again[w] + (w === 'phone' ? REST.soon : w === 'hand' ? REST.urgent : REST.retry));
    if (w === 'work') this.newPage = true;
    if (w === 'object') this.newThing = true;
    if (w === 'stuck') this.wrote = true;
  }
}
/** For these the teacher reads what is in the picture. For all others it is about the learner. */
export const READS: Why[] = ['work', 'object', 'blur', 'stuck'];
