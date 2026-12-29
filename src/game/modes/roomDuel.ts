import { DUEL } from '../../config';
import { DuelRound, FOUL, judgeDuel } from '../../core/duel';
import type { TiltEvent } from '../../core/tilt';
import type { RoomSession } from '../roomSession';
import { BaseMode, type ModeContext } from './mode';

/**
 * Duel against the other phone. Each phone times its own reaction from its own
 * "¡ya!" and publishes only the number, so message delay doesn't pick the winner.
 */
export class RoomDuelMode extends BaseMode {
  readonly kind = 'duel' as const;
  private round: DuelRound;
  constructor(ctx: ModeContext, private s: RoomSession, readonly id: string, goLocal: number) {
    super(ctx);
    this.round = new DuelRound(id, goLocal, ctx.now() + DUEL.armGraceMs, DUEL.timeoutMs);
  }
  label(): string { return `Duelo con ${this.s.oppName()}`; }
  start(): void {
    this.ctx.banner('Duelo', this.ctx.holstered() !== null ? 'Apuntá el celu al piso' : 'Sin sensor: solo cuenta disparar primero');
  }
  tick(t: number): void { this.apply(this.round.tick(t, this.ctx.holstered())); }
  tilt(ev: TiltEvent): void { if (ev === 'raise') this.apply(this.round.raised(this.ctx.now())); }
  trigger(): boolean {
    const r = this.round.trigger();
    if (r === 'shoot') return true;
    this.apply(r);
    return false;
  }
  notBefore(): number { return this.round.goAt; }
  hit(_z: unknown, tClick: number): void { this.apply(this.round.hit(tClick)); }

  private apply(ev: ReturnType<DuelRound['tick']>): void {
    if (!ev) return;
    switch (ev.type) {
      case 'armed': this.ctx.banner('Listos…', 'No levantes el celu hasta el ¡ya!'); return;
      case 'go': this.ctx.sound('go'); this.ctx.banner('¡YA!', '', 700); return;
      case 'foul': this.ctx.sound('empty'); this.ctx.banner('Falta', ev.why); break;
      case 'hit': this.ctx.sound('hit'); this.ctx.banner(`${ev.react} ms`, 'Esperando al otro jugador…'); break;
      case 'timeout': this.ctx.banner('Sin acierto', 'Esperando al otro jugador…'); break;
    }
    this.s.room.update({ res: { id: this.id, r: this.round.result, dr: this.round.draw } });
    this.peersChanged();
  }

  peersChanged(): void {
    if (this.over || this.round.phase !== 'done') return;
    const theirs = this.s.opp()?.state.res;
    if (!theirs || theirs.id !== this.id || typeof theirs.r !== 'number') return;
    const me = this.round.result, them = theirs.r, name = this.s.oppName();
    const ms = (r: number) => (r >= 0 ? `${r} ms` : 'sin acierto');
    const outcome = judgeDuel(me, them);
    if (outcome === 'draw') this.ctx.banner('Empate', me === FOUL ? 'Los dos hicieron falta' : me < 0 ? 'Nadie acertó' : `${me} ms los dos`);
    else if (outcome === 'win') { this.ctx.sound('hit'); this.ctx.banner('¡Ganaste!', them === FOUL ? `${name} hizo falta` : `Vos ${ms(me)} · ${name} ${ms(them)}`); }
    else { this.ctx.hurt(); this.ctx.banner('Perdiste', me === FOUL ? this.round.foul ?? 'Falta' : `${name} ${ms(them)} · vos ${ms(me)}`); }
    this.over = true;
    this.ctx.refresh();
  }
}
