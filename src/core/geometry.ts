export interface Pt { x: number; y: number }

export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Distance from p to the segment a–b. */
export function segDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** Even-odd point-in-polygon test. */
export function inPoly(p: Pt, pts: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** How a video of vw×vh is drawn with object-fit: cover inside a W×H box. */
export interface Cover { W: number; H: number; s: number; ox: number; oy: number }
export function coverFit(W: number, H: number, vw: number, vh: number): Cover {
  const s = Math.max(W / (vw || 1), H / (vh || 1));
  return { W, H, s, ox: (W - vw * s) / 2, oy: (H - vh * s) / 2 };
}
/** Screen point → video pixel. */
export const toVideo = (c: Cover, p: Pt): Pt => ({ x: (p.x - c.ox) / c.s, y: (p.y - c.oy) / c.s });
/** Video pixel → screen point. */
export const toScreen = (c: Cover, p: Pt): Pt => ({ x: p.x * c.s + c.ox, y: p.y * c.s + c.oy });
