import { LESSON_STEPS } from '../core/tutorial';
import { $ } from './dom';

export interface LessonView { step: number; title: string; sub: string }

/** Tutorial strip on top of the camera; null hides it. */
export function showLesson(v: LessonView | null): void {
  $('game').classList.toggle('teaching', !!v);
  if (!v) return;
  $('lessonSteps').replaceChildren(...Array.from({ length: LESSON_STEPS }, (_, i) => {
    const bar = document.createElement('i');
    if (i < v.step) bar.className = 'on';
    return bar;
  }));
  $('lessonSteps').setAttribute('aria-label', `Paso ${v.step} de ${LESSON_STEPS}`);
  $('lessonTitle').textContent = v.title;
  $('lessonSub').textContent = v.sub;
}
/** Animated drawing of a phone turning towards the floor. */
export const showFloorArt = (on: boolean): void => { $('game').classList.toggle('floor', on); };
