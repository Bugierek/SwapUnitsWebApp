import { defineConfig, devices } from '@playwright/test';

// The browser smoke test (e2e/): every page type in every language loads and hydrates without a
// console error, and the main interactions work.
//
//   npm run smoke                                 starts `next dev` on :3100 (React reports hydration
//                                                 mismatches only in development) and tests it
//   SMOKE_BASE_URL=https://unitswap.xyz npm run smoke   tests a deployed site instead
//
// The dev server builds into .next-smoke (NEXT_DIST_DIR), so a `next build` in .next and a
// `next start` serving it keep working alongside.
const external = process.env.SMOKE_BASE_URL;
const baseURL = external ?? 'http://localhost:3100';

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  // A page's first request in `next dev` compiles it, which can take a while.
  timeout: 180_000,
  expect: { timeout: 30_000 },
  fullyParallel: true,
  workers: 3,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: external
    ? undefined
    : {
        // A fresh build folder each run: a dev server's folder can be left corrupt by edits made
        // while it compiles.
        command: 'rm -rf .next-smoke && npx next dev -p 3100',
        env: { NEXT_DIST_DIR: '.next-smoke' },
        url: baseURL,
        reuseExistingServer: false,
        timeout: 180_000,
      },
});
