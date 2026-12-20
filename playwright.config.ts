import { defineConfig } from '@playwright/test'

const baseURL = process.env.AFTERPLOW_URL || 'http://127.0.0.1:4173/'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  reporter: 'list',
  use: {
    baseURL,
    viewport: { width: 1440, height: 960 },
    channel: process.env.CI ? 'chrome' : undefined,
    screenshot: 'only-on-failure',
  },
  webServer: process.env.AFTERPLOW_URL ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
  },
})
