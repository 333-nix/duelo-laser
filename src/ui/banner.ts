import { $ } from './dom';

let timer: ReturnType<typeof setTimeout> | undefined;
/** Big centered message; ms = 0 keeps it until the next one. `huge` is for the duel countdown. */
export function banner(big: string, sub = '', ms = 0, huge = false): void {
  $('bigTxt').textContent = big;
  $('subTxt').textContent = sub;
  $('banner').classList.toggle('huge', huge);
  clearTimeout(timer);
  if (ms) timer = setTimeout(() => banner(''), ms);
}
