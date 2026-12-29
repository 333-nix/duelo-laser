import type { Zone } from './zones';

export type DamageTable = 'a' | 'b';
/** Damage per zone in quarters of a life. */
export const DAMAGE: Record<DamageTable, Record<Zone, number>> = {
  a: { head: 4, crit: 4, torso: 2, arm: 1, leg: 1 }, // crítico
  b: { head: 4, crit: 3, torso: 3, arm: 1, leg: 1 }  // escalonado
};
export const isTable = (v: unknown): v is DamageTable => v === 'a' || v === 'b';
export const damageOf = (table: DamageTable, zone: Zone): number => DAMAGE[table][zone];

const FRACTION = ['', '¼', '½', '¾'];
/** "1 vida", "¾ de vida"… */
export const damageText = (q: number): string => (q >= 4 ? '1 vida' : `${FRACTION[q]} de vida`);
/** Quarters → "3¾", "½", "0". */
export function livesText(q: number): string {
  const whole = Math.floor(q / 4), r = q % 4;
  return (whole || !r ? String(whole) : '') + FRACTION[r];
}
/** Remaining quarters after the damage an opponent reports having dealt. */
export const livesLeft = (max: number, dealt: unknown): number =>
  Math.max(0, max - (typeof dealt === 'number' && Number.isFinite(dealt) ? Math.max(0, Math.floor(dealt)) : 0));
