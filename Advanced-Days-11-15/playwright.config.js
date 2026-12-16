import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:5812',
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined },
  },
  webServer: {
    command: 'node server.js',
    url: 'http://127.0.0.1:5812',
    env: {
      PORT: '5812',
      DATABASE_PATH: ':memory:',
      TICKET_ACCOUNTS: JSON.stringify({ testing: 'test-only-playwright-account' }),
    },
  },
})
