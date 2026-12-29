import { DUEL } from '../../config';
import { DuelRound } from '../../core/duel';
import type { TiltEvent } from '../../core/tilt';
import { BaseMode } from './mode';

/** Solo duel: measures your draw and your time to a hit. */
export class LocalDuelMode extends BaseMode {
  readonly kind = 'duelpractice' as const;
  private round: DuelRound | null = null;
  private waitingSince = 0;
  label(): string { return 'Duelo de práctica'; }
  start(): void {
    this.over = false; this.round = null; this.waitingSince = this.ctx.now();
    const sensor = this.ctx.holstered() !== null;
    this.ctx.banner('Duelo', sensor ? 'Apuntá el celu al piso para empezar' : 'Sin sensor: arranca en 2 segundos');
    if (this.ctx.holstered()) this.arm();
  }
  private arm(): void {
    const t = this.ctx.now();
    this.round = new DuelRound(`local-${t}`, t + 2000 + Math.random() * 2500, t, DUEL.timeoutMs);
  }
  tilt(ev: TiltEvent): void {
    if (ev === 'lower' && !this.round && !this.over) this.arm();
    if (ev === 'raise' && this.round) this.apply(this.round.raised(this.ctx.now()));
  }
  tick(t: number): void {
    if (!this.round && !this.over && this.ctx.holstered() === null && t - this.waitingSince > 2000) this.arm();
    if (this.round) this.apply(this.round.tick(t, this.ctx.holstered()));
  }
  trigger(): boolean {
    if (!this.round) return !this.over;
    const r = this.round.trigger();
    if (r === 'shoot') return true;
    this.apply(r);
    return false;
  }
  notBefore(): number { return this.round?.goAt ?? Infinity; }
  hit(_z: unknown, tClick: number): void { if (this.round) this.apply(this.round.hit(tClick)); }

  private apply(ev: ReturnType<DuelRound['tick']>): void {
    if (!ev || !this.round) return;
    const r = this.round;
    switch (ev.type) {
      case 'armed': this.ctx.banner('Listos…', 'No levantes el celu hasta el ¡ya!'); break;
      case 'go': this.ctx.sound('go'); this.ctx.banner('¡YA!', '', 700); break;
      case 'foul': this.ctx.sound('empty'); this.finish('Falta', ev.why); break;
      case 'timeout': this.finish('Se acabó el tiempo', 'No acertaste en 5 segundos'); break;
      case 'hit': this.ctx.sound('hit'); this.finish(`${ev.react} ms`, r.draw != null ? `Desenfundaste en ${r.draw} ms` : 'Tiempo hasta el acierto'); break;
    }
  }
  private finish(big: string, sub: string): void {
    this.ctx.banner(big, sub);
    this.over = true; this.round = null;
    this.ctx.refresh();
  }
}
