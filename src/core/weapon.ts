import { MAX_AMMO } from '../config';

/** Ammo and reload. Firing never decides a hit; that's the shot judge's job. */
export class Weapon {
  ammo = MAX_AMMO;
  constructor(readonly capacity = MAX_AMMO) {}
  get empty(): boolean { return this.ammo <= 0; }
  get full(): boolean { return this.ammo >= this.capacity; }
  /** Spends one shot; false when empty. */
  fire(): boolean { if (this.empty) return false; this.ammo--; return true; }
  /** Refills; false when it was already full. */
  reload(): boolean { if (this.full) return false; this.ammo = this.capacity; return true; }
}
