/** The library of 3D models. A model is kept here once and used in every lesson: a file in public/models and a card in shared/play/models. */
import type { Lang } from '../languages.ts';
import type { Body } from './card.ts';
import { COMPUTER } from './models/computer.ts';
import { LUNGS } from './models/lungs.ts';
import { KIDNEY } from './models/kidney.ts';
import { TEETH } from './models/teeth.ts';
import { EAR } from './models/ear.ts';
import { EARTH } from './models/earth.ts';
import { BODY } from './models/body.ts';
import { BRAIN } from './models/brain.ts';
import { ENGINE } from './models/engine.ts';
import { EYE } from './models/eye.ts';
import { BUTTERFLYLIFE } from './models/butterflylife.ts';
import { BUTTERFLY } from './models/butterfly.ts';
import { FROGLIFE } from './models/froglife.ts';
import { FROG } from './models/frog.ts';
import { HONEYBEE } from './models/honeybee.ts';
import { DNA } from './models/dna.ts';
import { MOLECULES } from './models/molecules.ts';
import { MOTOR } from './models/motor.ts';
import { SOLID } from './models/solids.ts';
import { HEART } from './models/heart.ts';
import { ANIMALCELL } from './models/animalcell.ts';
import { BACTERIUM } from './models/bacterium.ts';
import { PLANTCELL } from './models/plantcell.ts';
import { MUSCLE } from './models/muscles.ts';
import { PHOTOSYNTHESIS } from './models/photosynthesis.ts';
import { SEED } from './models/seed.ts';
import { WATERCYCLE } from './models/watercycle.ts';
import { RIVER } from './models/river.ts';
import { CYCLONE } from './models/cyclone.ts';
import { FLOWER } from './models/flower.ts';
import { STATES } from './models/states.ts';
import { ATOM } from './models/atom.ts';
import { CIRCUIT } from './models/circuit.ts';
import { TWOCIRCUITS } from './models/twocircuits.ts';
import { VOLCANO } from './models/volcano.ts';
import { PLATES } from './models/plates.ts';
import { DAYNIGHT } from './models/daynight.ts';
import { SEASONS } from './models/seasons.ts';
import { SOLAR } from './models/solarsystem.ts';
import { ACID } from './models/acid.ts';
import { ANGLES } from './models/angles.ts';
import { BOND } from './models/bond.ts';
import { FRACTIONS } from './models/fractions.ts';
import { GRAPH } from './models/graph.ts';
import { PERIODIC } from './models/periodic.ts';
import { PYTHAGORAS } from './models/pythagoras.ts';
import { CIRCLE } from './models/circle.ts';
import { INTERNET } from './models/internet.ts';
import { BINARY } from './models/binary.ts';
import { CODE } from './models/code.ts';
import { PRISM } from './models/prism.ts';
import { SOUND } from './models/sound.ts';
import { GRAVITY } from './models/gravity.ts';
import { PULLEY } from './models/pulley.ts';
import { LENS } from './models/lens.ts';
export type { Body, Clip, Kind, Knob, Part } from './card.ts';

// When a text fits two models the first wins, so one that many lessons mention, such as the animal cell, is last.
export const BODIES: Record<string, Body> = {
  heart: HEART,
  // The close-ups of single organs come before the whole body, which also has them.
  lungs: LUNGS,
  kidney: KIDNEY,
  teeth: TEETH,
  ear: EAR,
  body: BODY,
  brain: BRAIN,
  cyclone: CYCLONE,
  eye: EYE,
  muscles: MUSCLE,
  daynight: DAYNIGHT,
  volcano: VOLCANO,
  plates: PLATES,
  engine: ENGINE,
  binary: BINARY,
  code: CODE,
  computer: COMPUTER,
  motor: MOTOR,
  dna: DNA,
  acid: ACID,
  bond: BOND,
  periodic: PERIODIC,
  fractions: FRACTIONS,
  graph: GRAPH,
  angles: ANGLES,
  molecules: MOLECULES,
  prism: PRISM,
  solids: SOLID,
  seasons: SEASONS,
  earth: EARTH,
  solarsystem: SOLAR,
  butterflylife: BUTTERFLYLIFE,
  butterfly: BUTTERFLY,
  froglife: FROGLIFE,
  frog: FROG,
  honeybee: HONEYBEE,
  photosynthesis: PHOTOSYNTHESIS,
  flower: FLOWER,
  lens: LENS,
  sound: SOUND,
  gravity: GRAVITY,
  pulley: PULLEY,
  seed: SEED,
  states: STATES,
  river: RIVER,
  watercycle: WATERCYCLE,
  atom: ATOM,
  twocircuits: TWOCIRCUITS,
  circuit: CIRCUIT,
  pythagoras: PYTHAGORAS,
  circle: CIRCLE,
  internet: INTERNET,
  bacterium: BACTERIUM,
  plantcell: PLANTCELL,
  animalcell: ANIMALCELL,
};

/** The model a text is about, if the library has one. An entry of several words needs all of them, in any order, and wins over single words. */
export const bodyFor = (text: string): Body | null => {
  // A joiner that nobody sees can stand inside a word (ହୃତ୍‌ପିଣ୍ଡ) or before its ending (ಎಲೆಕ್ಟ್ರಾನ್‌ಗಳು): the word counts whole and in its pieces.
  const flat = (x: string) => x.normalize('NFC').toLowerCase(), whole = (x: string) => flat(x).replace(/[\u200c\u200d]/g, ''), has = [...new Set([flat(text), whole(text)].flatMap((x) => x.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []))];
  const all = Object.values(BODIES).filter((b) => !b.not?.some((w) => has.some((h) => h.startsWith(whole(w))))), many = (w: string) => w.includes(' ');
  const word = (w: string) => whole(w).split(' ').every((x) => has.includes(x)), stem = (w: string) => whole(w).split(' ').every((x) => has.some((h) => h.startsWith(x)));
  return all.find((b) => b.words.some((w) => many(w) && word(w)) || b.stems.some((w) => many(w) && stem(w))) ?? all.find((b) => b.words.some(word) || b.stems.some(stem))
    ?? all.find((b) => b.alone?.some((w) => word(w) && whole(w).split(' ').length === has.filter((h) => h !== 'the').length)) ?? null;
};
export const rest = (b: Body): Record<string, number> => Object.fromEntries(b.knobs.filter((k) => !k.free).map((k) => [k.id, k.value]));
export interface View { part: string; at: Record<string, number>; hide: string[] }
/** Each step's changes, added up, so every line knows by itself how the model is set.
 * A part inside is never lit in a shut model, a lit part is never hidden, a new heart rate is not shown in slow motion, an angle stays until another part is lit, and a new movement is shown from its own best side, running.
 * Another kind starts afresh, and a part that this kind does not have brings the first one that has it. */
export function settle(b: Body, steps: Move[], from: View = { part: '', at: rest(b), hide: [] }): View[] {
  let { part, at, hide } = from;
  return steps.map((s) => {
    const sets = Object.fromEntries(s.set.map((x) => [x.id, x.to])), was = at.speed, before = part;
    if (b.kinds) {
      const has = (n: number) => !s.part || b.kinds![n - 1].parts.includes(s.part), to = sets.kind ?? (has(at.kind) ? at.kind : b.kinds.findIndex((_, i) => has(i + 1)) + 1);
      if (!has(to)) s = { ...s, part: '' }; if (to !== at.kind) { at = { ...rest(b), kind: to }; hide = []; part = ''; }
    }
    at = { ...at }; if (s.part !== part || ['turn', 'tilt'].some((k) => k in sets)) { delete at.turn; delete at.tilt; }
    if (s.part !== part) delete at.zoom; if ('speed' in sets) delete at.moment;
    if ('move' in sets && sets.move !== at.move) { delete at.moment; delete at.turn; delete at.tilt; delete at.zoom; if (at.speed === 0) at.speed = 100; }
    Object.assign(at, sets);
    if ('beat' in sets && at.speed === was && 'speed' in at) at.speed = 100;
    part = s.hide.includes(s.part) ? '' : s.part;
    hide = [...new Set([...hide.filter((p) => !s.back.includes(p)), ...s.hide])].filter((p) => p !== part);
    if (b.inside.includes(part) && !hide.length && !(at.open >= 60 || at.apart >= 40)) at['open' in at ? 'open' : 'apart'] = 100;
    // A part that goes away when the model is opened is lit on a shut one.
    if (at.open > 35 && b.parts.find((p) => p.id === part)?.nodes.every((n) => b.cutaway?.goes.includes(n))) at.open = 0;
    if (!hide.length) at = { ...at, ...Object.fromEntries(Object.entries(b.best?.[part] ?? {}).filter(([k]) => !b.knobs.find((x) => x.id === k)?.free || (part !== before && !(k in sets)))) };
    return { part, at, hide };
  });
}
/** What the learner sees a part called. */
export const nameOf = (b: Body, id: string, lang: Lang): string => { const i = b.parts.findIndex((p) => p.id === id); return i < 0 ? '' : lang === 'en' ? b.parts[i].en : lang === 'hinglish' ? b.parts[i].name : b.names[lang][i]; };
/** What a teacher needs to know to use the model. */
export const sheet = (b: Body, lang: Lang = 'en') => `PARTS (each one can also be hidden, to see what is behind it, and brought back)\n${b.parts.map((p) => `${p.id}: ${p.en}${lang === 'en' ? '' : `, on the screen "${nameOf(b, p.id, lang)}"`}`).join('\n')}\n${lang === 'en' ? '' : 'When you speak of a part, call it what the screen calls it.\n'}KNOBS\n${b.knobs.map((k) => `${k.id}: ${k.min} to ${k.max}. ${k.means}`).join('\n')}\nFACTS\n${b.facts}`;
/** One line's view, as a lesson writer notes it: "mitral open=100 speed=25 hide=rv". */
export function note(b: Body, text: string): Move {
  const pairs = [...text.toLowerCase().matchAll(/([a-z]+)\s*=\s*([a-z]+(?:\s*,\s*[a-z]+)*|-?[\d.]+)/g)], list = (k: string) => pairs.filter((m) => m[1] === k).flatMap((m) => m[2].split(/\s*,\s*/));
  let words = text.toLowerCase(); for (const m of pairs) words = words.replace(m[0], ' ');
  return known(b, { part: (words.match(/[a-z]+/g) ?? []).find((w) => b.parts.some((p) => p.id === w)), set: pairs.map((m) => { const move = (m[1] === 'move' ? b.clips ?? [] : m[1] === 'kind' ? b.kinds ?? [] : []).findIndex((c) => c.id === m[2]) + 1; return { id: m[1], to: move || Number(m[2]) }; }), hide: list('hide'), back: list('back') });
}

/** What the learner sees from here on. `back` brings hidden parts back; 'all' is every part. */
export interface Move { part: string; set: { id: string; to: number }[]; hide: string[]; back: string[] }
/** One moment of an answer: what is said, and what the learner sees while it is said. */
export interface Beat extends Move { say: string }
/** Keeps to what the model has: known parts, known knobs, values within their range. */
function known(b: Body, s: any): Move {
  const set = (Array.isArray(s?.set) ? s.set : []).flatMap((x: any) => { const k = b.knobs.find((k) => k.id === x?.id), n = Number(x?.to), to = k?.round ? ((((n + 180) % 360) + 360) % 360) - 180 : k?.whole ? Math.round(n) : n; return k && Number.isFinite(to) ? [{ id: k.id, to: Math.min(k.max, Math.max(k.min, to)) }] : []; });
  const ids = b.parts.map((p) => p.id), some = (x: unknown): string[] => (Array.isArray(x) ? ids.filter((i) => x.includes(i)) : []);
  return { part: ids.includes(s?.part) ? s.part : '', set, hide: some(s?.hide), back: Array.isArray(s?.back) && s.back.includes('all') ? ids : some(s?.back) };
}
export const tidy = (b: Body, steps: unknown): Beat[] => (Array.isArray(steps) ? steps : []).slice(0, 6).flatMap((s: any) => { const say = String(s?.say ?? '').trim(); return say ? [{ say, ...known(b, s) }] : []; });
