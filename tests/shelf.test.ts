import { beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import type { Lesson } from '../shared/types.ts';
import { command } from '../shared/commands.ts';

class Store { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, v); (this as any)[k] = v; } removeItem(k: string) { this.m.delete(k); delete (this as any)[k]; } }
const { add, keep, lessons, placeOf, remove, rename, unlisted } = await import('../src/lib/shelf.ts');
const l: Lesson = JSON.parse(fs.readFileSync(new URL('../evals/fixtures/light.json', import.meta.url), 'utf8'));
beforeEach(() => { (globalThis as any).localStorage = new Store(); });

describe('the list of lessons', () => {
  it('remembers the place and how each idea went', () => {
    add(l, 1); add({ ...l, id: 'b' }, 2); keep(l, 1, { 0: 'first' }, false);
    expect(lessons().map((x) => x.id)).toEqual(['b', l.id]); expect(lessons()[1]).toMatchObject({ n: 2, of: l.steps.length, marks: { [l.steps[0].id]: 'first' } }); expect(placeOf(l.id)).toBe(1);
    keep(l, 3, {}, true); expect(lessons()[1].done).toBe(true); expect(placeOf(l.id)).toBe(0);
  });
  it('keeps a new name, and does not bring back a lesson that was removed', () => {
    add(l); rename(l.id, ' My notes '); keep(l, 2, {}, false); expect(lessons()[0].name).toBe('My notes'); rename(l.id, '  '); expect(lessons()[0].name).toBeUndefined();
    remove(l.id); keep(l, 3, {}, false); expect(lessons()).toEqual([]); expect(unlisted()).toEqual([]);
  });
  it('survives a broken list and finds lessons from before it existed', () => { localStorage.setItem('samjhao:lessons', '{oops'); expect(lessons()).toEqual([]); localStorage.setItem('samjhao:place:old', '2'); expect(unlisted()).toEqual(['old']); });
  it('hears the request to open it', () => {
    for (const x of ['side bar kholo', 'Sidebar dikhao', 'meri lessons dikhao', 'open the side bar', 'show me my lessons', 'साइडबार खोलो']) expect(command(x), x).toBe('menu');
    for (const x of ['side mein kya hai?', 'is lesson mein kya hai', 'lesson aage badhao']) expect(command(x), x).not.toBe('menu');
  });
});
it('puts the lesson that was opened last on top', async () => {
  const { touch } = await import('../src/lib/shelf.ts');
  add(l, 1); add({ ...l, id: 'b' }, 2); expect(lessons()[0].id).toBe('b'); touch(l.id, 3); expect(lessons().map((x) => x.id)).toEqual([l.id, 'b']);
});
