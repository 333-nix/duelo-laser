import { ClockSync } from '../core/clock';
import { isTable, type DamageTable } from '../core/damage';
import type { Peer, PlayerState, Room } from '../net/room';

/**
 * A room seen from one player: who the opponent is, the host's clock and the
 * host's rules. Guests ping the host to estimate the clock offset.
 */
export class RoomSession {
  readonly clock = new ClockSync();
  private pingN = 0;
  private lastPong = 0;
  private idle = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  constructor(readonly room: Room, readonly host: boolean, private onChange: () => void) {}

  get code(): string { return this.room.code; }

  /** this player already went through the tutorial in this room */
  taught = false;

  async join(nick: string, table: DamageTable, teach: boolean): Promise<void> {
    this.room.onPeers(() => this.onChange());
    this.room.on('ping', d => {
      if (this.host && typeof d.n === 'number' && typeof d.t === 'number' && typeof d.from === 'string')
        this.room.send('pong', { n: d.n, t: d.t, h: performance.now(), to: d.from });
    });
    this.room.on('pong', d => {
      if (this.host || d.to !== this.room.me || typeof d.n !== 'number' || d.n <= this.lastPong) return;
      if (typeof d.t !== 'number' || typeof d.h !== 'number') return;
      this.lastPong = d.n;
      this.clock.sample(d.t, d.h, performance.now());
      this.onChange();
    });
    const initial: PlayerState = { n: nick.slice(0, 16) || 'Jugador', host: this.host, mode: 'lobby', g: null, dq: 0, lq: null, dp: this.host ? table : null, teach: this.host && teach, tut: null, rdy: null, duel: null, res: null };
    await this.room.join(initial);
    if (!this.host) this.timer = setInterval(() => {
      // often until the clock settles, then every ~10 s: each ping costs 4 messages of the plan's quota
      if (!this.opp() || (this.clock.settled && ++this.idle % 12)) return;
      this.room.send('ping', { n: ++this.pingN, t: performance.now(), from: this.room.me });
    }, 800);
  }
  async leave(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    await this.room.leave();
  }

  /** The other player: the host for a guest, the first guest for the host. Extra players watch. */
  opp(): Peer | null {
    const ps = this.room.peers();
    return ps.find(p => (this.host ? !p.state.host : !!p.state.host)) ?? ps[0] ?? null;
  }
  oppName(): string {
    const n = this.opp()?.state.n;
    return typeof n === 'string' && n ? n.slice(0, 16) : 'Rival';
  }
  hostState(): Partial<PlayerState> | null {
    if (this.host) return this.room.state();
    return this.room.peers().find(p => p.state.host)?.state ?? null;
  }
  /** The damage table in force: the host's. */
  table(mine: DamageTable): DamageTable {
    if (this.host) return mine;
    const t = this.hostState()?.dp;
    return isTable(t) ? t : mine;
  }
  /** Host time → local time for a scheduled duel; falls back to "now + time left" before the clock syncs. */
  localGo(duel: { go: number; sent: number }): number {
    return this.clock.synced ? this.clock.toLocal(duel.go) : performance.now() + Math.max(1500, duel.go - duel.sent);
  }
}
