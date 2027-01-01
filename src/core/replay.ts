import type { Zone } from './zones';

/** A stored camera frame, as far as choosing one goes. */
export interface FrameInfo { t: number; zone: Zone | null }

/**
 * The frame that explains a hit: the one closest to the click with the zone that
 * counted, else any frame on a body, else the click itself (the review can confirm
 * a shot with frames from before the click, which aren't stored).
 */
export function decidingFrame<F extends FrameInfo>(frames: readonly F[], tClick: number, zone: Zone): F | null {
  const near = (list: readonly F[]) => list.reduce<F | null>((best, f) => (!best || Math.abs(f.t - tClick) < Math.abs(best.t - tClick) ? f : best), null);
  const since = frames.filter(f => f.t >= tClick);
  return near(since.filter(f => f.zone === zone)) ?? near(since.filter(f => f.zone)) ?? near(since);
}
