import { MAX_LIVES, MAX_QUARTERS, QUARTERS_PER_LIFE } from '../config';
import { $ } from './dom';

export interface HudView {
  showLives: boolean;
  lives: number;      // quarters
  ammo: number;
  capacity: number;
  info: string;
  tilt: string;       // empty hides it
  roundButtons: { again: boolean; modes: boolean };
}

/** Top chips (lives, info, ammo) and the between-rounds buttons. */
export function renderHud(v: HudView): void {
  const lives = $('lives');
  lives.style.visibility = v.showLives ? 'visible' : 'hidden';
  lives.replaceChildren(...Array.from({ length: MAX_LIVES }, (_, i) => {
    const span = document.createElement('span');
    const fill = (Math.max(0, Math.min(QUARTERS_PER_LIFE, v.lives - i * QUARTERS_PER_LIFE)) / QUARTERS_PER_LIFE) * 100;
    span.style.background = `linear-gradient(90deg,var(--coral) ${fill}%,#ffffff33 ${fill}%)`;
    return span;
  }));
  lives.setAttribute('aria-label', `Vidas: ${v.lives / QUARTERS_PER_LIFE} de ${MAX_QUARTERS / QUARTERS_PER_LIFE}`);
  const ammo = $('ammo');
  ammo.replaceChildren(...Array.from({ length: v.capacity }, (_, i) => {
    const span = document.createElement('span');
    if (i >= v.ammo) span.className = 'off';
    return span;
  }));
  ammo.setAttribute('aria-label', `Balas: ${v.ammo}`);
  $('info').textContent = v.info;
  const tilt = $('tilt');
  tilt.textContent = v.tilt;
  tilt.style.display = v.tilt ? '' : 'none';
  $('bAgain').hidden = !v.roundButtons.again;
  $('bPvp').hidden = $('bDuel').hidden = !v.roundButtons.modes;
}
