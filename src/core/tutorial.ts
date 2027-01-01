/** What the player has to do now. The first step, allowing the camera, happens on the way in. */
export type Lesson = 'aim' | 'shoot' | 'floor' | 'done';
export const LESSON_STEPS = 3;

/** Teaches the two gestures of the game: put someone in the crosshair and shoot, then point at the floor. */
export class Tutorial {
  lesson: Lesson = 'aim';

  /** `holstered` is null on phones without a sensor: there's no floor lesson for them. */
  tick(onTarget: boolean, holstered: boolean | null): Lesson {
    if (this.lesson === 'aim' || this.lesson === 'shoot') this.lesson = onTarget ? 'shoot' : 'aim';
    else if (this.lesson === 'floor' && holstered !== false) this.lesson = 'done';
    return this.lesson;
  }
  hit(): void { if (this.lesson === 'aim' || this.lesson === 'shoot') this.lesson = 'floor'; }
  /** 1-based, out of LESSON_STEPS. */
  get step(): number { return this.lesson === 'aim' || this.lesson === 'shoot' ? 2 : 3; }
}
