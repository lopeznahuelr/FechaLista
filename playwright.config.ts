import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:5174';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // En Windows, lanzar un navegador por cada test en paralelo agota los recursos.
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    // `--mode test` carga `.env.test` y fuerza datos locales, así el e2e no
    // depende de que exista un `.env` con credenciales de Supabase.
    command: 'npm run dev -- --port 5174 --strictPort --mode test',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
