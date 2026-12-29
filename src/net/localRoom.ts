import { randomCode, type Peer, type PlayerState, type Room, type RoomProvider } from './room';

/**
 * Same-browser room over BroadcastChannel, for development and automated tests
 * (open the app with ?red=local in two tabs). Presence is a heartbeat of each tab's state.
 */
export class LocalRoom implements Room {
  readonly me = crypto.randomUUID();
  private bc: BroadcastChannel | null = null;
  private mine!: PlayerState;
  private others = new Map<string, { state: Partial<PlayerState>; seen: number }>();
  private listeners: ((p: Peer[]) => void)[] = [];
  private topics = new Map<string, ((d: Record<string, unknown>) => void)[]>();
  private beat: ReturnType<typeof setInterval> | null = null;
  constructor(readonly code: string) {}

  async join(initial: PlayerState): Promise<void> {
    this.mine = { ...initial };
    this.bc = new BroadcastChannel(`duelo-${this.code}`);
    this.bc.onmessage = ({ data }) => {
      if (!data || data.from === this.me) return;
      if (data.kind === 'state') { this.others.set(data.from, { state: data.state, seen: Date.now() }); this.emit(); }
      else if (data.kind === 'bye') { this.others.delete(data.from); this.emit(); }
      else if (data.kind === 'msg') for (const cb of this.topics.get(data.topic) ?? []) cb(data.data);
    };
    this.beat = setInterval(() => {
      this.post();
      const old = [...this.others].filter(([, v]) => Date.now() - v.seen > 3000);
      if (old.length) { for (const [id] of old) this.others.delete(id); this.emit(); }
    }, 1000);
    this.post();
  }
  private post() { this.bc?.postMessage({ kind: 'state', from: this.me, state: this.mine }); }
  private emit() { const p = this.peers(); for (const l of this.listeners) l(p); }
  update(patch: Partial<PlayerState>): void { Object.assign(this.mine, patch); this.post(); }
  state(): PlayerState { return this.mine; }
  peers(): Peer[] { return [...this.others].map(([id, v]) => ({ id, state: v.state })); }
  onPeers(cb: (p: Peer[]) => void): void { this.listeners.push(cb); }
  send(topic: string, data: Record<string, unknown>): void { this.bc?.postMessage({ kind: 'msg', from: this.me, topic, data }); }
  on(topic: string, cb: (d: Record<string, unknown>) => void): void { this.topics.set(topic, [...(this.topics.get(topic) ?? []), cb]); }
  async leave(): Promise<void> {
    if (this.beat) clearInterval(this.beat);
    this.bc?.postMessage({ kind: 'bye', from: this.me });
    this.bc?.close(); this.bc = null;
  }
}

/** Same-browser rooms: any code works. */
export const localRooms: RoomProvider = {
  create: async () => new LocalRoom(randomCode()),
  join: async code => new LocalRoom(code)
};
