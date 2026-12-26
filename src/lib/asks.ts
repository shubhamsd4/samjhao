/** The questions offered on the start page. The last ones are kept here, so they are there at once; newer ones wait for the next visit, and nothing changes under a finger. */
import { useEffect, useState } from 'react';
import { api } from './api.ts';

const KEY = 'samjhao:asks', WAIT = 6000;
const read = (): Record<string, string[]> => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
const kept = (lang: string) => { const x = read()[lang]; return Array.isArray(x) && x.length && x.every((q) => typeof q === 'string') ? x : null; };
const keep = (lang: string, asks: string[]) => { try { const all = read(); if (asks.length) all[lang] = asks; else delete all[lang]; localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* They are asked for again next time. */ } };
let age = 0;
/** After a lesson, or when what is known has changed, the old ones no longer fit. */
export function dropAsks() { age++; try { localStorage.removeItem(KEY); } catch { /* as above */ } }
if (typeof window !== 'undefined') addEventListener('samjhao:facts', dropAsks);

/** Null while they are on their way. Empty when there is nothing personal to offer. */
export function useAsks(lang: string): string[] | null {
  const [got, setGot] = useState<{ lang: string; asks: string[] | null }>(() => ({ lang, asks: kept(lang) })), [again, setAgain] = useState(0);
  useEffect(() => { const f = () => setAgain((n) => n + 1); addEventListener('samjhao:facts', f); return () => removeEventListener('samjhao:facts', f); }, []);
  useEffect(() => {
    let open = true; const mine = age, had = kept(lang);
    const show = (asks: string[]) => { if (open && !had) { open = false; setGot({ lang, asks }); } };
    setGot({ lang, asks: had });
    const late = setTimeout(() => show([]), WAIT);
    api.offers(lang).then((asks) => { if (mine !== age) return; keep(lang, asks); show(asks); }, () => show([]));
    return () => { open = false; clearTimeout(late); };
  }, [lang, again]);
  return got.lang === lang ? got.asks : kept(lang);
}
