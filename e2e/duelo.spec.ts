import { expect, test } from '@playwright/test';
import { bothInArena, twoPhones } from './phone';

test('la cuenta arranca con los dos apuntando al piso, vibra, y levantar antes es falta', async ({ browser }) => {
  const [host, guest] = await twoPhones(browser);
  await bothInArena(host, guest);
  await host.page.click('#bDuel');
  await expect(host.banner).toContainText('Apuntá al piso');
  await host.tilt('floor');
  await expect(host.banner).toContainText('Esperando a Sofi');
  await expect(guest.banner).toContainText('Facu ya está listo');
  await guest.tilt('floor');
  await host.waitForGo();
  expect(await host.vibrations()).toEqual([90, 90, 90, 450]);
  await host.tilt('front');
  await host.page.waitForTimeout(150);
  await host.shoot();
  await expect(host.banner).toContainText('Esperando al otro jugador');

  // the guest never shot: wait for the round to end and play another, where they raise too early
  await expect(host.banner).toContainText('¡Ganaste!', { timeout: 15_000 });
  await host.page.click('#bAgain');
  await expect(host.replay).toBeHidden();
  await host.tilt('floor');
  await expect(guest.page.locator('#bigTxt')).toHaveText('2');
  await guest.tilt('front');
  await expect(guest.banner).toContainText('Falta');
  await host.waitForGo();
  await host.tilt('front');
  await host.page.waitForTimeout(150);
  await host.shoot();
  await expect(host.banner).toContainText('Sofi hizo falta');
  expect([...host.errors, ...guest.errors]).toEqual([]);
});
