/** A model in the real lesson screen, without a server or a paid call. */
import '../../e2e/stage.tsx';
import { BODIES, nameOf, rest, settle } from '../../shared/play/bodies.ts';
import type { Lang } from '../../shared/languages.ts';

Object.assign(window, { slide(id: string, lang: Lang, part: string, set: Record<string, number>) {
  const b = BODIES[id], shows = settle(b, [{ part, set: Object.entries(set).map(([id, to]) => ({ id, to })), hide: [], back: [] }], { part: '', at: rest(b), hide: [] });
  const slide = { id: 's-i1', kind: 'made', title: nameOf(b, part, lang) || b.name, visual: { type: 'model', body: id, shows }, lines: [{ say: '', caption: '', focus: ['1'] }] };
  const lesson = { id: 'x', title: b.name, lang, teacher: 'meera', kind: 'topic', topic: b.name, sources: [], keyterms: [], intro: [], steps: [{ id: 'i1', idea: b.name, where: '', state: 'slide', slide }] };
  (window as any).show({ lesson, building: false, view: { kind: 'slide', step: 0, slide }, mode: 'speak', caption: '', heard: '', focus: ['1'], reached: 1, own: false, paused: false, muted: false, speed: 1, captions: true, mic: 'on', net: 'ok', outcomes: {}, error: '', notice: '', pictures: {}, photos: {}, camera: false, holding: false, care: null, guess: null }, false);
} });
