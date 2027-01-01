import { isTable, type DamageTable } from '../core/damage';
import { $ } from './dom';

/** Settings kept on this phone. */
export class Settings {
  eco = false;
  table: DamageTable = 'a';
  /** draw the hit zones while playing (debug) */
  zones = false;
  /** guests of my rooms start with the tutorial */
  teach = false;
  mute = false;
  /** id of the blaster skin (see core/skins.ts) */
  skin: string | null = null;
  constructor() {
    try {
      this.eco = localStorage.getItem('dl-eco') === '1';
      this.zones = localStorage.getItem('dl-zones') === '1';
      this.teach = localStorage.getItem('dl-teach') === '1';
      this.mute = localStorage.getItem('dl-mute') === '1';
      this.skin = localStorage.getItem('dl-skin');
      const t = localStorage.getItem('dl-dp');
      if (isTable(t)) this.table = t;
    } catch { /* private mode */ }
  }
  save(): void {
    try { localStorage.setItem('dl-eco', this.eco ? '1' : '0'); localStorage.setItem('dl-dp', this.table); localStorage.setItem('dl-zones', this.zones ? '1' : '0'); localStorage.setItem('dl-teach', this.teach ? '1' : '0'); localStorage.setItem('dl-mute', this.mute ? '1' : '0'); if (this.skin) localStorage.setItem('dl-skin', this.skin); } catch { /* ignore */ }
  }
}

export interface PanelHooks {
  onEco(eco: boolean): void;
  onZones(on: boolean): void;
  onTable(t: DamageTable): void;
  /** Table in force and whether this player may change it (guests follow the host). */
  current(): { table: DamageTable; locked: boolean };
}

/** The gear menu. */
export function wireSettingsPanel(s: Settings, hooks: PanelHooks): { refresh(): void; close(): void } {
  const panel = $('cfg'), button = $('bCfg'), eco = $<HTMLInputElement>('eco'), zones = $<HTMLInputElement>('zones');
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[name=dp]')];
  const refresh = () => {
    eco.checked = s.eco; zones.checked = s.zones;
    const { table, locked } = hooks.current();
    for (const r of radios) { r.checked = r.value === table; r.disabled = locked; }
  };
  const open = (on: boolean) => {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
    $('game').classList.toggle('cfg-open', on);
    if (on) refresh();
  };
  button.addEventListener('click', e => { e.stopPropagation(); open(!!panel.hidden); });
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  $('cfgClose').addEventListener('click', () => open(false));
  eco.addEventListener('change', () => { s.eco = eco.checked; s.save(); hooks.onEco(s.eco); });
  zones.addEventListener('change', () => { s.zones = zones.checked; s.save(); hooks.onZones(s.zones); });
  for (const r of radios) r.addEventListener('change', () => {
    if (!r.checked || !isTable(r.value)) return;
    s.table = r.value; s.save(); hooks.onTable(s.table);
  });
  refresh();
  return { refresh, close: () => open(false) };
}

/** The speaker buttons (menu and game): all show and change the same setting. */
export function wireMute(s: Settings, onChange: () => void): void {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.mute')];
  const paint = () => { for (const b of buttons) { b.setAttribute('aria-pressed', String(s.mute)); b.setAttribute('aria-label', s.mute ? 'Activar sonido' : 'Silenciar'); } };
  for (const b of buttons) b.addEventListener('click', () => { s.mute = !s.mute; s.save(); paint(); onChange(); });
  paint();
}
