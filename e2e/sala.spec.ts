import { expect, test } from '@playwright/test';
import jsQR from 'jsqr';
import { bothInArena, createRoom, drawBoth, startLives, twoPhones, type Phone } from './phone';

/** The link inside the QR, read from the pixels on screen like a camera would. */
async function scan(host: Phone): Promise<string> {
  const png = (await host.page.locator('#qr').screenshot()).toString('base64');
  const { data, w, h } = await host.page.evaluate(async src => {
    const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
    return { data: [...g.getImageData(0, 0, c.width, c.height).data], w: c.width, h: c.height };
  }, png);
  return jsQR(new Uint8ClampedArray(data), w, h)?.data ?? '';
}

test('del QR al duelo: invitación, tutorial, duelo y volver a entrar', async ({ browser }) => {
  const [host, guest] = await twoPhones(browser);
  const code = await createRoom(host);
  await host.page.locator('#teach').evaluate((t: HTMLInputElement) => { if (!t.checked) t.click(); });
  await host.page.evaluate(() => localStorage.removeItem('dl-nick')); // tabs share it, and a new guest has no name
  const link = await scan(host);
  expect(link).toContain(`sala=${code}&de=Facu`);

  await guest.page.setViewportSize({ width: 390, height: 760 });
  await guest.page.goto(`${link}&debug`);
  await expect(guest.page.locator('#inviteTitle')).toHaveText('Facu te desafía');
  await guest.someoneInView(false);
  await guest.page.click('#bAccept');

  const lesson = guest.page.locator('#lessonTitle');
  await expect(lesson).toHaveText('Buscá a Facu');
  await host.page.click('#bArena');
  await expect(host.page.locator('#info')).toContainText('está en el tutorial · paso 2 de 3');
  await host.page.click('#bDuel');
  await expect(host.banner).toContainText('está aprendiendo');
  await guest.someoneInView(true);
  await expect(lesson).toHaveText('¡Ahí! Tocá la pantalla');
  await guest.shoot();
  await expect(lesson).toHaveText('¡Le diste! Ahora apuntá al piso');
  await guest.tilt('floor');
  await expect(guest.banner).toContainText('¡Ya estás adentro!');
  await guest.tilt('front');

  await expect(host.page.locator('#info')).toContainText('con Invitado');
  await host.page.click('#bDuel');
  await expect(guest.banner).toContainText('Apuntá al piso');
  await drawBoth(host, guest);
  await guest.shoot();
  await host.page.waitForTimeout(150);
  await host.shoot();
  await expect(guest.banner).toContainText('¡Ganaste!');
  await expect(host.banner).toContainText('Perdiste');
  // the frame that decided it is only for the winner
  await expect(guest.replay).toBeVisible();
  await expect(host.replay).toBeHidden();

  await guest.page.click('#bExit');
  await expect(guest.page.locator('#invite')).toBeVisible();
  await guest.page.click('#bAccept');
  await expect(guest.page.locator('#info')).toContainText('con Facu');
  await expect(guest.page.locator('#lesson')).toBeHidden(); // the tutorial runs once
  await guest.page.click('#bExit');
  await guest.page.click('#bInviteMenu');
  await expect(guest.page.locator('#menu')).toBeVisible();
  expect(guest.page.url()).not.toContain('sala=');
  await expect.poll(() => host.game(g => g.session.room.peers().length)).toBe(0);
  expect([...host.errors, ...guest.errors]).toEqual([]);
});

test('Vidas: los disparos bajan vidas en los dos celus hasta que uno gana', async ({ browser }) => {
  const [host, guest] = await twoPhones(browser);
  await bothInArena(host, guest);
  await startLives(host, guest);
  await host.shoot();
  await expect(guest.page.locator('#info')).toHaveText('Vos 4 · Facu 5');
  await guest.shoot();
  await expect(host.page.locator('#info')).toHaveText('Vos 4 · Sofi 4');
  for (let i = 0; i < 4; i++) { await host.shoot(); await host.page.waitForTimeout(150); }
  await expect(host.banner).toContainText('¡Ganaste!');
  await expect(guest.banner).toContainText('Perdiste');
  await expect(host.replay).toBeVisible();
  await expect(guest.replay).toBeHidden();
  expect([...host.errors, ...guest.errors]).toEqual([]);
});
