import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Landmark } from '../core/zones';

export type Progress = (label: string, gotMB: number, totalMB: number) => void;

async function download(url: string, label: string, onProgress: Progress): Promise<Uint8Array> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const total = Number(r.headers.get('content-length')) / 1048576 || 0;
  if (!r.body) return new Uint8Array(await r.arrayBuffer());
  const reader = r.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length;
    onProgress(label, got / 1048576, total);
  }
  const out = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

/** MediaPipe pose landmarker, loaded from our own origin. GPU first, CPU as fallback. */
export class PoseDetector {
  private lm: PoseLandmarker | null = null;
  delegate: 'GPU' | 'CPU' | '' = '';
  get ready(): boolean { return !!this.lm; }

  async load(onProgress: Progress): Promise<void> {
    if (this.lm) return;
    const base = import.meta.env.BASE_URL;
    const [{ PoseLandmarker: PL }, wasm, model] = await Promise.all([
      import('@mediapipe/tasks-vision'),
      download(`${base}wasm/vision_wasm_internal.wasm`, 'detector', onProgress),
      download(`${base}models/pose_landmarker_lite.task`, 'modelo de cuerpo', onProgress)
    ]);
    const fileset = {
      wasmLoaderPath: new URL(`${base}wasm/vision_wasm_internal.js`, location.href).href,
      wasmBinaryPath: URL.createObjectURL(new Blob([wasm as BlobPart], { type: 'application/wasm' }))
    };
    const opts = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: { modelAssetBuffer: model, delegate },
      runningMode: 'VIDEO' as const,
      numPoses: 3,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
      outputSegmentationMasks: false
    });
    try { this.lm = await PL.createFromOptions(fileset, opts('GPU')); this.delegate = 'GPU'; }
    catch { this.lm = await PL.createFromOptions(fileset, opts('CPU')); this.delegate = 'CPU'; }
  }

  /** Landmarks of every pose in the frame (normalized 0..1). */
  detect(video: HTMLVideoElement, t: number): Landmark[][] | null {
    if (!this.lm || video.readyState < 2) return null;
    try { return this.lm.detectForVideo(video, t).landmarks as Landmark[][]; }
    catch { return null; }
  }
}
