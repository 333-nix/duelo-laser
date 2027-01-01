import type { Zone } from '../../core/zones';
import type { TiltEvent } from '../../core/tilt';
import type { DamageTable } from '../../core/damage';
import type { Weapon } from '../../core/weapon';
import type { RoomSession } from '../roomSession';

export type ModeKind = 'practice' | 'duelpractice' | 'arena' | 'tutorial' | 'pvp' | 'duel';

/** What a mode may use from the game. Keeps modes free of DOM and devices. */
export interface ModeContext {
  now(): number;
  banner(big: string, sub?: string, ms?: number): void;
  sound(name: 'hit' | 'hurt' | 'empty'): void;
  hurt(): void;
  /** duel countdown: 3, 2, 1, and 0 for "¡ya!" (sound, vibration, flash and text) */
  beat(n: number): void;
  /** the crosshair is on someone */
  onTarget(): boolean;
  lesson(v: { step: number; title: string; sub: string }): void;
  /** show how to point at the floor */
  floorArt(on: boolean): void;
  /** back to the warm-up */
  endTutorial(): void;
  weapon: Weapon;
  /** null when the phone has no motion sensor */
  holstered(): boolean | null;
  table(): DamageTable;
  session: RoomSession | null;
  refresh(): void;
}

/** One way to play. The game feeds it events; it decides what they mean. */
export interface Mode {
  readonly kind: ModeKind;
  /** finished; the host (or the solo player) may start another round */
  over: boolean;
  /** a hit now could decide the round: keep its frame to show it at the end */
  readonly replays: boolean;
  /** the round was decided by my last hit */
  myShot: boolean;
  label(): string;
  /** quarters, when the mode has lives */
  lives(): number | null;
  start(): void;
  /** false blocks the shot (for example a duel before "¡ya!") */
  trigger(): boolean;
  hit(zone: Zone, tClick: number, reviewed: boolean): void;
  /** frames before this time don't count in a shot review */
  notBefore(): number;
  tick(t: number): void;
  tilt(ev: TiltEvent): void;
  peersChanged(): void;
  /** the room/game id this mode belongs to, to follow the host */
  readonly id: string | null;
}

/** Defaults so each mode only writes what it cares about. */
export abstract class BaseMode implements Mode {
  abstract readonly kind: ModeKind;
  over = false;
  get replays(): boolean { return false; }
  myShot = false;
  readonly id: string | null = null;
  constructor(protected ctx: ModeContext) {}
  abstract label(): string;
  lives(): number | null { return null; }
  start(): void {}
  trigger(): boolean { return !this.over; }
  abstract hit(zone: Zone, tClick: number, reviewed: boolean): void;
  notBefore(): number { return -Infinity; }
  tick(_t: number): void {}
  tilt(_ev: TiltEvent): void {}
  peersChanged(): void {}
}
