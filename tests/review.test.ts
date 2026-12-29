import { describe, expect, it } from 'vitest';
import { ShotReview, type Timers } from '../src/core/review';
import type { Zone } from '../src/core/zones';

function setup() {
  const confirmed: [Zone, number][] = [];
  let pending: (() => void) | null = null;
  const timers: Timers = { set: fn => { pending = fn; return 1; }, clear: () => { pending = null; } };
  const r = new ShotReview((z, t) => confirmed.push([z, t]), timers);
  return { r, confirmed, expire: () => pending?.() };
}

describe('shot review', () => {
  it('confirms when 2 of the 4 nearby frames were on target', () => {
    const { r, confirmed } = setup();
    r.frame(100, 'torso'); r.frame(190, null);
    r.start(200);
    r.frame(290, 'torso'); r.frame(380, null);
    expect(confirmed).toEqual([['torso', 200]]);
  });
  it('rejects when only one frame was on target', () => {
    const { r, confirmed } = setup();
    r.frame(100, null); r.frame(190, 'head');
    r.start(200);
    r.frame(290, null); r.frame(380, null);
    expect(confirmed).toEqual([]);
  });
  it('breaks ties toward the less damaging zone', () => {
    const { r, confirmed } = setup();
    r.frame(100, 'head'); r.frame(190, 'arm');
    r.start(200);
    r.frame(290, 'arm'); r.frame(380, 'head');
    expect(confirmed[0][0]).toBe('arm');
  });
  it('ignores frames before notBefore (a duel\'s "¡ya!")', () => {
    const { r, confirmed } = setup();
    r.frame(100, 'head'); r.frame(150, 'head');
    r.start(200, 180);
    r.frame(290, null); r.frame(380, null);
    expect(confirmed).toEqual([]);
  });
  it('decides with what it has when frames stop coming', () => {
    const { r, confirmed, expire } = setup();
    r.frame(100, 'leg'); r.frame(190, 'leg');
    r.start(200);
    expire();
    expect(confirmed).toEqual([['leg', 200]]);
  });
});
