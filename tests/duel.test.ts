import { describe, expect, it } from 'vitest';
import { DuelRound, FOUL, MISS, judgeDuel } from '../src/core/duel';

const round = () => new DuelRound('d1', 5000, 2000, 5000);

describe('duel round', () => {
  it('arms, says go, and times the hit from "¡ya!"', () => {
    const r = round();
    expect(r.tick(2000, true)).toEqual({ type: 'armed' });
    expect(r.tick(5000, true)).toEqual({ type: 'go' });
    r.raised(5150);
    expect(r.hit(5312)).toEqual({ type: 'hit', react: 312 });
    expect(r.draw).toBe(150);
    expect(r.result).toBe(312);
  });
  it('fouls when the phone is up at arming time', () => {
    const r = round();
    expect(r.tick(2000, false)).toMatchObject({ type: 'foul' });
    expect(r.result).toBe(FOUL);
  });
  it('arms without a sensor', () => {
    expect(round().tick(2000, null)).toEqual({ type: 'armed' });
  });
  it('fouls when raised or fired before "¡ya!"', () => {
    const a = round(); a.tick(2000, true);
    expect(a.raised(3000)).toMatchObject({ type: 'foul' });
    const b = round(); b.tick(2000, true);
    expect(b.trigger()).toMatchObject({ type: 'foul' });
  });
  it('counts a miss after the timeout', () => {
    const r = round(); r.tick(2000, true); r.tick(5000, true);
    expect(r.tick(10001, true)).toEqual({ type: 'timeout' });
    expect(r.result).toBe(MISS);
  });
});

describe('judging both phones', () => {
  it.each([
    [300, 450, 'win'], [450, 300, 'lose'], [300, 300, 'draw'],
    [FOUL, 300, 'lose'], [300, FOUL, 'win'], [FOUL, FOUL, 'draw'],
    [MISS, 800, 'lose'], [MISS, MISS, 'draw'], [MISS, FOUL, 'win']
  ] as const)('me %i vs them %i → %s', (me, them, out) => expect(judgeDuel(me, them)).toBe(out));
});
