import { describe, expect, it } from 'vitest';
import { decidingFrame } from '../src/core/replay';

describe('frame that decided the round', () => {
  const miss = { t: 100, zone: null }, arm = { t: 190, zone: 'arm' as const }, head = { t: 280, zone: 'head' as const };
  it('is the click itself on a direct hit', () => expect(decidingFrame([{ t: 100, zone: 'head' }, head], 100, 'head')?.t).toBe(100));
  it('is the frame with the zone that counted after a review', () => expect(decidingFrame([miss, arm, head], 100, 'head')).toBe(head));
  it('falls back to any frame on a body, then to the click', () => {
    expect(decidingFrame([miss, arm], 100, 'leg')).toBe(arm);
    expect(decidingFrame([miss], 100, 'leg')).toBe(miss);
  });
  it('ignores frames of earlier shots', () => expect(decidingFrame([{ t: 20, zone: 'head' }, miss], 100, 'head')).toBe(miss));
  it('is null without frames', () => expect(decidingFrame([], 100, 'leg')).toBeNull());
});
