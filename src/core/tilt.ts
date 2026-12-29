/**
 * "Is the phone pointing at the floor?" With the camera facing down the screen
 * faces up, so gravity sits on the screen's z axis. We use |z| because iOS and
 * Android disagree on its sign. Hysteresis keeps it from flickering.
 */
export type TiltEvent = 'lower' | 'raise';
export class TiltTracker {
  z = 0;
  down = false;
  downSince = 0;
  constructor(private downAt = 7.2, private upAt = 4.5) {}

  feed(zAbs: number, t: number): TiltEvent | null {
    this.z = this.z * 0.6 + zAbs * 0.4;
    if (!this.down && this.z > this.downAt) { this.down = true; this.downSince = t; return 'lower'; }
    if (this.down && this.z < this.upAt) { this.down = false; return 'raise'; }
    return null;
  }
}
/** Gravity on z from orientation angles (degrees), for phones without a gravity reading. */
export const zFromOrientation = (beta: number, gamma: number): number =>
  Math.abs(9.81 * Math.cos((beta * Math.PI) / 180) * Math.cos((gamma * Math.PI) / 180));
