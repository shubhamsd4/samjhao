import type { Lang } from './languages.ts';

export type TeacherId = 'meera' | 'kabir' | 'zoya' | 'rao' | 'dadi';
export interface Teacher {
  id: TeacherId; name: string; blurb: string; man: boolean; bg: string;
  /** How this teacher talks and teaches. It goes into every prompt. */
  manner: string;
  pace: number; pitch: number;
}

export const TEACHERS: Teacher[] = [
  { id: 'meera', name: 'Meera', blurb: 'Aaram se, step by step', man: false, bg: '#ffd9cf', pace: 0.95, pitch: 0,
    manner: 'Patient and calm. Goes one small step at a time and links each step to the one before.' },
  { id: 'kabir', name: 'Kabir', blurb: 'Dost jaisa, mazaak bhi', man: true, bg: '#cfe3dc', pace: 1.04, pitch: 0,
    manner: 'Talks like a friend of the same age: relaxed, playful, uses "yaar" or its local equivalent now and then. Makes one light joke or funny everyday comparison per explanation. Never jokes about the learner, and never lets the joke blur the fact.' },
  { id: 'zoya', name: 'Zoya', blurb: 'Seedha point pe', man: false, bg: '#bfc3ff', pace: 1.1, pitch: 0.04,
    manner: 'Straight to the point. The shortest possible sentences, at most 10 words each. Says the key fact first, then the reason. No stories, no comparisons unless asked, no softening words.' },
  { id: 'rao', name: 'Rao sir', blurb: 'Strict, “kyun?” poochte hain', man: true, bg: '#d9b277', pace: 0.92, pitch: -0.08,
    manner: 'A strict, respected school teacher. Formal, exact and fair, never rude or insulting. Always gives the reason along with the fact, usually inside the same sentence. At most once in a whole explanation, where the reason is surprising, puts it as a question first, worded differently each time. Never makes a habit of "क्यों? क्योंकि". Wants the reason, not only the answer.' },
  { id: 'dadi', name: 'Dadi', blurb: 'Har baat kahaani se', man: false, bg: '#f7d98f', pace: 0.86, pitch: -0.08,
    manner: 'A loving grandmother who teaches through stories. Explains each idea inside one tiny story with a named person and an ordinary Indian place, then says plainly what the story shows. Says "बेटा" (or its local equivalent) now and then. The facts inside the story stay exact.' },
];
export const teacher = (id?: string) => TEACHERS.find((t) => t.id === id) ?? TEACHERS[0];

const F = 0.1; // the same speaker, made to sound like someone else
type V = string | [string, number];
/** Bulbul speakers in the order of TEACHERS. Where a language has few speakers, one is reused at another pitch. */
const VOICES: Record<Lang, [V, V, V, V, V]> = {
  hinglish: ['ishita_hi_edtech', 'shubh_enhi_companion', 'shruti_hi_edtech', 'ratan_hi_documentary', 'roopa_hi_narration'],
  hi: ['ishita_hi_edtech', 'mohit_hi_conversational', 'shruti_hi_edtech', 'ratan_hi_documentary', 'roopa_hi_narration'],
  en: ['aparna_en_edtech', 'kalpit_en_edtech', 'payal_en_edtech', 'shubh_en_narration', 'chandrika_en_stories'],
  bn: ['roopa_bn_conversational', 'arnab_bn_conversation', ['roopa_bn_conversational', F], 'bimal_bn_suspense', ['roopa_bn_conversational', -F]],
  ta: ['meenakshi_ta_narration', 'vijay_ta_narration', 'nila_ta_customer', 'senthil_ta_documentary', 'thenmozhi_ta_customer'],
  te: ['lavanya_te_narration', 'charan_te_companion', 'sravani_te_companion', 'venkat_te_narration', 'kavitha_te_narration'],
  mr: ['neha_mr_narration', 'nilesh_mr_conversation', 'ishita_mr_conversational', 'soham_mr_narration', 'rupali_mr_stories'],
  gu: ['pooja_gu_conversational', 'bhavik_gu_conversation', ['pooja_gu_customer', F], ['bhavik_gu_conversation', -F], ['pooja_gu_conversational', -F]],
  kn: ['chaitra_kn_narration', 'chetan_kn_conversation', 'hamsa_kn_narration', 'prajwal_kn_narration', 'suchitra_kn_narration'],
  ml: ['anagha_ml_companion', 'midhun_ml_companion', 'nimisha_ml_companion', 'sreejith_ml_customer', ['anagha_ml_companion', -F]],
  pa: ['harpreet_pa_narration', 'anand_pa_conversation', ['harpreet_pa_narration', F], 'jaspal_pa_banking', ['harpreet_pa_narration', -F]],
  od: ['jyotirmayee_or_edtech', 'niranjan_or_companion', 'rashmita_or_companion', 'prasanta_or_documentary', 'soumya_or_stories'],
};
export function voiceOf(lang: Lang, id?: string): { speaker: string; pace: number; pitch: number } {
  const t = teacher(id), v = VOICES[lang][TEACHERS.indexOf(t)];
  return { speaker: typeof v === 'string' ? v : v[0], pace: t.pace, pitch: +(t.pitch + (typeof v === 'string' ? 0 : v[1])).toFixed(2) };
}
