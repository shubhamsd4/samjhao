/** Remembers where the AI services live. On a weak connection the lookup of a name is the first thing to fail, and then nothing can be asked at all, although the line itself still works. */
import dns from 'node:dns';

type Answer = [address: string | dns.LookupAddress[], family?: number];
const FRESH = 60_000, OLD = 24 * 3600_000;
/** Asks a public name server itself, for when the one of the router doesn't answer. */
const direct = new dns.Resolver({ timeout: 2000, tries: 2 });
direct.setServers(['1.1.1.1', '8.8.8.8']);
const LATE = 1200;
type Find = (host: string, cb: (e: Error | null, ips: string[]) => void) => void;
/** The usual way first. When it fails or takes long, the other way is tried too, and the first good answer counts. */
export const both = (usual: typeof system, other: Find): typeof system => (host, o, cb) => {
  let done = false, open = 1, asked = false, why: Error | null = null;
  const end = (e: Error | null, ...a: Answer | []) => { if (done) return; if (e) { why ??= e; if (--open > 0) return; done = true; clearTimeout(t); cb(why, ''); } else { done = true; clearTimeout(t); cb(null, ...(a as Answer)); } };
  const second = () => { if (asked || done || !host.includes('.') || (o as { family?: number }).family === 6) return; asked = true; open++; other(host, (e, ips) => { if (e || !ips?.length) end(e ?? new Error('no address')); else if ((o as { all?: boolean }).all) end(null, ips.map((address) => ({ address, family: 4 }))); else end(null, ips[0], 4); }); };
  const t = setTimeout(second, LATE);
  usual(host, o, (e, ...a) => { if (e) second(); end(e, ...a); });
};
const system = dns.lookup as unknown as (host: string, o: object, cb: (e: Error | null, ...a: Answer) => void) => void;

const real = both(system, (host, cb) => direct.resolve4(host, cb));

export function remembering(ask: typeof system, now = () => Date.now()) {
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
