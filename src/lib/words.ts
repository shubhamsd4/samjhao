import { language, type Lang } from '../../shared/languages.ts';
import type { TeacherId } from '../../shared/teachers.ts';
import bn from './screen/bn.json' with { type: 'json' };
import en from './screen/en.json' with { type: 'json' };
import gu from './screen/gu.json' with { type: 'json' };
import hi from './screen/hi.json' with { type: 'json' };
import hinglish from './screen/hinglish.json' with { type: 'json' };
import kn from './screen/kn.json' with { type: 'json' };
import ml from './screen/ml.json' with { type: 'json' };
import mr from './screen/mr.json' with { type: 'json' };
import od from './screen/od.json' with { type: 'json' };
import pa from './screen/pa.json' with { type: 'json' };
import ta from './screen/ta.json' with { type: 'json' };
import te from './screen/te.json' with { type: 'json' };

/** The words in the chat box, the teachers and the lessons, in the learner's language. The rest of the app is in English. */
export type Screen = typeof en;
export const SCREEN: Record<Lang, Screen> = { bn, en, gu, hi, hinglish, kn, ml, mr, od, pa, ta, te };

export const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** The tag browsers and screen readers know the language by. */
export const langTag = (id: string) => { const l = language(id).id; return l === 'hinglish' ? 'hi-Latn' : l === 'od' ? 'or' : l; };
export const fill = (text: string, x: Record<string, string | number | undefined>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(x[k] ?? ''));

export function words(lang: string) {
  const t = SCREEN[language(lang).id];
  return {
    ...t,
    reading: (n: number) => (n > 1 ? t.readingMany : t.readingOne),
    /** The teacher's name, written in this language. */
    named: (id: TeacherId) => ({ meera: t.nameMeera, kabir: t.nameKabir, zoya: t.nameZoya, rao: t.nameRao, dadi: t.nameDadi })[id],
    /** What the row of chapters is called while the lesson is being made. */
    ahead: (n: number) => (n > 1 ? fill(t.chapters, { n }) : t.chapterOne),
    nth: (n: number, of: number) => fill(t.place, { n, of }),
    /** "page 41" or "notes, page 41", as the server says it. A time stays as it is. */
    where: (at: string) => { const [, name, n] = at.match(/^(?:(.+), )?page (\S+)$/i) ?? []; return !n ? at : name ? fill(t.pageOf, { name, n }) : fill(t.onPage, { n }); },
    /** The tutor's own messages, and that a lesson failed. Any other is shown as it came. */
    told: (message: string) => (message === en.stopped ? t.stopped : message === en.again || /^(The lesson could not be (made|written)|Something went wrong)\. Please try again\.$/.test(message) ? t.again : message),
  };
}
