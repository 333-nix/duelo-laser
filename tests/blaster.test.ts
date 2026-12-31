import { describe, expect, it } from 'vitest';
import { MAX_AMMO } from '../src/config';
import { buildBlaster } from '../src/core/blaster';

const screens = [['iPhone', 844, 390], ['iPhone SE', 667, 375], ['vertical', 390, 844], ['tablet', 1024, 768]] as const;

describe('blaster', () => {
  it.each(screens)('%s: muzzle sits between the crosshair and the bottom right corner', (_n, w, h) => {
    const { muzzle: m } = buildBlaster(w, h);
    expect(m.x).toBeGreaterThan(0); expect(m.x).toBeLessThan(w / 2);
    expect(m.y).toBeGreaterThan(0); expect(m.y).toBeLessThan(h / 2);
  });
  it.each(screens)('%s: nothing covers the crosshair (32 px around the center)', (_n, w, h) => {
    const b = buildBlaster(w, h);
    for (const f of [...b.back, ...b.front]) for (const p of f.pts) expect(Math.hypot(p.x, p.y)).toBeGreaterThan(32);
    expect(Math.hypot(b.muzzle.x, b.muzzle.y) - b.muzzle.r).toBeGreaterThan(32);
  });
  it.each(screens)('%s: stays in the bottom right quarter, where its canvas is', (_n, w, h) => {
    const b = buildBlaster(w, h);
    for (const f of [...b.back, ...b.front]) for (const p of f.pts) { expect(p.x).toBeGreaterThan(0); expect(p.y).toBeGreaterThan(0); }
  });
  it('has one energy cell per shot, all on screen', () => {
    for (const [, w, h] of screens) {
      const { cells } = buildBlaster(w, h);
      expect(cells).toHaveLength(MAX_AMMO);
      for (const p of cells.flat()) { expect(p.x).toBeLessThan(w / 2); expect(p.y).toBeLessThan(h / 2); }
    }
  });
});
