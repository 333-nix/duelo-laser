/**
 * Duel round rules, independent of camera, network and screen.
 * Phases: arm (point at the floor) → wait (don't move) → go (draw and shoot) → done.
 */
export type DuelPhase = 'arm' | 'wait' | 'go' | 'done';
/** Result published by each player: reaction ms, or FOUL / MISS. */
export const FOUL = -1, MISS = -2;
export type DuelEvent =
  | { type: 'armed' }
  | { type: 'go' }
  | { type: 'foul'; why: string }
  | { type: 'hit'; react: number }
  | { type: 'timeout' };

export class DuelRound {
  phase: DuelPhase = 'arm';
  foul: string | null = null;
  react: number | null = null;
  draw: number | null = null;
  constructor(readonly id: string, public goAt: number, readonly armAt: number, readonly timeoutMs: number) {}

  get result(): number { return this.foul ? FOUL : this.react ?? MISS; }

  /** Advance on time. `holstered` = phone pointing at the floor (null when there's no sensor). */
  tick(t: number, holstered: boolean | null): DuelEvent | null {
    if (this.phase === 'arm' && t >= this.armAt) {
      if (holstered === false) return this.fault('No apuntaste al piso a tiempo');
      this.phase = 'wait';
      return { type: 'armed' };
    }
    if (this.phase === 'wait' && t >= this.goAt) { this.phase = 'go'; return { type: 'go' }; }
    if (this.phase === 'go' && t - this.goAt > this.timeoutMs) { this.phase = 'done'; return { type: 'timeout' }; }
    return null;
  }
  raised(t: number): DuelEvent | null {
    if (this.phase === 'wait') return this.fault('Levantaste antes del ¡ya!');
    if (this.phase === 'go' && this.draw == null) this.draw = Math.round(t - this.goAt);
    return null;
  }
  /** Returns whether the trigger may fire a real shot. */
  trigger(): DuelEvent | 'shoot' | null {
    if (this.phase === 'arm' || this.phase === 'wait') return this.fault('Disparaste antes del ¡ya!');
    return this.phase === 'go' ? 'shoot' : null;
  }
  hit(tClick: number): DuelEvent | null {
    if (this.phase !== 'go') return null;
    this.phase = 'done'; this.react = Math.round(tClick - this.goAt);
    return { type: 'hit', react: this.react };
  }
  private fault(why: string): DuelEvent {
    this.phase = 'done'; this.foul = why;
    return { type: 'foul', why };
  }
}

export type DuelOutcome = 'win' | 'lose' | 'draw';
/** Compare both players' published results. */
export function judgeDuel(me: number, them: number): DuelOutcome {
  if (me === FOUL && them === FOUL) return 'draw';
  if (me === FOUL) return 'lose';
  if (them === FOUL) return 'win';
  const s = (r: number) => (r >= 0 ? r : Infinity);
  if (s(me) === s(them)) return 'draw';
  return s(me) < s(them) ? 'win' : 'lose';
}
