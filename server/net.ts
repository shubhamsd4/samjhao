/** Knows whether the AI services can be reached, so that a lesson can wait and say so instead of going quiet. It looks only while somebody is in a lesson or a request is waiting. */
export type Net = 'ok' | 'slow' | 'down';
const EVERY = 3000, PATIENCE = 5000, SLOW = 1500;
/** Any answer will do, also an error page: it means the way there is open. */
const knock = async () => { const r = await fetch(process.env.NET_CHECK ?? 'https://api.sarvam.ai/', { method: 'HEAD', signal: AbortSignal.timeout(PATIENCE) }); await r.body?.cancel(); };

export class Watch {
  state: Net = 'ok';
  private people = new Set<(n: Net) => void>();
  private timer?: ReturnType<typeof setTimeout>;
  private row: Net[] = [];
  private looking = false;
  constructor(private ask: () => Promise<void> = knock) {}
  /** Tells what it is now and every change after that, until the returned function is called. */
  follow(tell: (n: Net) => void): () => void {
    this.people.add(tell); tell(this.state); void this.look();
    return () => { this.people.delete(tell); if (!this.people.size) { clearTimeout(this.timer); this.state = 'ok'; this.row = []; } };
  }
  private async look() {
    if (this.looking) return;
    this.looking = true; clearTimeout(this.timer);
    const from = Date.now(); let now: Net;
    try { await this.ask(); now = Date.now() - from > SLOW ? 'slow' : 'ok'; } catch { now = 'down'; }
    this.looking = false;
    if (!this.people.size) return;
    this.row = [...this.row, now].slice(-2);
    // One bad moment is nothing yet. Good news counts at once.
    const [a, b = a] = this.row, next: Net = now === 'ok' ? 'ok' : this.row.length < 2 ? this.state : a === 'down' && b === 'down' ? 'down' : a !== 'ok' ? 'slow' : this.state;
    if (next !== this.state) { this.state = next; this.people.forEach((f) => f(next)); }
    this.timer = setTimeout(() => void this.look(), now === 'ok' ? EVERY : 1000);
  }
  /** Resolves once the way is open, or after `most` in any case. */
  async open(most: number): Promise<void> {
    let stop = () => {}, t: ReturnType<typeof setTimeout> | undefined;
    await new Promise<void>((r) => { t = setTimeout(r, most); const from = Date.now(); this.ask().then(() => r(), () => { stop = this.follow((n) => { if (n !== 'down' && Date.now() - from > 1000 && this.row.at(-1) !== 'down') r(); }); }); });
    clearTimeout(t); stop();
  }
}
export const net = new Watch();
/** The request never got through, as opposed to being answered with an error. */
export const unreached = (e: unknown): boolean => { const x = e as { name?: string; code?: string; message?: string; cause?: unknown }; return !!x && (/ENOTFOUND|EAI_AGAIN|ECONN|ENET|EHOST|ETIMEDOUT|UND_ERR/.test(`${x.code} ${x.message}`) || /fetch failed|Connection to .* failed|Connection error/i.test(x.message ?? '') || (!!x.cause && x.cause !== e && unreached(x.cause))); };
