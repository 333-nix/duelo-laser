import type { Zone } from '../../core/zones';
import type { TiltEvent } from '../../core/tilt';
import type { DamageTable } from '../../core/damage';
import type { Weapon } from '../../core/weapon';
import type { RoomSession } from '../roomSession';

export type ModeKind = 'practice' | 'duelpractice' | 'arena' | 'pvp' | 'duel';

/** What a mode may use from the game. Keeps modes free of DOM and devices. */
export interface ModeContext {
  now(): number;
  banner(big: string, sub?: string, ms?: number): void;
  sound(name: 'hit' | 'hurt' | 'go' | 'empty'): void;
  hurt(): void;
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
