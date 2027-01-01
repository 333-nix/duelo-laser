import { DUEL } from '../config';

/**
 * Duel round rules, independent of camera, network and screen.
 * Phases: wait (until everyone points at the floor) → count (3, 2, 1) → go (draw and shoot) → done.
 */
export type DuelPhase = 'wait' | 'count' | 'go' | 'done';
/** Result published by each player: reaction ms, or FOUL / MISS. */
export const FOUL = -1, MISS = -2;
export type DuelEvent =
  | { type: 'beat'; n: number }
  | { type: 'go' }
  | { type: 'foul'; why: string }
  | { type: 'hit'; react: number }
  | { type: 'timeout' };

/** When "¡ya!" falls if the countdown is called now. */
export const countdownFrom = (t: number): number => t + DUEL.leadMs + DUEL.beats * DUEL.beatMs;

export class DuelRound {
  phase: DuelPhase = 'wait';
  goAt = Infinity;
  foul: string | null = null;
  react: number | null = null;
  draw: number | null = null;
  private beat = Infinity;
  constructor(readonly id: string, private opts: { beats: number; beatMs: number; timeoutMs: number } = DUEL) {}

  get result(): number { return this.foul ? FOUL : this.react ?? MISS; }

  /** Everyone is ready: start counting towards `goAt`. */
  schedule(goAt: number): void {
    if (this.phase !== 'wait') return;
    this.phase = 'count'; this.goAt = goAt;
  }
  private counting(t: number): boolean { return t >= this.goAt - this.opts.beats * this.opts.beatMs; }

  /**
   * Advance on time. `holstered` = phone pointing at the floor (null when there's no
   * sensor). Call it before raised() and trigger() so a late frame can't turn a good
   * draw into a foul. Raising before the "3" is free; from then on it's a foul.
   */
  tick(t: number, holstered: boolean | null): DuelEvent | null {
    if (this.phase === 'count') {
      if (t >= this.goAt) { this.phase = 'go'; return { type: 'go' }; }
      if (!this.counting(t)) return null;
      if (holstered === false) return this.fault('Levantaste antes del ¡ya!');
      const n = Math.ceil((this.goAt - t) / this.opts.beatMs);
      if (n < this.beat) { this.beat = n; return { type: 'beat', n }; }
      return null;
    }
    if (this.phase === 'go' && t - this.goAt > this.opts.timeoutMs) { this.phase = 'done'; return { type: 'timeout' }; }
    return null;
  }
  raised(t: number): void {
    if (this.phase === 'go' && this.draw == null) this.draw = Math.round(t - this.goAt);
  }
  /** Returns whether the trigger may fire a real shot. Before the countdown it does nothing. */
  trigger(t: number): DuelEvent | 'shoot' | null {
    if (this.phase === 'count' && this.counting(t)) return this.fault('Disparaste antes del ¡ya!');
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
