import { describe, expect, it } from 'vitest';
import { countdownFrom, DuelRound, FOUL, MISS, judgeDuel } from '../src/core/duel';

/** "¡ya!" at 5000, so the 3 falls at 2000. */
const round = () => { const r = new DuelRound('d1', { beats: 3, beatMs: 1000, timeoutMs: 5000 }); r.schedule(5000); return r; };

describe('duel round', () => {
  it('waits for the countdown to be called, whatever the players do', () => {
    const r = new DuelRound('d1');
    expect(r.tick(99999, false)).toBeNull();
    expect(r.trigger(99999)).toBeNull();
    expect(r.phase).toBe('wait');
  });
  it('counts 3, 2, 1, says go, and times the hit from "¡ya!"', () => {
    const r = round(), seen: unknown[] = [];
    for (let t = 1500; t <= 5000; t += 16) { const e = r.tick(t, true); if (e) seen.push(e); }
    expect(r.tick(5000, true)).toEqual({ type: 'go' });
    expect(seen).toEqual([{ type: 'beat', n: 3 }, { type: 'beat', n: 2 }, { type: 'beat', n: 1 }]);
    r.raised(5150);
    expect(r.hit(5312)).toEqual({ type: 'hit', react: 312 });
    expect(r.draw).toBe(150);
    expect(r.result).toBe(312);
  });
  it('joins a countdown that already started', () => {
    expect(round().tick(3500, true)).toEqual({ type: 'beat', n: 2 });
  });
  it('forgives raising before the 3, not after', () => {
    const r = round();
    expect(r.tick(1900, false)).toBeNull();
    expect(r.tick(2000, true)).toEqual({ type: 'beat', n: 3 });
    expect(r.tick(3200, false)).toMatchObject({ type: 'foul' });
    expect(r.result).toBe(FOUL);
  });
  it('a raise right after "¡ya!" is a draw even if the frame came late', () => {
    const r = round(); r.tick(4990, true);
    expect(r.tick(5010, false)).toEqual({ type: 'go' });
    r.raised(5010);
    expect(r.draw).toBe(10);
  });
  it('counts without a sensor, and fouls when fired early', () => {
    const r = round();
    expect(r.tick(2000, null)).toEqual({ type: 'beat', n: 3 });
    expect(r.trigger(2500)).toMatchObject({ type: 'foul' });
  });
  it('counts a miss after the timeout', () => {
    const r = round(); r.tick(5000, true);
    expect(r.tick(10001, true)).toEqual({ type: 'timeout' });
    expect(r.result).toBe(MISS);
  });
  it('leaves time for the message before the 3', () => expect(countdownFrom(0)).toBeGreaterThan(3300));
});

describe('judging both phones', () => {
  it.each([
    [300, 450, 'win'], [450, 300, 'lose'], [300, 300, 'draw'],
    [FOUL, 300, 'lose'], [300, FOUL, 'win'], [FOUL, FOUL, 'draw'],
    [MISS, 800, 'lose'], [MISS, MISS, 'draw'], [MISS, FOUL, 'win']
  ] as const)('me %i vs them %i → %s', (me, them, out) => expect(judgeDuel(me, them)).toBe(out));
});
