import { Tutorial } from '../../core/tutorial';
import type { Zone } from '../../core/zones';
import type { RoomSession } from '../roomSession';
import { BaseMode, type ModeContext } from './mode';

/** Guided warm-up for a guest, when the host asked for it. The host sees which step they're on. */
export class TutorialMode extends BaseMode {
  readonly kind = 'tutorial' as const;
  private t = new Tutorial();
  private shown = '';
  constructor(ctx: ModeContext, private s: RoomSession) { super(ctx); }
  label(): string { return 'Tutorial'; }
  hit(_zone: Zone): void { this.ctx.sound('hit'); this.t.hit(); }
  tick(): void {
    const lesson = this.t.tick(this.ctx.onTarget(), this.ctx.holstered());
    if (lesson === this.shown) return;
    const name = this.s.oppName();
    this.shown = lesson;
    if (lesson === 'done') { this.ctx.endTutorial(); return; }
    this.s.room.update({ tut: this.t.step });
    const text = {
      aim: [`Buscá a ${name}`, 'y dejá la mira encima'],
      shoot: ['¡Ahí! Tocá la pantalla', 'para disparar'],
      floor: ['¡Le diste! Ahora apuntá al piso', 'Así recargás, y así arrancan los duelos']
    }[lesson];
    this.ctx.lesson({ step: this.t.step, title: text[0], sub: text[1] });
    this.ctx.floorArt(lesson === 'floor');
  }
}
