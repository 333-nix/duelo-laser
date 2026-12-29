import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE } from '../config';
import type { Peer, PlayerState, Room } from './room';

let client: SupabaseClient | null = null;
function supabase(): SupabaseClient {
  if (!SUPABASE.url || !SUPABASE.key) throw new Error('Supabase is not configured');
  client ??= createClient(SUPABASE.url, SUPABASE.key, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 20 } } });
  return client;
}

/** Room over Supabase Realtime: presence carries each player's state, broadcast carries pings. */
export class SupabaseRoom implements Room {
  readonly me = crypto.randomUUID();
  private ch: RealtimeChannel | null = null;
  private mine!: PlayerState;
  private listeners: ((p: Peer[]) => void)[] = [];
  private topics = new Map<string, ((d: Record<string, unknown>) => void)[]>();
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private lastFlush = 0;
  private current: Peer[] = [];
  constructor(readonly code: string) {}

  join(initial: PlayerState): Promise<void> {
    this.mine = { ...initial };
    const ch = supabase().channel(`duelo-${this.code}`, { config: { presence: { key: this.me }, broadcast: { self: false } } });
    this.ch = ch;
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState<Partial<PlayerState>>();
      this.current = Object.entries(st)
        .filter(([id]) => id !== this.me)
        .map(([id, metas]) => ({ id, state: (metas[metas.length - 1] ?? {}) as Partial<PlayerState> }));
      for (const l of this.listeners) l(this.current);
    });
    ch.on('broadcast', { event: 'msg' }, ({ payload }) => {
      const p = payload as { topic?: string; data?: Record<string, unknown> };
      if (typeof p?.topic === 'string' && p.data) for (const cb of this.topics.get(p.topic) ?? []) cb(p.data);
    });
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('timeout')), 10000);
      ch.subscribe(status => {
        if (status === 'SUBSCRIBED') { clearTimeout(timeout); void ch.track(this.mine); resolve(); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { clearTimeout(timeout); reject(new Error(status)); }
      });
    });
  }

  /** Merge into my state and share it, at most ~12 times a second. */
  update(patch: Partial<PlayerState>): void {
    Object.assign(this.mine, patch);
    if (this.flushTimer) return;
    const wait = Math.max(0, 80 - (performance.now() - this.lastFlush));
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null; this.lastFlush = performance.now();
      void this.ch?.track(this.mine);
    }, wait);
  }
  state(): PlayerState { return this.mine; }
  peers(): Peer[] { return this.current; }
  onPeers(cb: (p: Peer[]) => void): void { this.listeners.push(cb); }
  send(topic: string, data: Record<string, unknown>): void {
    void this.ch?.send({ type: 'broadcast', event: 'msg', payload: { topic, data } });
  }
  on(topic: string, cb: (d: Record<string, unknown>) => void): void {
    this.topics.set(topic, [...(this.topics.get(topic) ?? []), cb]);
  }
  async leave(): Promise<void> {
    if (this.flushTimer) clearTimeout(this.flushTimer);
    const ch = this.ch; this.ch = null;
    if (ch) { await ch.untrack().catch(() => undefined); await supabase().removeChannel(ch); }
  }
}
