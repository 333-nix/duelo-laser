import { damageOf, damageText } from '../../core/damage';
import { ZONE_NAME, type Zone } from '../../core/zones';
import { BaseMode, type ModeContext } from './mode';

/** Free shooting. In a room ("arena") it's the warm-up while you wait for the round. */
export class PracticeMode extends BaseMode {
  hits = 0;
  constructor(ctx: ModeContext, readonly kind: 'practice' | 'arena' = 'practice') { super(ctx); }
  label(): string {
    const s = this.ctx.session;
    if (this.kind === 'arena' && s) return s.opp() ? `Sala ${s.code.toUpperCase()} · con ${s.oppName()}` : `Sala ${s.code.toUpperCase()} · esperando`;
    return `Práctica · ${this.hits} aciertos`;
  }
  start(): void {
    if (this.kind === 'practice') this.ctx.banner('Práctica', 'Apuntá a una persona y tocá la pantalla', 1800);
    else this.ctx.banner('En la arena', this.ctx.session?.host ? 'Cuando el otro entre, elegí Vidas o Duelo' : 'Esperando que elijan el modo', 2500);
  }
  hit(zone: Zone, _t: number, reviewed: boolean): void {
    this.hits++;
    this.ctx.banner(`¡${ZONE_NAME[zone]}!`, (reviewed ? 'Confirmado por la revisión · ' : '') + damageText(damageOf(this.ctx.table(), zone)), 800);
    this.ctx.refresh();
  }
  peersChanged(): void { this.ctx.refresh(); }
}
