import { buildBlaster, type Blaster, type Face, type Material } from '../core/blaster';
import type { Pt } from '../core/geometry';

type RGB = readonly [number, number, number];
const COLOR: Record<Material, RGB> = { hull: [92, 74, 150], plate: [58, 44, 104], metal: [120, 124, 158], claw: [142, 132, 186], groove: [30, 20, 58] };
const PLASMA: RGB = [62, 230, 181], EMPTY: RGB = [255, 90, 78];
const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/**
 * Paints the first-person blaster on its own canvas (the bottom right quarter of
 * the screen). It only repaints when the screen size or the ammo changes; the
 * recoil is a CSS transform.
 */
export class BlasterView {
  private g: CanvasRenderingContext2D;
  private model: Blaster | null = null;
  private w = 0; private h = 0;
  private ammo = -1;
  constructor(private canvas: HTMLCanvasElement) { this.g = canvas.getContext('2d')!; }

  /** Where the beam leaves the gun, in pixels from the screen center. */
  muzzle(): Pt { return this.model?.muzzle ?? { x: 0, y: 0 }; }

  render(ammo: number): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h || (w === this.w && h === this.h && ammo === this.ammo)) return;
    if (w !== this.w || h !== this.h || !this.model) {
      const dpr = Math.min(2, devicePixelRatio || 1);
      this.w = w; this.h = h;
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
      this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.model = buildBlaster(w * 2, h * 2);
      // recoil: straight back along the barrel, away from the crosshair
      const m = this.model.muzzle, d = Math.hypot(m.x, m.y);
      this.canvas.style.setProperty('--kx', `${((m.x / d) * 16).toFixed(1)}px`);
      this.canvas.style.setProperty('--ky', `${((m.y / d) * 16).toFixed(1)}px`);
    }
    this.ammo = ammo;
    this.paint(this.model, ammo);
  }

  kick(): void {
    this.canvas.classList.add('kick');
    setTimeout(() => this.canvas.classList.remove('kick'), 90);
  }

  private paint(b: Blaster, ammo: number): void {
    const g = this.g, energy = ammo > 0 ? PLASMA : EMPTY;
    g.clearRect(0, 0, this.w, this.h);
    g.lineJoin = 'round';
    this.faces(b.back, ammo > 0);
    this.ball(b.muzzle, energy, ammo > 0);
    this.faces(b.front, ammo > 0);
    for (const v of b.veins) this.lit(v, energy, true);
    b.cells.forEach((c, i) => this.lit(c, energy, i < ammo));
  }
  private path(pts: readonly Pt[]): void {
    this.g.beginPath();
    pts.forEach((p, i) => (i ? this.g.lineTo(p.x, p.y) : this.g.moveTo(p.x, p.y)));
    this.g.closePath();
  }
  private faces(list: readonly Face[], charged: boolean): void {
    const g = this.g;
    for (const f of list) {
      const c = COLOR[f.mat], shine = Math.max(0, f.light - .7) * 1.6, glow = charged ? f.glow : 0;
      const mix = (i: number) => Math.min(255, Math.round(c[i] * Math.min(1, f.light * 1.25) + 255 * shine * .6 + PLASMA[i] * glow * .7));
      this.path(f.pts);
      g.fillStyle = g.strokeStyle = `rgb(${mix(0)},${mix(1)},${mix(2)})`;
      g.lineWidth = .8; // hides the seams between faces
      g.fill(); g.stroke();
    }
  }
  private ball(m: Pt & { r: number }, c: RGB, charged: boolean): void {
    const g = this.g, R = m.r * (charged ? 3 : 1.6), halo = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, R);
    halo.addColorStop(0, charged ? '#fff' : rgba(c, .5));
    halo.addColorStop(charged ? .2 : .3, rgba(c, charged ? .95 : .35));
    halo.addColorStop(.42, rgba(c, charged ? .4 : .12));
    halo.addColorStop(1, rgba(c, 0));
    g.fillStyle = halo;
    g.beginPath(); g.arc(m.x, m.y, R, 0, Math.PI * 2); g.fill();
  }
  private lit(pts: readonly Pt[], c: RGB, on: boolean): void {
    const g = this.g;
    g.save();
    this.path(pts);
    if (on) { g.shadowColor = rgba(c, 1); g.shadowBlur = 10; }
    g.fillStyle = on ? rgba(c, 1) : 'rgba(10,5,26,.85)';
    g.fill();
    g.restore();
  }
}
