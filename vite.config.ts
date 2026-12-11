import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), legacy()],
  server: {
    watch: {
      // Gradle y Capacitor escriben dentro de android/ y release/.
      // Sin esto, Vite recarga la app en cada build del APK.
      ignored: ['**/android/**', '**/release/**', '**/dist/**', '**/test-results/**', '**/playwright-report/**'],
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    // Playwright e2e specs live in e2e/.
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
