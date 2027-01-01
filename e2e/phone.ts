import { expect, type Browser, type Page } from '@playwright/test';

declare const process: { env: Record<string, string | undefined> };
/** Rooms over the real Supabase instead of between tabs: E2E_SUPABASE=1 npm run e2e */
export const LIVE = !!process.env.E2E_SUPABASE;

/** What the simulated phone exposes inside the page. `__game` comes from the app, with ?debug. */
interface Sim { __game: any; __tilt: number; __nobody: boolean; __vibrations: number[] }
declare const window: Window & Sim;

/**
 * A browser page that believes it's a phone: a motion sensor we can turn, a recorded
 * vibration, and a detector that always sees one person in the crosshair.
 */
function simulate(): void {
  if (typeof DeviceMotionEvent === 'undefined') return; // about:blank
  // in fullscreen the viewport can't be resized
  for (const k of ['requestFullscreen', 'webkitRequestFullscreen']) Object.defineProperty(Element.prototype, k, { value: undefined });
  for (const e of [DeviceMotionEvent, DeviceOrientationEvent]) delete (e as { requestPermission?: unknown }).requestPermission;
  window.__tilt = 1; window.__nobody = false; window.__vibrations = [];
  navigator.vibrate = ms => { window.__vibrations.push(ms as number); return true; };
  setInterval(() => dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: { x: 0, y: 9, z: window.__tilt } })), 16);
  const body: Record<number, [number, number]> = {
    0: [.5, .24], 7: [.54, .24], 8: [.46, .24], 11: [.543, .36], 12: [.457, .36], 13: [.58, .46], 14: [.42, .47], 15: [.56, .35], 16: [.44, .58],
    23: [.53, .58], 24: [.47, .58], 25: [.54, .75], 26: [.46, .75], 27: [.543, .9], 28: [.457, .9]
  };
  addEventListener('load', () => {
    const d = window.__game.detector;
    d.load = async () => undefined;
    Object.defineProperty(d, 'ready', { get: () => true });
    d.detect = () => (window.__nobody ? [] : [Array.from({ length: 33 }, (_, i) => (body[i] ? { x: body[i][0], y: body[i][1], visibility: 1 } : { x: 0, y: 0, visibility: 0 }))]);
  });
}

export class Phone {
  readonly errors: string[] = [];
  constructor(readonly page: Page) { page.on('pageerror', e => this.errors.push(e.message)); }

  async open(query = ''): Promise<void> { await this.page.goto(`./?debug${LIVE ? '' : '&red=local'}${query}`); }
  /** Point the phone at the floor, or at the other player. */
  async tilt(to: 'floor' | 'front'): Promise<void> { await this.page.evaluate(z => { window.__tilt = z; }, to === 'floor' ? 9.6 : 1); }
  async someoneInView(yes: boolean): Promise<void> { await this.page.evaluate(v => { window.__nobody = !v; }, yes); }
  async shoot(): Promise<void> {
    await this.page.evaluate(() => document.querySelector('#fire')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  }
  async waitForGo(): Promise<void> { await this.page.waitForFunction(() => document.querySelector('#bigTxt')!.textContent === '¡YA!', null, { polling: 5 }); }
  vibrations(): Promise<number[]> { return this.page.evaluate(() => window.__vibrations); }
  get banner() { return this.page.locator('#banner'); }
  get replay() { return this.page.locator('#replay'); }
  /** Run something against the app's own objects. */
  game<T>(f: (game: any) => T): Promise<T> { return this.page.evaluate(`(${f})(window.__game)`) as Promise<T>; }
}

/** Two phones: tabs of one browser (they share the local room), or separate browsers when rooms go over Supabase. */
export async function twoPhones(browser: Browser): Promise<[Phone, Phone]> {
  const open = async () => {
    const c = await browser.newContext({ viewport: { width: 844, height: 390 } });
    await c.addInitScript(simulate);
    return c;
  };
  const first = await open(), second = LIVE ? await open() : first;
  return [new Phone(await first.newPage()), new Phone(await second.newPage())];
}

/** `host` creates a room; returns its code. */
export async function createRoom(host: Phone, name = 'Facu'): Promise<string> {
  await host.open();
  await host.page.fill('#nick', name);
  await host.page.click('#bCreate');
  await expect(host.page.locator('#lobby')).toBeVisible();
  return (await host.page.locator('#lobbyCode').innerText()).toLowerCase();
}
/** Both in the arena, ready for the host to pick a mode. */
export async function bothInArena(host: Phone, guest: Phone): Promise<void> {
  const code = await createRoom(host);
  await guest.open();
  await guest.page.fill('#nick', 'Sofi');
  await guest.page.fill('#code', code);
  await guest.page.click('#bJoin');
  await expect(guest.page.locator('#game')).toBeVisible();
  await expect(host.page.locator('#lobbyPeople')).toContainText('Sofi · en la arena');
  await host.page.click('#bArena');
  await expect(host.page.locator('#info')).toContainText('con Sofi');
}
/** The host starts Vidas. Hits only count once each phone has seen the other enter the game (~0.1 s). */
export async function startLives(host: Phone, guest: Phone): Promise<void> {
  await host.page.click('#bPvp');
  await expect(guest.page.locator('#info')).toHaveText('Vos 5 · Facu 5');
  for (const p of [host, guest]) await expect.poll(() => p.game(g => g.session.opp()?.state.g === g.mode.id)).toBe(true);
}
/** From "point at the floor" to both phones raised right after "¡ya!". */
export async function drawBoth(a: Phone, b: Phone): Promise<void> {
  await Promise.all([a.tilt('floor'), b.tilt('floor')]);
  await Promise.all([a.waitForGo(), b.waitForGo()]);
  await Promise.all([a.tilt('front'), b.tilt('front')]);
  await a.page.waitForTimeout(150); // the sensor is smoothed: give it time to notice
}
