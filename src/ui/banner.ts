import { $ } from './dom';

let timer: ReturnType<typeof setTimeout> | undefined;
/** Big centered message; ms = 0 keeps it until the next one. */
export function banner(big: string, sub = '', ms = 0): void {
  $('bigTxt').textContent = big;
  $('subTxt').textContent = sub;
  clearTimeout(timer);
  if (ms) timer = setTimeout(() => banner(''), ms);
}
