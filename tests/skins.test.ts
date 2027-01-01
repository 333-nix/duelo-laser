import { describe, expect, it } from 'vitest';
import { ALERT, SKINS, skinOf, type RGB } from '../src/core/skins';

const apart = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('blaster skins', () => {
  it('have unique ids and names', () => {
    expect(new Set(SKINS.map(s => s.id)).size).toBe(SKINS.length);
    expect(new Set(SKINS.map(s => s.name)).size).toBe(SKINS.length);
  });
  it.each(SKINS.map(s => [s.name, s] as const))("%s: its energy can't be mistaken for a hit, an empty gun or another skin", (_n, s) => {
    expect(apart(s.energy, ALERT)).toBeGreaterThan(110);
    for (const o of SKINS) if (o !== s) expect(apart(s.energy, o.energy)).toBeGreaterThan(70);
  });
  it('falls back to the first one', () => {
    expect(skinOf('hielo').name).toBe('Hielo');
    for (const id of [null, '', 'no-existe']) expect(skinOf(id)).toBe(SKINS[0]);
  });
});
