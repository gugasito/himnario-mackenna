import { defineConfig, devices } from '@playwright/test';

const output = process.env.MOTION_OUTPUT ?? 'artifacts/motion';
export default defineConfig({
  testDir: './tests/motion',
  testMatch: '**/*.pw.mjs',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  reporter: [['list'], ['html', { outputFolder: `${output}/report`, open: 'never' }], ['json', { outputFile: `${output}/results.json` }]],
  outputDir: `${output}/evidence`,
  use: {
    baseURL: 'http://127.0.0.1:4200',
    colorScheme: 'light',
    reducedMotion: 'no-preference',
    screenshot: 'only-on-failure',
    video: 'on',
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'android-browser', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 800 } } },
    { name: 'ios-browser', use: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } } }
  ],
  webServer: {
    command: 'npm start',
    url: 'http://127.0.0.1:4200',
    reuseExistingServer: !process.env.CI,
    timeout: 90_000
  }
});
