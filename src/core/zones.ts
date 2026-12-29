import { dist, inPoly, segDist, type Pt } from './geometry';

export type Zone = 'head' | 'crit' | 'torso' | 'arm' | 'leg';
/** From least to most damaging; used to break ties. */
export const ZONE_RANK: readonly Zone[] = ['leg', 'arm', 'torso', 'crit', 'head'];
export const ZONE_NAME: Record<Zone, string> = { head: 'Cabeza', crit: 'Pecho', torso: 'Torso', arm: 'Brazo', leg: 'Pierna' };

export interface Landmark { x: number; y: number; visibility?: number }
export interface Limb { pts: Pt[]; w: number }
/** One player's hit zones, in video pixels. */
export interface Body { head: Pt; hr: number; torso: Pt[]; crit: Pt[]; arms: Limb[]; legs: Limb[] }

// MediaPipe pose landmark indices
const L = { nose: 0, lEar: 7, rEar: 8, lSh: 11, rSh: 12, lEl: 13, rEl: 14, lWr: 15, rWr: 16, lHip: 23, rHip: 24, lKn: 25, rKn: 26, lAn: 27, rAn: 28 } as const;
const SEEN = 0.3, LIMB_SEEN = 0.4;

/** Turns one pose (normalized 0..1 landmarks) into hit zones. Null when the shoulders aren't seen. */
export function bodyOf(lms: readonly Landmark[], vw: number, vh: number): Body | null {
  const P = (i: number) => ({ x: lms[i].x * vw, y: lms[i].y * vh, v: lms[i].visibility ?? 1 });
  const ls = P(L.lSh), rs = P(L.rSh);
  if (ls.v < SEEN || rs.v < SEEN) return null;
  const sh = dist(ls, rs);
  if (sh < 8) return null;

  let lh = P(L.lHip), rh = P(L.rHip);
  if (lh.v < SEEN || rh.v < SEEN) { // hips out of frame: assume a typical torso length
    lh = { x: ls.x, y: ls.y + sh * 1.4, v: 1 };
    rh = { x: rs.x, y: rs.y + sh * 1.4, v: 1 };
  }

  const nose = P(L.nose), le = P(L.lEar), re = P(L.rEar);
  const earsSeen = le.v > SEEN && re.v > SEEN;
  const head = nose.v > SEEN ? { x: nose.x, y: nose.y }
    : earsSeen ? { x: (le.x + re.x) / 2, y: (le.y + re.y) / 2 }
    : { x: (ls.x + rs.x) / 2, y: Math.min(ls.y, rs.y) - sh * 0.6 };
  const hr = Math.max(earsSeen ? dist(le, re) * 0.75 : 0, sh * 0.32);

  const torso: Pt[] = [ls, rs, rh, lh].map(({ x, y }) => ({ x, y }));
  const c = { x: torso.reduce((a, q) => a + q.x, 0) / 4, y: torso.reduce((a, q) => a + q.y, 0) / 4 - sh * 0.1 };
  const crit = torso.map(q => ({ x: c.x + (q.x - c.x) * 0.45, y: c.y + (q.y - c.y) * 0.45 }));

  const limb = (ids: number[], w: number): Limb | null => {
    const pts = ids.map(P);
    return pts.every(q => q.v > LIMB_SEEN) ? { pts: pts.map(({ x, y }) => ({ x, y })), w } : null;
  };
  const arms = [limb([L.lSh, L.lEl, L.lWr], sh * 0.12), limb([L.rSh, L.rEl, L.rWr], sh * 0.12)].filter((l): l is Limb => !!l);
  const legs = [limb([L.lHip, L.lKn, L.lAn], sh * 0.15), limb([L.rHip, L.rKn, L.rAn], sh * 0.15)].filter((l): l is Limb => !!l);
  return { head, hr, torso, crit, arms, legs };
}

const onLimb = (p: Pt) => (l: Limb) => l.pts.slice(1).some((q, i) => segDist(p, l.pts[i], q) < l.w);

/** Which zone of one body the point falls in, checked from most to least damaging. */
export function zoneAt(b: Body, p: Pt): Zone | null {
  if (dist(p, b.head) < b.hr) return 'head';
  if (inPoly(p, b.crit)) return 'crit';
  if (inPoly(p, b.torso)) return 'torso';
  if (b.arms.some(onLimb(p))) return 'arm';
  if (b.legs.some(onLimb(p))) return 'leg';
  return null;
}

/** Best zone over several bodies (overlapping players). */
export function bestZone(bodies: readonly Body[], p: Pt): Zone | null {
  let best: Zone | null = null;
  for (const b of bodies) {
    const z = zoneAt(b, p);
    if (z && (!best || ZONE_RANK.indexOf(z) > ZONE_RANK.indexOf(best))) best = z;
  }
  return best;
}
