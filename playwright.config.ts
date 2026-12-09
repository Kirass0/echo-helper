import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

// Runs against the built output, served by `vite preview` under the Pages base path. The server builds first, so a
// run never tests a stale `dist`; a server already running is reused as it is.
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  // No retries: a flaky test fails the gate (spec §16).
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/echo-helper/`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/echo-helper/`,
    reuseExistingServer: !process.env.CI,
  },
});
