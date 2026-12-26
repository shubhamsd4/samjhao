/** Remembers where the AI services live. On a weak connection the lookup of a name is the first thing to fail, and then nothing can be asked at all, although the line itself still works. */
import dns from 'node:dns';

type Answer = [address: string | dns.LookupAddress[], family?: number];
const FRESH = 60_000, OLD = 24 * 3600_000;
const real = dns.lookup as unknown as (host: string, o: object, cb: (e: Error | null, ...a: Answer) => void) => void;

export function remembering(ask: typeof real, now = () => Date.now()) {
  const known = new Map<string, { at: number; answer: Answer }>(), asking = new Set<string>();
  return (host: string, o: object | number | ((e: Error | null, ...a: Answer) => void), done?: (e: Error | null, ...a: Answer) => void) => {
    const cb = (typeof o === 'function' ? o : done!) as (e: Error | null, ...a: Answer) => void, opts = typeof o === 'object' ? o : typeof o === 'number' ? { family: o } : {}, key = `${host} ${JSON.stringify(opts)}`;
    const had = known.get(key), age = had ? now() - had.at : Infinity;
    const look = (then?: typeof cb) => { asking.add(key); ask(host, opts, (e, ...a) => { asking.delete(key); if (!e) known.set(key, { at: now(), answer: a }); then?.(e, ...a); }); };
    if (had && age < OLD) { if (age > FRESH && !asking.has(key)) look(); process.nextTick(() => cb(null, ...had.answer)); return; }
    // Nothing is known yet, so a failed lookup is tried again for a few seconds.
    const again = (n: number) => look((e, ...a) => { if (e && n < 5 && ['ENOTFOUND', 'EAI_AGAIN'].includes((e as NodeJS.ErrnoException).code ?? '')) setTimeout(() => again(n + 1), 300 * n); else cb(e, ...a); });
    again(1);
  };
}
/** Applies to everything the server connects to, the live microphone included. */
export function rememberAddresses() { (dns as { lookup: unknown }).lookup = remembering(real); }
