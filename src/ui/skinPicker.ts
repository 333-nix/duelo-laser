import { MAX_AMMO } from '../config';
import { rgba, SKINS, skinOf } from '../core/skins';
import { BlasterView } from './blaster';
import { $ } from './dom';
import type { Settings } from './settings';

/** Menu showcase: the blaster as seen in the game, and a swatch per skin. Choosing one fires a test shot. */
export function wireSkinPicker(s: Settings, onChange: () => void): void {
  const canvas = $<HTMLCanvasElement>('gunPreview'), view = new BlasterView(canvas), beam = $('gunBeam');
  const show = () => {
    view.skin = skinOf(s.skin);
    view.render(MAX_AMMO);
    $('skinName').textContent = view.skin.name;
  };
  const shoot = () => {
    const box = $('gunCase').getBoundingClientRect(), c = canvas.getBoundingClientRect(), m = view.muzzle();
    const x = c.left - box.left, y = c.top - box.top; // the canvas corner is the crosshair
    beam.setAttribute('d', `M${x + m.x} ${y + m.y}L${x} ${y}`);
    beam.setAttribute('stroke', rgba(view.skin.energy));
    beam.classList.add('on');
    setTimeout(() => beam.classList.remove('on'), 110);
    view.kick();
  };
  $('skins').append(...SKINS.map(skin => {
    const label = document.createElement('label'), input = document.createElement('input'), dot = document.createElement('span');
    Object.assign(input, { type: 'radio', name: 'skin', value: skin.id, checked: skin === skinOf(s.skin) });
    input.setAttribute('aria-label', skin.name);
    dot.style.background = `radial-gradient(circle,${rgba(skin.energy)} 0 30%,${rgba(skin.materials.groove)} 32% 40%,${rgba(skin.materials.hull)} 42% 64%,${rgba(skin.materials.claw)} 66%)`;
    input.addEventListener('change', () => { s.skin = skin.id; s.save(); show(); shoot(); onChange(); });
    label.append(input, dot);
    return label;
  }));
  new ResizeObserver(show).observe(canvas); // first paint, rotation, and coming back from the game
}
