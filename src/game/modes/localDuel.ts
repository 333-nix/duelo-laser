import { countdownFrom, DuelRound } from '../../core/duel';
import type { TiltEvent } from '../../core/tilt';
import { BaseMode } from './mode';

/** Solo duel: measures your draw and your time to a hit. */
export class LocalDuelMode extends BaseMode {
  readonly kind = 'duelpractice' as const;
  private round = new DuelRound('local');
  private waitingSince = 0;
  label(): string { return 'Duelo de práctica'; }
  start(): void {
    this.over = this.myShot = false; this.round = new DuelRound('local'); this.waitingSince = this.ctx.now();
    if (this.ctx.holstered() === null) this.ctx.banner('Duelo', 'Sin sensor: la cuenta arranca en 2 segundos');
    else this.ctx.banner('Apuntá al piso', 'La cuenta arranca cuando bajes el celu');
  }
  tick(t: number): void {
    const down = this.ctx.holstered();
    if (this.round.phase === 'wait') this.ctx.floorArt(down === false);
    if (this.round.phase === 'wait' && (down ?? t - this.waitingSince > 2000)) {
      this.round.schedule(countdownFrom(t));
      this.ctx.floorArt(false);
      this.ctx.banner('Listo', 'No levantes el celu hasta el ¡ya!');
    }
    this.apply(this.round.tick(t, down));
  }
  tilt(ev: TiltEvent): void {
    const t = this.ctx.now();
    this.tick(t);
    if (ev === 'raise') this.round.raised(t);
  }
  trigger(): boolean {
    const t = this.ctx.now();
    this.tick(t);
    const r = this.round.trigger(t);
    if (r === 'shoot') return true;
    this.apply(r);
    return false;
  }
  get replays(): boolean { return this.round.phase === 'go'; }
  notBefore(): number { return this.round.goAt; }
  hit(_z: unknown, tClick: number): void { this.apply(this.round.hit(tClick)); }

  private apply(ev: ReturnType<DuelRound['tick']>): void {
    if (!ev) return;
    const r = this.round;
    switch (ev.type) {
      case 'beat': this.ctx.beat(ev.n); break;
      case 'go': this.ctx.beat(0); break;
      case 'foul': this.ctx.sound('empty'); this.finish('Falta', ev.why); break;
      case 'timeout': this.finish('Se acabó el tiempo', 'No acertaste en 5 segundos'); break;
      case 'hit': this.ctx.sound('hit'); this.myShot = true; this.finish(`${ev.react} ms`, r.draw != null ? `Desenfundaste en ${r.draw} ms` : 'Tiempo hasta el acierto'); break;
    }
  }
  private finish(big: string, sub: string): void {
    this.ctx.banner(big, sub);
    this.over = true;
    this.ctx.refresh();
  }
}
