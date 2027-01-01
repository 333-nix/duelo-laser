import type { DamageTable } from '../core/damage';

/** What each player shares with the room. Absolute state, so a dropped message heals on the next one. */
export interface PlayerState {
  n: string;                 // nickname
  host: boolean;
  mode: 'lobby' | 'arena' | 'pvp' | 'duel';
  g: string | null;          // current game id (set by the host)
  dq: number;                // damage dealt to the opponent this game, in quarters
  lq: number | null;         // my lives left, in quarters
  dp: DamageTable | null;    // host's damage table
  teach: boolean;            // host wants guests to go through the tutorial
  tut: number | null;        // tutorial step I'm on
  rdy: string | null;        // id of the duel I'm ready for (phone pointing at the floor)
  duel: { id: string; go: number; sent: number } | null; // host's duel schedule, in host time
  res: { id: string; r: number; dr: number | null } | null; // my duel result
}
export interface Peer { id: string; state: Partial<PlayerState> }

/** Transport-agnostic room: the game only talks to this. */
export interface Room {
  readonly me: string;
  readonly code: string;
  join(initial: PlayerState): Promise<void>;
  update(patch: Partial<PlayerState>): void;
  state(): PlayerState;
  peers(): Peer[];
  onPeers(cb: (peers: Peer[]) => void): void;
  send(topic: string, data: Record<string, unknown>): void;
  on(topic: string, cb: (data: Record<string, unknown>) => void): void;
  leave(): Promise<void>;
}

/** Creates rooms (with a code the server picks) and joins them by code. */
export interface RoomProvider {
  create(): Promise<Room>;
  /** null when the code doesn't exist (or expired) */
  join(code: string): Promise<Room | null>;
}

export function randomCode(): string {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 4 }, () => a[Math.floor(Math.random() * a.length)]).join('');
}
