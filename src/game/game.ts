import { DETECT_EVERY_MS, DUEL, MAX_QUARTERS } from '../config';
import { damageOf } from '../core/damage';
import { ShotReview } from '../core/review';
import { Weapon } from '../core/weapon';
import { bestZone, bodyOf, type Body, type Zone } from '../core/zones';
import type { TiltEvent } from '../core/tilt';
import { Camera, type CameraError } from '../platform/camera';
import { PoseDetector } from '../platform/detector';
import { goImmersive, keepAwake, leaveImmersive, vibrate } from '../platform/device';
import { Motion } from '../platform/motion';
import { sfx, unlockAudio } from '../platform/sfx';
import { banner } from '../ui/banner';
import { $, showScreen } from '../ui/dom';
import { renderHud } from '../ui/hud';
import { Overlay } from '../ui/overlay';
import type { Settings } from '../ui/settings';
import { LocalDuelMode } from './modes/localDuel';
import type { Mode, ModeContext, ModeKind } from './modes/mode';
import { PracticeMode } from './modes/practice';
import { PvpMode } from './modes/pvp';
import { RoomDuelMode } from './modes/roomDuel';
import type { RoomSession } from './roomSession';

/**
 * The game loop and the shot judge. It owns the devices and hands events to the
 * current mode; the rules live in the modes and in core/.
 */
export class Game {
  readonly camera = new Camera($<HTMLVideoElement>('cam'));
  readonly detector = new PoseDetector();
  readonly weapon = new Weapon();
  readonly motion: Motion;
  readonly overlay = new Overlay($<HTMLCanvasElement>('ov'), $<HTMLVideoElement>('cam'));
  private review: ShotReview;
  private bodies: Body[] = [];
  private lastDetect = 0;
  private detections = 0;
  detectRate = 0;
  private rateAt = 0;
  private paused = false;
  mode: Mode | null = null;
  session: RoomSession | null = null;
  readonly ctx: ModeContext;

  constructor(private settings: Settings, private onDiag: () => void) {
    this.motion = new Motion(ev => this.onTilt(ev), () => this.refresh());
    this.review = new ShotReview((zone, t, tag) => {
      if (tag !== this.mode) return; // the round changed while reviewing
      this.overlay.beam(true);
      this.mode?.hit(zone, t, true);
    });
    this.ctx = {
      now: () => performance.now(),
      banner,
      sound: name => sfx[name](),
      hurt: () => { sfx.hurt(); this.overlay.flash(); vibrate(120); },
      weapon: this.weapon,
      holstered: () => (this.motion.available ? this.motion.down : null),
      table: () => (this.session ? this.session.table(this.settings.table) : this.settings.table),
      session: null,
      refresh: () => this.refresh()
    };
    document.addEventListener('visibilitychange', () => void this.onVisibility());
    requestAnimationFrame(this.loop);
  }

  get playing(): boolean { return !!this.mode; }

  /** Enter the camera screen. Must start from a tap (permissions, audio, fullscreen). */
  async enter(kind: Extract<ModeKind, 'practice' | 'duelpractice' | 'arena'>): Promise<CameraError | null> {
    goImmersive();
    this.motion.start();
    unlockAudio();
    const err = await this.camera.start(this.settings.eco);
    if (err) { leaveImmersive(); return err; }
    showScreen('game');
    this.setMode(kind === 'duelpractice' ? new LocalDuelMode(this.ctx) : new PracticeMode(this.ctx, kind));
    if (!this.detector.ready) {
      try { await this.detector.load((label, got, total) => banner('Cargando', `${label}: ${got.toFixed(1)}${total ? ` de ${total.toFixed(1)}` : ''} MB`)); banner(''); }
      catch (e) { console.error(e); banner('Sin detector', 'No pude cargar el detector de cuerpos. Los disparos no van a contar.'); }
      this.mode?.start();
    }
    this.onDiag();
    return null;
  }
  exit(): void {
    this.mode = null; this.review.clear(); this.camera.stop(); leaveImmersive();
    this.session?.room.update({ mode: 'lobby', g: null, lq: null, duel: null, res: null });
  }

  setMode(m: Mode): void {
    this.mode = m; this.ctx.session = this.session;
    this.weapon.reload(); this.review.clear();
    banner('');
    m.start();
    this.refresh();
  }
  again(): void {
    const m = this.mode;
    if (!m) return;
    if (m.kind === 'duelpractice') { m.start(); this.refresh(); }
    else if ((m.kind === 'pvp' || m.kind === 'duel') && this.session?.host) this.hostStart(m.kind);
  }

  /** Host picks a mode for both phones. */
  hostStart(kind: 'pvp' | 'duel'): void {
    const s = this.session;
    if (!s?.host) return;
    const o = s.opp();
    if (!o || !o.state.mode || o.state.mode === 'lobby') { banner('Falta el otro jugador', 'Tiene que tocar Entrar a la arena', 1800); return; }
    const id = 'g' + Date.now().toString(36);
    if (kind === 'pvp') { this.setMode(new PvpMode(this.ctx, s, id)); return; }
    const t = performance.now(), go = t + DUEL.goMinMs + Math.random() * DUEL.goRandMs;
    s.room.update({ mode: 'duel', g: id, duel: { id, go, sent: t }, res: null, dp: this.settings.table });
    this.setMode(new RoomDuelMode(this.ctx, s, id, go));
  }
  /** Guest follows what the host started, once they're in the arena. */
  followHost(): void {
    const s = this.session, h = s?.hostState();
    if (!s || s.host || !h || !this.mode) return;
    if (h.mode === 'pvp' && typeof h.g === 'string' && this.mode.id !== h.g) this.setMode(new PvpMode(this.ctx, s, h.g));
    else if (h.mode === 'duel' && h.duel && typeof h.duel.id === 'string' && typeof h.duel.go === 'number' && typeof h.duel.sent === 'number' && this.mode.id !== h.duel.id) {
      this.setMode(new RoomDuelMode(this.ctx, s, h.duel.id, s.localGo(h.duel)));
      s.room.update({ mode: 'duel', g: h.duel.id, res: null });
    }
  }
  peersChanged(): void { this.followHost(); this.mode?.peersChanged(); this.refresh(); }

  /** Trigger: spend a shot, judge the current frame, review it if it missed. */
  fire(): void {
    const m = this.mode;
    if (!m || m.over || !m.trigger()) return;
    if (!this.weapon.fire()) {
      sfx.empty();
      banner('Sin balas', this.motion.available ? 'Apuntá al piso para recargar' : 'Tocá Recargar', 900);
      return;
    }
    sfx.shot();
    const t = performance.now();
    this.detect(t);
    const zone = bestZone(this.bodies, this.overlay.aim());
    this.overlay.beam(!!zone);
    this.refresh();
    if (zone) { if (m.kind === 'practice' || m.kind === 'arena') sfx.hit(); m.hit(zone, t, false); }
    else this.review.start(t, m.notBefore(), m);
  }
  reload(): void { if (this.weapon.reload()) { sfx.reload(); this.refresh(); } }

  private onTilt(ev: TiltEvent): void {
    this.mode?.tilt(ev);
    this.refresh();
  }

  private detect(t: number): boolean {
    if (t <= this.lastDetect) return false;
    const video = this.camera.video, lms = this.detector.detect(video, t);
    if (!lms) return false;
    this.lastDetect = t;
    this.bodies = lms.map(l => bodyOf(l, video.videoWidth || 1, video.videoHeight || 1)).filter((b): b is Body => !!b);
    this.detections++;
    this.review.frame(t, bestZone(this.bodies, this.overlay.aim()));
    return true;
  }

  private loop = () => {
    requestAnimationFrame(this.loop);
    if (!this.mode) return;
    const t = performance.now(); // same clock as the duel schedule (rAF timestamps can drift from it)
    let fresh = false;
    if (!this.paused && !this.motion.down && t - this.lastDetect > (this.settings.eco ? DETECT_EVERY_MS.eco : DETECT_EVERY_MS.normal)) fresh = this.detect(t);
    if (this.motion.down && this.bodies.length) { this.bodies = []; fresh = true; }
    // reload by pointing at the floor
    if (this.motion.down && !this.weapon.full && t - this.motion.tilt.downSince > 180) this.reload();
    if (t - this.rateAt > 1000) { this.detectRate = this.detections; this.detections = 0; this.rateAt = t; this.onDiag(); }
    this.mode.tick(t);
    if (fresh || this.overlay.resized()) this.overlay.draw(this.bodies);
    this.overlay.blaster.render(this.weapon.ammo);
  };

  private async onVisibility(): Promise<void> {
    if (!this.mode) return;
    if (document.hidden) { this.paused = true; this.camera.stop(); }
    else { this.paused = false; await this.camera.start(this.settings.eco); keepAwake(); }
  }

  /** Damage the current table would deal to a zone (for UI text). */
  damage(zone: Zone): number { return damageOf(this.ctx.table(), zone); }

  refresh(): void {
    const m = this.mode;
    if (!m) return;
    const s = this.session, between = m.kind === 'arena' || m.over;
    renderHud({
      showLives: m.kind === 'pvp',
      lives: m.lives() ?? MAX_QUARTERS,
      ammo: this.weapon.ammo,
      capacity: this.weapon.capacity,
      info: m.label(),
      tilt: this.motion.available ? (this.motion.down ? 'Apuntando al piso' : '') : 'Sin sensor: usá Recargar',
      roundButtons: { again: m.over && (m.kind === 'duelpractice' || !!s?.host), modes: !!s?.host && between }
    });
  }
}
