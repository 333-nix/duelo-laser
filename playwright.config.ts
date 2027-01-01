import { defineConfig } from '@playwright/test';

declare const process: { env: Record<string, string | undefined> };
/** Test a published site instead of the local code: E2E_URL=https://333-nix.github.io/duelo-laser/ npm run e2e */
const site = process.env.E2E_URL;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 2, // each test runs two phones, and the duel is about milliseconds
  timeout: 40_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    baseURL: site ?? 'http://localhost:5173/duelo-laser/',
    locale: 'es-AR',
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }
  },
  webServer: site ? undefined : { command: 'npm run dev', url: 'http://localhost:5173/duelo-laser/', reuseExistingServer: true }
});
