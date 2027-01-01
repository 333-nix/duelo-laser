export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} missing`);
  return el as T;
};
export type ScreenId = 'menu' | 'invite' | 'lobby' | 'game';
export function showScreen(id: ScreenId): void {
  for (const s of document.querySelectorAll<HTMLElement>('.screen')) s.classList.toggle('on', s.id === id);
}
export const setText = (id: string, text: string): void => { $(id).textContent = text; };
