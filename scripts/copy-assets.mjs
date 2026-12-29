// Copies MediaPipe's WebAssembly runtime from node_modules into public/wasm,
// so the detector is served from our own origin (and cached by the service worker).
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules/@mediapipe/tasks-vision/wasm');
const to = join(root, 'public/wasm');
if (!existsSync(from)) throw new Error('Run npm install first: ' + from);
mkdirSync(to, { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) cpSync(join(from, f), join(to, f));
console.log('MediaPipe wasm copied to public/wasm');
