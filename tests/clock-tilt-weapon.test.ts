import { describe, expect, it } from 'vitest';
import { ClockSync } from '../src/core/clock';
import { TiltTracker, zFromOrientation } from '../src/core/tilt';
import { Weapon } from '../src/core/weapon';

describe('clock sync', () => {
  it('keeps the offset from the fastest round trip', () => {
    const c = new ClockSync(); // host clock = ours + 1000
    c.sample(0, 1100, 200);   // slow, asymmetric
    c.sample(500, 1520, 540); // fast
    expect(c.offset).toBeCloseTo(1000, 0);
    expect(c.toLocal(3000)).toBeCloseTo(2000, 0);
    expect(c.bestRtt).toBe(40);
  });
  it('ignores impossible samples', () => {
    const c = new ClockSync();
    c.sample(100, 50, 90);
    expect(c.synced).toBe(false);
  });
});

describe('tilt', () => {
  it('detects pointing at the floor with hysteresis', () => {
    const t = new TiltTracker();
    const evs = [0, 0, 9.8, 9.8, 9.8, 9.8, 6, 5, 9.8, 1, 1, 1].map((z, i) => t.feed(z, i));
    expect(evs.filter(Boolean)).toEqual(['lower', 'raise']);
  });
  it('derives z from orientation', () => {
    expect(zFromOrientation(0, 0)).toBeCloseTo(9.81);
    expect(zFromOrientation(90, 0)).toBeCloseTo(0);
  });
});

describe('weapon', () => {
  it('fires six shots and reloads', () => {
    const w = new Weapon();
    expect(Array.from({ length: 7 }, () => w.fire())).toEqual([true, true, true, true, true, true, false]);
    expect(w.reload()).toBe(true);
    expect(w.reload()).toBe(false);
  });
});
