import { isTable, type DamageTable } from '../core/damage';
import { $ } from './dom';

/** Settings kept on this phone: low power and damage table. */
export class Settings {
  eco = false;
  table: DamageTable = 'a';
  constructor() {
    try {
      this.eco = localStorage.getItem('dl-eco') === '1';
      const t = localStorage.getItem('dl-dp');
      if (isTable(t)) this.table = t;
    } catch { /* private mode */ }
  }
  save(): void {
    try { localStorage.setItem('dl-eco', this.eco ? '1' : '0'); localStorage.setItem('dl-dp', this.table); } catch { /* ignore */ }
  }
}

export interface PanelHooks {
  onEco(eco: boolean): void;
  onTable(t: DamageTable): void;
  /** Table in force and whether this player may change it (guests follow the host). */
  current(): { table: DamageTable; locked: boolean };
}

/** The gear menu. */
export function wireSettingsPanel(s: Settings, hooks: PanelHooks): { refresh(): void; close(): void } {
  const panel = $('cfg'), button = $('bCfg'), eco = $<HTMLInputElement>('eco');
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[name=dp]')];
  const refresh = () => {
    eco.checked = s.eco;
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
  for (const r of radios) r.addEventListener('change', () => {
    if (!r.checked || !isTable(r.value)) return;
    s.table = r.value; s.save(); hooks.onTable(s.table);
  });
  refresh();
  return { refresh, close: () => open(false) };
}
