import { CAMERA } from '../config';

export type CameraError = 'not-found' | 'denied';

/** Back camera into a <video>. Low power asks for a smaller, slower stream. */
export class Camera {
  private stream: MediaStream | null = null;
  constructor(readonly video: HTMLVideoElement) {}
  get on(): boolean { return !!this.stream; }

  async start(eco: boolean): Promise<CameraError | null> {
    if (this.stream) return null;
    const size = eco ? CAMERA.eco : CAMERA.normal;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: size.width }, height: { ideal: size.height }, ...('frameRate' in size ? { frameRate: size.frameRate } : {}) },
        audio: false
      });
      this.video.srcObject = this.stream;
      await this.video.play().catch(() => undefined);
      return null;
    } catch (e) {
      this.stream = null;
      return (e as DOMException)?.name === 'NotFoundError' ? 'not-found' : 'denied';
    }
  }
  stop(): void {
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
  }
  async restart(eco: boolean): Promise<CameraError | null> { this.stop(); return this.start(eco); }
}
