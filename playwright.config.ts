import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e-out/test-results',
  reporter: [
    ['html', { outputFolder: 'e2e-out/playwright-report' }],
    ['./e2e/reporters/story-counts.ts'],
  ],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // A test that fails and then passes on a retry ("flaky") fails the whole
  // run; the retries still run, so the report shows whether a failure
  // repeats (react-clean-example, plan 2, Decision 11; WFND.D2.DV.J2.A5).
  // https://playwright.dev/docs/api/class-testconfig#test-config-fail-on-flaky-tests
  failOnFlakyTests: true,
  use: {
    // Vite's port since react-clean-example's plan 2, Step 7 (Decision 22).
    baseURL: 'http://localhost:5173',
    // A trace of a test's first failure, kept: upstream's 'on-first-retry'
    // recorded only the retry, so a flaky test's failure left nothing to
    // read (react-clean-example, plan 2, Step 7). Traces land in
    // e2e-out/test-results/; open one with `playwright show-trace`.
    // https://playwright.dev/docs/api/class-testoptions#test-options-trace
    trace: 'retain-on-first-failure',
    locale: 'en-US',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm start',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
