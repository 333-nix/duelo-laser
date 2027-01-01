/** Screen helpers: fullscreen + landscape (Android), keep the screen on, vibrate. */
let wake: WakeLockSentinel | null = null;

export function goImmersive(): void {
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
  let p: Promise<void> | undefined;
  try { p = (el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el))?.({ navigationUI: 'hide' } as FullscreenOptions); } catch { /* iPhone */ }
  const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  Promise.resolve(p).then(() => orientation.lock?.('landscape')).catch(() => undefined);
  keepAwake();
}
export function leaveImmersive(): void {
  void wake?.release().catch(() => undefined); wake = null;
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}
export function keepAwake(): void {
  navigator.wakeLock?.request('screen').then(w => { wake = w; }).catch(() => undefined);
}
/** Android only: Safari on iPhone has no vibration API. */
export function vibrate(ms: number): void { try { navigator.vibrate?.(ms); } catch { /* iOS */ } }
/** True when launched from the home screen (no browser bars). */
export const isInstalled = (): boolean =>
  matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
