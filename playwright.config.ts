import { defineConfig, devices } from '@playwright/test';

const CI = Boolean(process.env.CI);
const url = 'http://localhost:4175';

// Runs against the production build with the production Content-Security-Policy. `pnpm build` first
export default defineConfig({
  testDir: 'tests',
  outputDir: 'node_modules/.tmp/test-results',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  // Two models in a row take over 30 seconds when WebGL runs in software
  timeout: CI ? 90_000 : 30_000,
  reporter: CI ? [['github'], ['html', { open: 'never', outputFolder: 'test-report' }]] : 'list',
  use: {
    baseURL: url,
    trace: 'retain-on-failure',
    launchOptions: {
      // Most visitors on Windows and Linux have scrollbars that take up room
      ignoreDefaultArgs: ['--hide-scrollbars'],
      // Headless Chromium leaves the GPU alone unless asked. GitHub's machines have none, so WebGL is
      // drawn in software there
      args:
        process.platform === 'darwin'
          ? ['--enable-gpu', '--use-angle=metal']
          : ['--enable-unsafe-swiftshader'],
    },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'phone', testMatch: '**/pages.spec.ts', use: devices['Pixel 7'] },
  ],
  webServer: {
    command: 'pnpm exec vp preview --port 4175 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
