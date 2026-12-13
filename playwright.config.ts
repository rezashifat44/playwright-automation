import { defineConfig, devices } from '@playwright/test';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
/* Spec files run in this order, the Agent journey from the assignment. A new spec file must be added here, or it will not run. */
const order = ['signup', 'agentActivation', 'systemDeposit', 'agentTransaction', 'passwordReset', 'selfStatement'];

/* "--grep @smoke" in the command runs only the tests tagged @smoke. Without it, all tests run. */
const isSmokeRun = process.argv.some(arg => arg.includes('@smoke'));

export default defineConfig({
  testDir: './tests',
  /* --grep alone skips the projects others depend on, so the filter is repeated here. */
  grep: isSmokeRun ? /@smoke/ : undefined,
  /* Run tests in files in parallel */
  fullyParallel: false,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* One test at a time, because the tests share accounts and the OTP mailbox. */
  workers: 1,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: 'https://dmoneyportal.roadtocareer.net',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
    headless:false,

    /* For recording a video: remove the two slashes below to wait 700 ms after every action. Keep them for a normal run. */
    //launchOptions: { slowMo: 600 },
  },
  

  /* One project per spec file. Each depends on the one before it, so it starts only after that one passes. */
  projects: order.map((name, index) => ({
    name,
    testMatch: `**/${name}.spec.ts`,
    use: { ...devices['Desktop Chrome'] },
    dependencies: index > 0 ? [order[index - 1]] : [],
  })),

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
