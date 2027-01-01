/** Tiny synth sounds with WebAudio; unlockAudio() must run inside a tap. */
let ac: AudioContext | null = null;
let muted = false;
export function unlockAudio(): void {
  if (muted) return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    // iPhone: mix with the music the player already has on. 'playback' would sound even with
    // the silent switch on, but it's exclusive: it pauses Spotify and the like.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
    ac ??= new AC();
    void ac.resume();
  } catch { /* no audio */ }
}
/** Muted, the audio engine stops instead of playing at volume 0, so the phone doesn't count us as playing. */
export function setMuted(on: boolean): void {
  muted = on;
  if (on) void ac?.suspend().catch(() => undefined);
}
function beep(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.12, slide = 0): void {
  if (!ac || muted) return; // a suspended engine would queue the sounds and play them all at once later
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
  /** countdown beat: a click with a low buzz you can feel in the hand */
  tick: () => { beep(520, 0.14, 'square', 0.3); beep(110, 0.18, 'sawtooth', 0.4); },
  go: () => { beep(1040, 0.5, 'square', 0.35); beep(1560, 0.5, 'square', 0.2); beep(130, 0.4, 'sawtooth', 0.4); }
};
