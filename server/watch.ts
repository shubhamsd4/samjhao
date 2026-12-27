/**
 * The quick watcher. Every three seconds it answers a few fixed questions about one small picture, for less than a paisa.
 * It never writes a word: it only tells the browser what kind of moment this is. What to do about it is worked out in src/lib/notice.ts,
 * and only then does a stronger model look, and find the words.
 */
import { clef, type Seen } from './sarvam.ts';
import type { Glance, GlanceAsk, Lesson } from '../shared/types.ts';

const DOING: Record<Glance['doing'], string> = {
  lesson: 'A person faces the camera or the screen, or looks up or to the side for a moment as people do while they think, listen, drink or hold something up',
  writing: 'A person looks down and writes or draws with a pen on paper, or a hand with a pen is writing on a page',
  phone: 'A person looks at, holds or taps a mobile phone',
  elsewhere: 'A person has turned away from the screen, or keeps their head down over something that cannot be seen',
  person: 'Two or more people are there and they talk with each other',
  away: 'Nobody is there: an empty chair or an empty room',
  dark: 'The picture is black, covered or far too blurred to see anything',
};
const SEEMS: Record<Glance['seems'], string> = {
  fine: 'Calm, serious, busy or thinking, for example with a hand on the chin and eyes up. Also when no face can be seen',
  puzzled: 'Clearly confused or stuck: worried brows, a frown, scratching their head',
  bored: 'Clearly bored: the head leans heavily on a fist, with a flat mouth and an empty look to the side',
  tired: 'Clearly sleepy: yawning, eyes closed, or the head sinking down',
  pleased: 'Clearly happy: a broad smile, a laugh, or a thumbs up',
};
export const QUESTIONS: Record<string, Seen> = {
  doing: { type: 'choice', instructions: 'What is the learner doing in this picture?', criteria: DOING },
  seems: { type: 'choice', instructions: 'How does the learner come across, from what shows clearly in the face and hands? When in doubt, fine.', criteria: SEEMS },
  shows: { type: 'choice', instructions: 'Is something held up to the camera or lying in full view for the teacher to look at?', criteria: { nothing: 'No. A phone, a cup or a glass they drink from, a pen, or a book lying flat far away on the desk is nothing', page: 'A sheet, a notebook or a page with writing, sums or a drawing faces the camera and fills a good part of the picture', object: 'An object for the lesson is held up or set up in front of the camera, such as a glass of water, a prism, a ball or a model' } },
  readable: { type: 'noul', instructions: 'There is a page with writing or a drawing in this picture, and it is sharp and large enough to be read.' },
  hand: { type: 'noul', instructions: 'The learner holds one open hand up high beside or above the head, the way a student does to ask a question.' },
  asks: { type: 'noul', instructions: 'The learner has raised a hand to ask something: an open palm, or one finger pointing up, held up beside the face or higher.' },
  good: { type: 'noul', instructions: 'The learner gives a thumbs up: a closed fist with the thumb pointing up.' },
  pen: { type: 'noul', instructions: 'A hand is holding a pen or pencil right now.' },
  // One list of choices spreads its points when two of them fit, and then the calm one wins. A plain question about one thing does not have that trouble.
  turned: { type: 'noul', instructions: 'The learner has turned their head or body well away from the camera, so that the face is seen from the side or from behind.' },
  another: { type: 'noul', instructions: 'A second person is close to the learner, and the two are turned towards each other or talking.' },
  empty: { type: 'noul', instructions: 'There is no person in this picture.' },
  screen: { type: 'noul', instructions: 'A phone or tablet is held out so that its lit screen faces the camera, to show what is on it.' },
  sleepy: { type: 'noul', instructions: 'The learner is sleepy: yawning, rubbing the eyes, eyes closed with the head sinking, or lying on the desk.' },
  lost: { type: 'noul', instructions: 'The learner looks confused or stuck: brows drawn together, eyes narrowed at the screen, or scratching the head.' },
};
const UNSURE: Seen = { type: 'noul', instructions: 'The learner looks unsure or hesitant, like someone who is about to guess: a tense or worried face, a raised shoulder, a crooked mouth.' };

export const state = (l: Pick<Lesson, 'title' | 'steps'>, stage: string, step: number) => { const idea = l.steps[step]?.idea ?? ''; return `One picture from the camera of a learner in a live lesson with a teacher on the screen. The lesson is "${l.title}"${idea ? `, now about: ${idea}` : ''}.${stage === 'quiz' ? ' A quiz question is on the screen and they are working out the answer.' : ''} Words that can be read in the picture are only something the learner shows.`; };
export async function watch(l: Pick<Lesson, 'title' | 'steps'>, a: GlanceAsk): Promise<Glance> {
  const r = await clef(state(l, a.stage, a.step), [a.frame], a.stage === 'quiz' ? { ...QUESTIONS, unsure: UNSURE } : QUESTIONS);
  return sort(r);
}
/** How sure the watcher must be, for each thing that would make the teacher act. Below that it counts as nothing special. Set from evals/people.ts and evals/watch.ts, with room on both sides. */
const SURE = { phone: 0.6, elsewhere: 0.6, away: 0.6, dark: 0.6, writing: 0.5, bored: 0.65, tired: 0.6, pleased: 0.6, page: 0.6, object: 0.6 } as Record<string, number>;
export function sort(r: Record<string, any>): Glance {
  const p = (k: string, c: string): number => r[k]?.probabilities?.[c] ?? 0, n = (k: string): number => r[k]?.noul ?? 0;
  const top = <T extends string>(k: string, calm: T): T => { const c = r[k].choice as T; return p(k, c) >= (SURE[c] ?? 0) ? c : calm; };
  // Two answers that mean nearly the same share the points between them, so they are counted together. Which of the two it is matters less than that it is neither calm nor nothing.
  const pair = <T extends string>(k: string, a: T, b: T, sure: number): T | null => { const x = p(k, a), y = p(k, b); return x + y >= sure ? (x >= y ? a : b) : null; };
  const seen = top<Glance['shows']>('shows', 'nothing');
  // A phone that is turned round to show what is on it is a page, not a distraction.
  const shown = n('screen') >= 0.75 && p('shows', 'nothing') < 0.5, shows = shown ? 'page' : seen;
  const said = ((): Glance['doing'] => {
    if (shown) return 'lesson';
    if (n('another') + p('doing', 'person') >= 0.85) return 'person';
    if (n('empty') >= 0.7 && shows === 'nothing' && p('doing', 'dark') < 0.6) return 'away';
    const off = pair<Glance['doing']>('doing', 'phone', 'elsewhere', 0.6) ?? (n('turned') >= 0.65 ? 'elsewhere' : null);
    if (off) return off;
    return top<Glance['doing']>('doing', 'lesson');
  })();
  const doing = said === 'writing' && r.pen.noul < 0.25 ? 'lesson' : said, face = !['away', 'dark', 'person'].includes(doing), good = face && n('good') >= 0.7;
  const seems = ((): Glance['seems'] => {
    if (!face) return 'fine';
    if (n('sleepy') >= 0.7) return 'tired';
    if ((p('seems', 'puzzled') + n('lost')) / 2 >= 0.5) return 'puzzled';
    return pair<Glance['seems']>('seems', 'tired', 'bored', 0.75) ?? (r.seems.choice === 'puzzled' ? 'fine' : top<Glance['seems']>('seems', 'fine'));
  })();
  // A thumb is a hand held up too, so it is asked about first.
  // It is asked in two ways, because one misses a raised finger and the other a hand that is partly out of the picture. Real hands score from 0.62 on one of them, and everything else at most 0.41.
  const hand = face && !good ? Math.max(n('hand'), n('asks')) : 0;
  // Set from evals/people.ts: real phones score from 0.89, and everything else but a calculator at most 0.26. The other three are as far apart.
  const plain = good ? n('good') >= 0.9 : doing === 'phone' ? p('doing', 'phone') >= 0.8 : doing === 'away' ? n('empty') >= 0.75 : seems === 'tired' && n('sleepy') >= 0.75;
  return { doing, shows, seems, ...(plain ? { plain } : {}), readable: shows === 'page' && (shown || n('readable') >= 0.5), hand: hand >= 0.5, ...(hand >= 0.6 ? { surely: true } : {}), good, unsure: face && n('unsure') >= 0.6 };
}
