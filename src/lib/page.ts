import { useEffect, useState } from 'react';
import { roman } from '../../shared/roman.ts';
import hinglish from './page/hinglish.json' with { type: 'json' };

/** The start page's words in one language, with the same teaching in each teacher's way of talking. Written and checked by evals/page.ts. */
type File = typeof hinglish;
export type Page = File['page'] & { by: File['by'] };
const flat = (f: File): Page => ({ ...f.page, by: f.by });
const FILES: Record<string, () => Promise<{ default: File }>> = {
  en: () => import('./page/en.json'), hi: () => import('./page/hi.json'), bn: () => import('./page/bn.json'), ta: () => import('./page/ta.json'), te: () => import('./page/te.json'), mr: () => import('./page/mr.json'),
  gu: () => import('./page/gu.json'), kn: () => import('./page/kn.json'), ml: () => import('./page/ml.json'), pa: () => import('./page/pa.json'), od: () => import('./page/od.json'),
};

/** The page in this language. The one before it stays until this one has come, so nothing blinks. */
export function usePage(lang: string): { lang: string; page: Page } | null {
  const [now, setNow] = useState<{ lang: string; page: Page } | null>(lang in FILES ? null : { lang: 'hinglish', page: flat(hinglish) });
  useEffect(() => {
    let on = true;
    (FILES[lang]?.() ?? Promise.resolve({ default: hinglish })).then((m) => { if (on) setNow({ lang, page: flat(m.default) }); }, () => { if (on) setNow((x) => x ?? { lang: 'hinglish', page: flat(hinglish) }); });
    return () => { on = false; };
  }, [lang]);
  return now;
}
/** What is read aloud is written for the voice. This is how it is shown. */
export const shown = (text: string, lang: string) => (lang === 'hinglish' ? roman(text) : text);
