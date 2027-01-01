import { MAX_QUARTERS } from '../../config';
import { damageOf, damageText, livesLeft, livesText } from '../../core/damage';
import { ZONE_NAME, type Zone } from '../../core/zones';
import type { RoomSession } from '../roomSession';
import { BaseMode, type ModeContext } from './mode';

/** Lives by body zone. Each phone publishes the damage it dealt; the other subtracts it. */
export class PvpMode extends BaseMode {
  readonly kind = 'pvp' as const;
  private lq = MAX_QUARTERS;
  private dealt = 0;
  constructor(ctx: ModeContext, private s: RoomSession, readonly id: string) { super(ctx); }

  label(): string { return `Vos ${livesText(this.lq)} · ${this.s.oppName()} ${livesText(this.oppLives())}`; }
  lives(): number { return this.lq; }
  get replays(): boolean { return !this.over && this.dealt < MAX_QUARTERS; }
  start(): void {
    this.s.room.update({ mode: 'pvp', g: this.id, dq: 0, lq: MAX_QUARTERS, rdy: null, duel: null, res: null, ...(this.s.host ? { dp: this.ctx.table() } : {}) });
    this.ctx.banner('¡A jugar!', '5 vidas cada uno', 1500);
  }
  private oppState() { const o = this.s.opp(); return o && o.state.g === this.id ? o.state : null; }
  private oppLives(): number {
    const o = this.oppState();
    return o && typeof o.lq === 'number' ? Math.max(0, Math.min(MAX_QUARTERS, Math.floor(o.lq))) : MAX_QUARTERS;
  }
  hit(zone: Zone, _t: number, reviewed: boolean): void {
    if (this.over || !this.oppState() || this.oppLives() === 0) return;
    const q = damageOf(this.ctx.table(), zone);
    this.dealt += q;
    this.s.room.update({ dq: this.dealt });
    this.ctx.sound('hit');
    this.ctx.banner(`¡${ZONE_NAME[zone]}!`, (reviewed ? 'Confirmado por la revisión · ' : '') + `${this.s.oppName()} pierde ${damageText(q)}`, 800);
  }
  peersChanged(): void {
    const o = this.oppState();
    if (o) {
      const lq = livesLeft(MAX_QUARTERS, o.dq);
      if (lq < this.lq) {
        this.lq = lq;
        this.s.room.update({ lq });
        this.ctx.hurt();
        if (lq > 0) this.ctx.banner('¡Te dieron!', `Te quedan ${livesText(lq)} vidas`, 700);
      }
      if (!this.over && this.lq === 0) { this.over = true; this.ctx.banner('Perdiste', `${this.s.oppName()} gana esta`); }
      else if (!this.over && o.lq === 0) { this.over = this.myShot = true; this.ctx.banner('¡Ganaste!', `Te quedaron ${livesText(this.lq)} vidas`); }
    }
    this.ctx.refresh();
  }
}
