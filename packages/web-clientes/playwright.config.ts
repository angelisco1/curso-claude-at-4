import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/.artifacts',
  reporter: [['list']],
  workers: 1,
  timeout: 120_000,
  use: {
    baseURL: 'http://localhost:4202',
    viewport: { width: 1280, height: 720 },
    video: { mode: 'on', size: { width: 1280, height: 720 } }
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } }],
  webServer: [
    {
      command: 'npm run seed -w @resttek/api && npm run dev -w @resttek/api',
      cwd: '../..',
      url: 'http://localhost:3000/health',
      reuseExistingServer: true,
      timeout: 60_000
    },
    {
      command: 'npm run start -w @resttek/web-clientes',
      cwd: '../..',
      url: 'http://localhost:4202',
      reuseExistingServer: true,
      timeout: 120_000
    }
  ]
})
