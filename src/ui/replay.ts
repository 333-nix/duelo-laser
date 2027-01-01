import { coverFit, toScreen } from '../core/geometry';
import { ZONE_NAME } from '../core/zones';
import type { Frame } from '../platform/frames';
import { $ } from './dom';
import { paintBodies } from './overlay';

/** Freeze-frame of the shot that decided the round, with its hit zones and crosshair. */
export class ReplayView {
  private frame: Frame | null = null;
  private w = 0; private h = 0;
  constructor(private canvas: HTMLCanvasElement) {}
  get on(): boolean { return !!this.frame; }

  show(frame: Frame | null): void {
    if (frame === this.frame) return;
    this.frame = frame; this.w = 0;
    $('game').classList.toggle('replay', !!frame);
    $('replayTag').textContent = frame ? 'El cuadro que definió' + (frame.zone ? ` · ${ZONE_NAME[frame.zone]}` : ' · lo confirmó la revisión') : '';
    if (frame) this.render();
    else this.canvas.width = this.canvas.height = 0; // free the memory
  }
  /** Repaints only when the screen size changes. */
  render(): void {
    const f = this.frame, w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!f || !w || (w === this.w && h === this.h)) return;
    this.w = w; this.h = h;
    const dpr = Math.min(2, devicePixelRatio || 1), g = this.canvas.getContext('2d')!;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const c = coverFit(w, h, f.image.width, f.image.height);
    g.drawImage(f.image, c.ox, c.oy, f.image.width * c.s, f.image.height * c.s);
    paintBodies(g, c, f.bodies, f.aim);
    const a = toScreen(c, f.aim);
    for (const [color, width] of [['#150a30', 6], ['#ffd84d', 3]] as const) {
      g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round';
      g.beginPath(); g.arc(a.x, a.y, 12, 0, Math.PI * 2);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(a.x + dx * 7, a.y + dy * 7); g.lineTo(a.x + dx * 20, a.y + dy * 20); }
      g.stroke();
    }
  }
}
