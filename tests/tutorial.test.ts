import { describe, expect, it } from 'vitest';
import { Tutorial } from '../src/core/tutorial';

describe('tutorial', () => {
  it('goes from aiming to shooting to the floor', () => {
    const t = new Tutorial();
    expect(t.tick(false, false)).toBe('aim');
    expect(t.tick(true, false)).toBe('shoot');
    expect(t.tick(false, false)).toBe('aim');
    expect(t.step).toBe(2);
    t.hit();
    expect(t.tick(true, false)).toBe('floor');
    expect(t.step).toBe(3);
    expect(t.tick(false, true)).toBe('done');
  });
  it('pointing at the floor early does not skip the shot', () => expect(new Tutorial().tick(false, true)).toBe('aim'));
  it('skips the floor without a sensor', () => { const t = new Tutorial(); t.hit(); expect(t.tick(false, null)).toBe('done'); });
});
