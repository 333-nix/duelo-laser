/** Tiny synth sounds with WebAudio; unlock() must run inside a tap. */
let ac: AudioContext | null = null;
export function unlockAudio(): void {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac ??= new AC();
    void ac.resume();
  } catch { /* no audio */ }
}
function beep(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.12, slide = 0): void {
  if (!ac) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, ac.currentTime + dur);
    g.gain.value = vol; g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch { /* ignore */ }
}
export const sfx = {
  shot: () => beep(1400, 0.18, 'sawtooth', 0.1, 220),
  hit: () => { beep(660, 0.08); setTimeout(() => beep(990, 0.12), 70); },
  hurt: () => beep(180, 0.35, 'sawtooth', 0.16, 60),
  empty: () => beep(90, 0.05, 'square', 0.1),
  reload: () => { beep(300, 0.06, 'square', 0.1); setTimeout(() => beep(520, 0.08, 'square', 0.1), 90); },
  go: () => beep(880, 0.25, 'triangle', 0.18)
};
