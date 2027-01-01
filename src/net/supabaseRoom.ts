import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE } from '../config';
import type { Peer, PlayerState, Room, RoomProvider } from './room';
import { Roster } from './roster';

let client: SupabaseClient | null = null;
function supabase(): SupabaseClient {
  if (!SUPABASE.url || !SUPABASE.key) throw new Error('Supabase is not configured');
  client ??= createClient(SUPABASE.url, SUPABASE.key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'duelo-auth' },
    realtime: { params: { eventsPerSecond: 20 } }
  });
  return client;
}

/** Every phone gets an anonymous session (no email, no password); rooms and channels require it. */
async function ensureSession(): Promise<SupabaseClient> {
  const sb = supabase();
  const { data } = await sb.auth.getSession();
  if (!data.session) {
    const { error } = await sb.auth.signInAnonymously();
    if (error) throw new Error(`sign-in: ${error.message}`);
  }
  await sb.realtime.setAuth();
  return sb;
}

export const supabaseRooms: RoomProvider = {
  async create() {
    const sb = await ensureSession();
    const { data, error } = await sb.rpc('create_room');
    if (error || typeof data !== 'string') throw new Error(`create_room: ${error?.message ?? 'no code'}`);
    return new SupabaseRoom(data);
  },
  async join(code) {
    const sb = await ensureSession();
    const { data, error } = await sb.rpc('join_room', { p_code: code });
    if (error) throw new Error(`join_room: ${error.message}`);
    return data === true ? new SupabaseRoom(code) : null;
  }
};

/** Shared state goes out at most this often, and again every so often in case a message was lost. */
const FLUSH_MS = 80, REPEAT_MS = 3000, RETRY_MS = 1500;

/**
 * Room over a private Supabase Realtime channel. Only room members can join (see supabase/migrations).
 *
 * Presence only says who is here: on the free plan a phone may call track() 5 times
 * every 30 s, and going over closes its channel. The game state changes far more often,
 * so it travels as broadcast, whole and numbered (see Roster).
 */
export class SupabaseRoom implements Room {
  readonly me = crypto.randomUUID();
  private ch: RealtimeChannel | null = null;
  private mine!: PlayerState;
  private version = 0;
  private roster = new Roster();
  private listeners: ((p: Peer[]) => void)[] = [];
  private topics = new Map<string, ((d: Record<string, unknown>) => void)[]>();
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private repeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastFlush = 0;
  constructor(readonly code: string) {}

  async join(initial: PlayerState): Promise<void> {
    this.mine = { ...initial };
    await this.connect();
    this.repeatTimer = setInterval(() => this.flush(), REPEAT_MS);
  }

  private connect(): Promise<void> {
    const ch = supabase().channel(`duelo-${this.code}`, { config: { private: true, presence: { key: this.me }, broadcast: { self: false } } });
    this.ch = ch;
    ch.on('presence', { event: 'sync' }, () => {
      const list = Object.entries(ch.presenceState<Partial<PlayerState>>())
        .filter(([id]) => id !== this.me)
        .map(([id, metas]) => ({ id, state: { n: metas[0]?.n, host: metas[0]?.host } }));
      if (this.roster.setMembers(list).length) this.flush(); // newcomers need my state
      this.emit();
    });
    ch.on('broadcast', { event: 'state' }, ({ payload }) => {
      const p = payload as { from?: unknown; v?: unknown; state?: unknown };
      if (typeof p?.from !== 'string' || typeof p.v !== 'number' || !p.state || typeof p.state !== 'object') return;
      if (this.roster.setState(p.from, p.v, p.state)) this.emit();
    });
    ch.on('broadcast', { event: 'msg' }, ({ payload }) => {
      const p = payload as { topic?: string; data?: Record<string, unknown> };
      if (typeof p?.topic === 'string' && p.data) for (const cb of this.topics.get(p.topic) ?? []) cb(p.data);
    });
    return new Promise((resolve, reject) => {
      let joined = false;
      const timeout = setTimeout(() => reject(new Error('timeout')), 10000);
      ch.subscribe((status, err) => {
        if (status === 'SUBSCRIBED') { // also after the library reconnects by itself
          clearTimeout(timeout); joined = true;
          void ch.track({ n: this.mine.n, host: this.mine.host });
          this.flush();
          resolve();
        } else if (!joined) {
          clearTimeout(timeout); reject(err ?? new Error(status));
        } else if (status === 'CLOSED' && this.ch === ch) this.reconnect(ch);
      });
    });
  }
  /** The server closed the channel while playing: join again until it works or we leave. */
  private reconnect(old: RealtimeChannel): void {
    setTimeout(() => {
      if (this.ch !== old) return;
      void supabase().removeChannel(old).catch(() => undefined)
        .then(() => (this.ch === old ? this.connect() : undefined))
        .catch(() => { if (this.ch) this.reconnect(this.ch); });
    }, RETRY_MS);
  }

  private emit(): void { const p = this.peers(); for (const l of this.listeners) l(p); }
  private flush(): void {
    if (this.flushTimer) { clearTimeout(this.flushTimer); this.flushTimer = null; }
    this.lastFlush = performance.now();
    void this.ch?.send({ type: 'broadcast', event: 'state', payload: { from: this.me, v: this.version, state: this.mine } });
  }
  /** Merge into my state and share it, at most ~12 times a second. */
  update(patch: Partial<PlayerState>): void {
    Object.assign(this.mine, patch);
    this.version++;
    this.flushTimer ??= setTimeout(() => this.flush(), Math.max(0, FLUSH_MS - (performance.now() - this.lastFlush)));
  }
  state(): PlayerState { return this.mine; }
  peers(): Peer[] { return this.roster.peers(); }
  onPeers(cb: (p: Peer[]) => void): void { this.listeners.push(cb); }
  send(topic: string, data: Record<string, unknown>): void {
    void this.ch?.send({ type: 'broadcast', event: 'msg', payload: { topic, data } });
  }
  on(topic: string, cb: (d: Record<string, unknown>) => void): void {
    this.topics.set(topic, [...(this.topics.get(topic) ?? []), cb]);
  }
  async leave(): Promise<void> {
    if (this.flushTimer) clearTimeout(this.flushTimer);
    if (this.repeatTimer) clearInterval(this.repeatTimer);
    const ch = this.ch; this.ch = null;
    if (ch) { await ch.untrack().catch(() => undefined); await supabase().removeChannel(ch); }
  }
}
