import type { Pt } from './geometry';

/**
 * The blaster seen in first person: a small 3D model projected so that its barrel
 * converges on the crosshair (the screen center) whatever the screen shape.
 * Model space: u right, v down, w forward (0 = back of the gun). All results are
 * in pixels relative to the screen center.
 */
export type Material = 'hull' | 'plate' | 'metal' | 'claw' | 'groove';
export interface Face { pts: Pt[]; mat: Material; /** 0..1 */ light: number; /** 0..1, shine of the core on the metal */ glow: number }
export interface Blaster {
  /** far to near: paint in order */
  back: Face[];
  /** plasma ball held by the claws; also where the beam leaves from */
  muzzle: Pt & { r: number };
  front: Face[];
  /** energy cells on the top, back to front */
  cells: Pt[][];
  /** energy lines along the body */
  veins: Pt[][];
}

interface Ring { w: number; u: number; v: number; r: number; /** height / width */ k?: number }
type V3 = [number, number, number];
const SIDES = 32;
const MUZZLE_W = 1.42;

const ring = (w: number, r: number, v = 0): Ring => ({ w, u: 0, v, r });
const HULL: Ring[] = [
  ring(-.3, .16), ring(-.12, .2), ring(.02, .235), ring(.1, .25), ring(.112, .236), ring(.128, .236), ring(.14, .254),
  ring(.26, .256), ring(.38, .244), ring(.46, .222), ring(.475, .185), ring(.5, .185), ring(.51, .2), ring(.535, .2), ring(.545, .185), ring(.57, .185),
  ring(.585, .215), ring(.66, .212), ring(.75, .18), ring(.82, .14)
];
/** Segments of HULL (by index) that are recessed. */
const GROOVES = [3, 4, 5, 9, 10, 11, 13, 14, 15];
/** A raised spine along the top, for a silhouette that isn't a tube. */
const SPINE: Ring[] = [
  { w: -.3, u: 0, v: -.17, r: .05 }, { w: .1, u: 0, v: -.25, r: .06 }, { w: .34, u: 0, v: -.262, r: .055 }, { w: .52, u: 0, v: -.245, r: .045 }, { w: .7, u: 0, v: -.225, r: .03 }, { w: .8, u: 0, v: -.19, r: .008 }
];
const BARREL: Ring[] = [
  { w: .8, u: 0, v: 0, r: .12 }, { w: .9, u: 0, v: 0, r: .12 }, { w: .91, u: 0, v: 0, r: .15 }, { w: .97, u: 0, v: 0, r: .15 }, { w: .98, u: 0, v: 0, r: .11 },
  { w: 1.06, u: 0, v: 0, r: .11 }, { w: 1.07, u: 0, v: 0, r: .14 }, { w: 1.13, u: 0, v: 0, r: .14 }, { w: 1.14, u: 0, v: 0, r: .09 }, { w: 1.24, u: 0, v: 0, r: .07 }
];
/** Claw profile: distance from the barrel axis and thickness along w. */
const CLAW = [[.49, .19, .003], [.58, .215, .046], [.68, .255, .058], [.84, .28, .056], [1.02, .275, .05], [1.2, .25, .042], [1.36, .21, .034], [1.5, .15, .022], [1.6, .1, .006]] as const;
const claw = (deg: number): Ring[] => {
  const a = (deg * Math.PI) / 180;
  return CLAW.map(([w, d, r]) => ({ w, u: Math.cos(a) * d, v: Math.sin(a) * d, r }));
};

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const SUN = unit([-.45, -.8, -.4]);

export function buildBlaster(width: number, height: number): Blaster {
  const S = Math.min(width, height), x0 = (width * .4) / S, y0 = (height * .55) / S;
  const at = (u: number, v: number, w: number): V3 => [x0 + u, y0 + v, 1 + w];
  const px = (p: V3): Pt => ({ x: (S * p[0]) / p[2], y: (S * p[1]) / p[2] });
  const point = (r: Ring, i: number, sides: number, lift = 1): V3 => {
    const a = (i / sides) * Math.PI * 2;
    return at(r.u + Math.cos(a) * r.r * lift, r.v + Math.sin(a) * r.r * (r.k ?? 1) * lift, r.w);
  };
  const face = (pts: V3[], n: V3, mat: Material): Face | null => {
    const mid = pts.reduce<V3>((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]);
    if (dot(n, mid) >= 0) return null; // looking away from us
    const half = unit(sub(SUN, unit(mid)));
    const light = Math.min(1, .12 + .6 * Math.max(0, dot(n, SUN)) + .5 * Math.max(0, dot(n, half)) ** 14);
    const toCore = sub(at(0, 0, MUZZLE_W), mid), d = Math.hypot(...toCore);
    return { pts: pts.map(px), mat, light, glow: Math.max(0, Math.min(1, (.35 + dot(n, unit(toCore))) * (.16 / (d * d + .1)))) };
  };
  /** Skin over a row of rings, painted far to near, plus the cap that faces us. */
  const loft = (rings: Ring[], sides: number, mat: (side: number, seg: number) => Material): Face[] => {
    const out: (Face | null)[] = [];
    for (let k = rings.length - 2; k >= 0; k--) for (let i = 0; i < sides; i++) {
      const p = [point(rings[k], i, sides), point(rings[k], i + 1, sides), point(rings[k + 1], i + 1, sides), point(rings[k + 1], i, sides)];
      let n = unit(cross(sub(p[2], p[0]), sub(p[3], p[1])));
      const axis = at((rings[k].u + rings[k + 1].u) / 2, (rings[k].v + rings[k + 1].v) / 2, (rings[k].w + rings[k + 1].w) / 2);
      const mid: V3 = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2, (p[0][2] + p[2][2]) / 2];
      if (dot(n, sub(mid, axis)) < 0) n = [-n[0], -n[1], -n[2]];
      out.push(face(p, n, mat(i, k)));
    }
    out.push(face(Array.from({ length: sides }, (_, i) => point(rings[0], i, sides)), [0, 0, -1], mat(0, 0)));
    return out.filter((f): f is Face => !!f);
  };
  const hullAt = (w: number): Ring => {
    const k = Math.max(0, HULL.findIndex(r => r.w >= w) - 1), a = HULL[k], b = HULL[k + 1], t = (w - a.w) / (b.w - a.w);
    return { w, u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t, r: a.r + (b.r - a.r) * t };
  };

  const m = px(at(0, 0, MUZZLE_W));
  const clawFaces = (deg: number) => loft(claw(deg), 12, () => 'claw');
  // The cells sit on the shoulder that faces the player (up and to the left).
  const patch = (w0: number, w1: number, from: number, to: number): Pt[] =>
    [point(hullAt(w0), from, SIDES, 1.01), point(hullAt(w0), to, SIDES, 1.01), point(hullAt(w1), to, SIDES, 1.01), point(hullAt(w1), from, SIDES, 1.01)].map(px);
  return {
    back: [...clawFaces(30), ...loft(BARREL, SIDES, (_, k) => (k % 4 === 2 ? 'plate' : 'metal'))],
    muzzle: { ...m, r: (S * .075) / (1 + MUZZLE_W) },
    front: [...loft(HULL, SIDES, (i, k) => (GROOVES.includes(k) ? 'groove' : k > 15 || (i >= 13 && i < 17) || i < 3 || i > 28 ? 'plate' : 'hull')), ...loft(SPINE, 14, () => 'metal'), ...clawFaces(150), ...clawFaces(270)],
    cells: [.155, .203, .251, .299, .347, .395].map(w => patch(w, w + .03, 17.8, 21.6)),
    veins: [patch(.6, .73, 17.2, 18), patch(.6, .73, 19.4, 20.2)]
  };
}
