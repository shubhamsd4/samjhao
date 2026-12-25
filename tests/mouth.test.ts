import { expect, it } from 'vitest';
import { openFor } from '../src/lib/mouth.ts';

it('stays shut for silence and hiss, opens with the voice, and never goes past wide open', () => {
  expect(openFor(0)).toBe(0); expect(openFor(0.01)).toBe(0);
  expect(openFor(0.05)).toBeGreaterThan(0.1); expect(openFor(0.12)).toBeGreaterThan(openFor(0.05)); expect(openFor(0.9)).toBe(1);
});
