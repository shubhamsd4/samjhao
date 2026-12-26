import type { Ask } from '../ui/Start.tsx';

/** What someone asked for, with its files, while they are away at Google to log in. */
const HOUR = 3_600_000;
const wait = <T,>(r: IDBRequest<T>) => new Promise<T>((done, fail) => { r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error); });
async function box(mode: IDBTransactionMode) {
  const open = indexedDB.open('samjhao', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('asked');
  const db = await wait(open);
  return { db, store: db.transaction('asked', mode).objectStore('asked') };
}
/** A browser that keeps nothing still lets them log in. */
export async function keepAsk(ask: Ask) { try { const { db, store } = await box('readwrite'); await wait(store.put({ ask, at: Date.now() }, 'ask')); db.close(); } catch (e) { console.warn(e); } }
/** Gives it back once. */
export async function takeAsk(): Promise<Ask | null> {
  try {
    const { db, store } = await box('readwrite'), x = await wait(store.get('ask')) as { ask: Ask; at: number } | undefined;
    if (x) await wait(store.delete('ask'));
    db.close();
    return x && Date.now() - x.at < HOUR ? x.ask : null;
  } catch { return null; }
}
