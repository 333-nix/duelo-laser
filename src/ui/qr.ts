import { renderSVG } from 'uqr';

/** QR of a link as an SVG, dark on white so any camera reads it. */
export function showQr(box: HTMLElement, url: string): void {
  box.innerHTML = renderSVG(url, { border: 2, ecc: 'M', blackColor: '#150a30', whiteColor: '#fff' });
}
