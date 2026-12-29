import { TiltTracker, zFromOrientation, type TiltEvent } from '../core/tilt';

type IOSPermission = { requestPermission?: () => Promise<'granted' | 'denied'> };

/** Device motion → tilt events. Call start() from a tap: iOS asks for permission there. */
export class Motion {
  readonly tilt = new TiltTracker();
  available = false;
  private started = false;
  private haveAccel = false;
  constructor(private onEvent: (e: TiltEvent) => void, private onFirstReading: () => void) {}

  get down(): boolean { return this.tilt.down; }

  start(): void {
    if (this.started) return;
    this.started = true;
    const D = window.DeviceMotionEvent as unknown as IOSPermission | undefined;
    const O = window.DeviceOrientationEvent as unknown as IOSPermission | undefined;
    const listen = () => {
      addEventListener('devicemotion', this.onMotion);
      addEventListener('deviceorientation', this.onOrient);
    };
    if (D?.requestPermission) {
      D.requestPermission().then(r => (r === 'granted' ? listen() : (this.started = false))).catch(() => (this.started = false));
      O?.requestPermission?.().catch(() => undefined);
    } else listen();
  }

  private onMotion = (e: DeviceMotionEvent) => {
    const z = e.accelerationIncludingGravity?.z;
    if (z == null) return;
    this.haveAccel = true;
    this.feed(Math.abs(z));
  };
  private onOrient = (e: DeviceOrientationEvent) => {
    if (this.haveAccel || e.beta == null || e.gamma == null) return;
    this.feed(zFromOrientation(e.beta, e.gamma));
  };
  private feed(zAbs: number) {
    if (!this.available) { this.available = true; this.onFirstReading(); }
    const ev = this.tilt.feed(zAbs, performance.now());
    if (ev) this.onEvent(ev);
  }
}
