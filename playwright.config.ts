import { defineConfig } from '@playwright/test'

const baseURL = process.env.PLAY_URL || 'http://127.0.0.1:4173'
export default defineConfig({
  testDir: './tests',
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: process.env.PLAY_URL ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
  },
})
