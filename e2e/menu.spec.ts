import { expect, test } from '@playwright/test';
import { twoPhones } from './phone';

test('mute: frena el audio, no acumula sonidos y queda guardado', async ({ browser }) => {
  const [phone] = await twoPhones(browser);
  await phone.page.addInitScript(() => {
    const w = window as any, Real = window.AudioContext;
    w.__engines = []; w.__sounds = 0;
    window.AudioContext = class extends Real {
      constructor() { super(); w.__engines.push(this); }
      createOscillator() { w.__sounds++; return super.createOscillator(); }
    };
  });
  const audio = () => phone.page.evaluate(() => { const w = window as any; return { engines: w.__engines.map((e: AudioContext) => e.state), sounds: w.__sounds }; });
  const mute = phone.page.locator('.bar .mute');
  await phone.open();
  await phone.page.click('#bPractice');
  await expect(mute).toBeVisible();
  await expect.poll(audio).toEqual({ engines: ['running'], sounds: 0 });
  await mute.click();
  await expect.poll(audio).toEqual({ engines: ['suspended'], sounds: 0 });
  await phone.shoot();
  expect((await audio()).sounds).toBe(0);

  await phone.page.reload();
  await expect(phone.page.locator('.poster .mute')).toHaveAttribute('aria-pressed', 'true');
  await phone.page.click('#bPractice');
  await expect(mute).toBeVisible();
  await phone.shoot();
  expect(await audio()).toEqual({ engines: [], sounds: 0 });
  await mute.click();
  await expect.poll(async () => (await audio()).engines).toEqual(['running']);
  expect(phone.errors).toEqual([]);
});

test('skins: la elegida se ve en el menú, pasa al juego y queda guardada', async ({ browser }) => {
  const [phone] = await twoPhones(browser);
  await phone.open();
  const name = phone.page.locator('#skinName');
  await expect(name).toHaveText('Plasma');
  await phone.page.click('#skins input[value=hielo] + span');
  await expect(name).toHaveText('Hielo');
  await phone.page.reload();
  await expect(name).toHaveText('Hielo');
  await phone.page.click('#bPractice');
  await expect(phone.page.locator('#game')).toBeVisible();
  expect(await phone.game(g => g.overlay.blaster.skin.id)).toBe('hielo');
  expect(phone.errors).toEqual([]);
});
