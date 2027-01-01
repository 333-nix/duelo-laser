import { countdownFrom, DuelRound, FOUL, judgeDuel } from '../../core/duel';
import type { TiltEvent } from '../../core/tilt';
import type { RoomSession } from '../roomSession';
import { BaseMode, type ModeContext } from './mode';

/**
 * Duel against the other phone. Each phone says when it's pointing at the floor; once
 * both are, the host schedules the countdown. Each phone times its own reaction from its
 * own "¡ya!" and publishes only the number, so message delay doesn't pick the winner.
 */
export class RoomDuelMode extends BaseMode {
  readonly kind = 'duel' as const;
  private round: DuelRound;
  private ready: boolean | null = null;
  private shown = '';
  constructor(ctx: ModeContext, private s: RoomSession, readonly id: string) {
    super(ctx);
    this.round = new DuelRound(id);
  }
  label(): string { return `Duelo con ${this.s.oppName()}`; }
  start(): void {
    this.s.room.update({ mode: 'duel', g: this.id, duel: null, rdy: null, res: null, ...(this.s.host ? { dp: this.ctx.table() } : {}) });
  }

  /** Before the countdown: tell the other phone whether I'm ready, and start once both are. */
  private gather(t: number): void {
    const ready = this.ctx.holstered() !== false; // without a sensor there's nothing to wait for
    if (ready !== this.ready) { this.ready = ready; this.s.room.update({ rdy: ready ? this.id : null }); }
    const theirs = this.s.opp()?.state.rdy === this.id;
    if (this.s.host) {
      if (ready && theirs) {
        const go = countdownFrom(t);
        this.s.room.update({ duel: { id: this.id, go, sent: t } });
        this.round.schedule(go);
      }
    } else {
      const d = this.s.hostState()?.duel;
      if (d && d.id === this.id && typeof d.go === 'number' && typeof d.sent === 'number') this.round.schedule(this.s.localGo(d));
    }
    const name = this.s.oppName();
    this.ctx.floorArt(this.round.phase === 'wait' && !ready);
    if (this.round.phase !== 'wait') this.say('Listos', 'No levantes el celu hasta el ¡ya!');
    else if (!ready) this.say('Apuntá al piso', theirs ? `${name} ya está listo` : 'La cuenta arranca cuando estén los dos');
    else if (!theirs) this.say(`Esperando a ${name}`, 'Tiene que apuntar su celu al piso');
  }
  private say(big: string, sub: string): void {
    if (this.shown === big + sub) return;
    this.shown = big + sub;
    this.ctx.banner(big, sub);
  }

  tick(t: number): void {
    if (this.round.phase === 'wait') this.gather(t);
    this.apply(this.round.tick(t, this.ctx.holstered()));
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
    switch (ev.type) {
      case 'beat': this.ctx.beat(ev.n); return;
      case 'go': this.ctx.beat(0); return;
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
    this.myShot = outcome !== 'lose' && me >= 0 && them !== FOUL;
    this.over = true;
    this.ctx.refresh();
  }
}
