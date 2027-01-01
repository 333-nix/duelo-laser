import type { Pt } from '../core/geometry';
import { decidingFrame } from '../core/replay';
import type { Body, Zone } from '../core/zones';

/** One camera frame with what the detector saw in it. Lives in memory on this phone only. */
export interface Frame { t: number; zone: Zone | null; bodies: readonly Body[]; aim: Pt; image: HTMLCanvasElement }

const SLOTS = 4;

/** Keeps the last few shot frames, reusing their canvases, plus the one that decided the round. */
export class FrameBank {
  private slots: Frame[] = [];
  kept: Frame | null = null;

  /** Copy the current frame. Do it right before running the detector, so both see the same image. */
  grab(video: HTMLVideoElement, t: number): Frame | null {
    if (video.readyState < 2) return null;
    const free = this.slots.filter(f => f !== this.kept).sort((a, b) => a.t - b.t);
    let f = free.length >= SLOTS ? free[0] : null;
    if (!f) { f = { t, zone: null, bodies: [], aim: { x: 0, y: 0 }, image: document.createElement('canvas') }; this.slots.push(f); }
    const { image } = f;
    if (image.width !== video.videoWidth || image.height !== video.videoHeight) { image.width = video.videoWidth; image.height = video.videoHeight; }
    image.getContext('2d')!.drawImage(video, 0, 0);
    Object.assign(f, { t, zone: null, bodies: [] });
    return f;
  }
  keep(tClick: number, zone: Zone): void { this.kept = decidingFrame(this.slots, tClick, zone); }
  clear(): void { this.slots = []; this.kept = null; }
}
