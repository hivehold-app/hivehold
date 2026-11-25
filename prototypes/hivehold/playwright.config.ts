import { defineConfig, devices } from '@playwright/test'

// End-to-end runs against the production build, served by `vite preview`.
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000, // chapter 2's reminder can take up to 20 s to drop
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:4173',
    viewport: { width: 1280, height: 900 },
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    timeout: 120_000,
    reuseExistingServer: false,
  },
})
