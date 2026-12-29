import { useEffect, useState } from 'react';
import { CARDS, EVERY, subjectOf } from '../../shared/lessons.ts';
import en from './library/en.json' with { type: 'json' };
import hinglish from './library/hinglish.json' with { type: 'json' };

/** The words of the ready lessons in one language. A lesson has its short name, the question on its card, and three more to go on with. */
export interface Library { ui: typeof en.ui; subjects: Record<string, string>; chapters: Record<string, string>; lessons: Record<string, string[]> }
const FILES: Record<string, () => Promise<{ default: Library }>> = {
  hi: () => import('./library/hi.json'), bn: () => import('./library/bn.json'), ta: () => import('./library/ta.json'), te: () => import('./library/te.json'), mr: () => import('./library/mr.json'),
  gu: () => import('./library/gu.json'), kn: () => import('./library/kn.json'), ml: () => import('./library/ml.json'), pa: () => import('./library/pa.json'), od: () => import('./library/od.json'),
};
export interface Words { lang: string; lib: Library }
const got = new Map<string, Library>([['en', en], ['hinglish', hinglish]]);
const kept = (lang: string): Words | null => { const id = lang in FILES || got.has(lang) ? lang : 'hinglish', lib = got.get(id); return lib ? { lang: id, lib } : null; };

/** The lessons in this language. The ones before stay until these have come, so nothing blinks. */
export function useLibrary(lang: string): Words | null {
  const [now, setNow] = useState<Words | null>(() => kept(lang));
  useEffect(() => {
    let on = true; const had = kept(lang);
    if (had) { setNow(had); return; }
    FILES[lang]().then((m) => { got.set(lang, m.default); if (on) setNow({ lang, lib: m.default }); }, () => { if (on) setNow((x) => x ?? kept('hinglish')); });
    return () => { on = false; };
  }, [lang]);
  return now;
}

/** Hinglish is spelled in many ways: "paani" and "pani" are the same word. */
const near = (x: string) => x.normalize('NFC').toLowerCase().replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u');
/** The lessons that have all these words, in this language, in English or in Hinglish. */
export function seek(lib: Library, text: string): string[] {
  const want = near(text).split(/[\s,.?!।]+/).filter(Boolean);
  if (!want.length) return [];
  return EVERY.filter((id) => { const has = near([...lib.lessons[id], lib.subjects[subjectOf(id).id], ...hinglish.lessons[id as keyof typeof hinglish.lessons], CARDS[id].find].join(' ')); return want.every((w) => has.includes(w)); });
}
