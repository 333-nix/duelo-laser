import { ZONE_RANK, type Zone } from './zones';
import { REVIEW } from '../config';

interface Frame { t: number; zone: Zone | null }
interface Pending { tClick: number; votes: (Zone | null)[]; after: number; done: boolean; timer: unknown; tag: unknown }
export interface Timers { set(fn: () => void, ms: number): unknown; clear(h: unknown): void }
const realTimers: Timers = { set: (fn, ms) => setTimeout(fn, ms), clear: h => clearTimeout(h as number) };

/**
 * Shot review ("VAR"): when the trigger frame misses, look at the frames just
 * before and just after. If enough of them had the crosshair on a body, the shot
 * counts, using the most frequent zone (ties go to the less damaging one).
 */
export class ShotReview {
  private frames: Frame[] = [];
  private pending: Pending[] = [];
  constructor(
    private onConfirm: (zone: Zone, tClick: number, tag: unknown) => void,
    private timers: Timers = realTimers,
    private opts = REVIEW
  ) {}

  /** Call for every detector frame. */
  frame(t: number, zone: Zone | null): void {
    this.frames.push({ t, zone });
    if (this.frames.length > 8) this.frames.shift();
    for (const p of this.pending.slice()) {
      if (t <= p.tClick) continue;
      p.votes.push(zone); p.after++;
      if (p.after >= this.opts.after) this.resolve(p);
    }
  }

  /** Start a review for a missed shot. `notBefore` excludes older frames (e.g. before "¡ya!"). `tag` comes back on confirm. */
  start(tClick: number, notBefore = -Infinity, tag: unknown = null): void {
    const votes = this.frames.filter(f => f.t < tClick && f.t >= notBefore).slice(-this.opts.before).map(f => f.zone);
    const p: Pending = { tClick, votes, after: 0, done: false, timer: null, tag };
    p.timer = this.timers.set(() => this.resolve(p), this.opts.maxWaitMs);
    this.pending.push(p);
  }

  /** a missed shot is still waiting for frames */
  get reviewing(): boolean { return this.pending.length > 0; }

  clear(): void { for (const p of this.pending) this.timers.clear(p.timer); this.pending = []; this.frames = []; }

  private resolve(p: Pending): void {
    if (p.done) return;
    p.done = true; this.timers.clear(p.timer);
    this.pending.splice(this.pending.indexOf(p), 1);
    const zones = p.votes.filter((z): z is Zone => !!z);
    if (zones.length < this.opts.votesNeeded) return;
    const n = new Map<Zone, number>();
    for (const z of zones) n.set(z, (n.get(z) ?? 0) + 1);
    const zone = [...n.keys()].sort((a, b) => n.get(b)! - n.get(a)! || ZONE_RANK.indexOf(a) - ZONE_RANK.indexOf(b))[0];
    this.onConfirm(zone, p.tClick, p.tag);
  }
}
