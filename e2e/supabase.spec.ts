import { expect, test } from '@playwright/test';
import { bothInArena, LIVE, startLives, twoPhones } from './phone';

// The free plan closes the channel of a phone that calls track() more than 5 times in 30 s.
test('si Supabase corta la sala en medio de Vidas, se reconecta y la partida sigue', async ({ browser }) => {
  test.skip(!LIVE, 'necesita E2E_SUPABASE=1');
  const [host, guest] = await twoPhones(browser);
  await bothInArena(host, guest);
  await startLives(host, guest);
  await host.shoot();
  await expect(guest.page.locator('#info')).toHaveText('Vos 4 · Facu 5');
  await host.game(g => { const r = g.session.room; r.cut = r.ch; for (let i = 0; i < 8; i++) r.ch.track({ n: 'Facu', host: true }); });
  await expect.poll(() => host.game(g => g.session.room.ch !== g.session.room.cut && g.session.room.ch?.state), { timeout: 15_000 }).toBe('joined');
  for (const p of [host, guest]) await expect.poll(() => p.game(g => !!g.session.opp()), { timeout: 15_000 }).toBe(true);
  await host.shoot();
  await expect(guest.page.locator('#info')).toHaveText('Vos 3 · Facu 5');
  await expect(host.page.locator('#info')).toHaveText('Vos 5 · Sofi 3');
});
