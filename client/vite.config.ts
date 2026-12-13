import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    // Bind to IPv4 loopback so http://127.0.0.1:5173 works as well as
    // http://localhost:5173, without exposing the dev server to the LAN.
    host: '127.0.0.1',
    port: 5173,
    // Fail loudly instead of silently moving to another port and leaving
    // the documented http://localhost:5173 URL refusing connections.
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    restoreMocks: true,
    // Full-app interaction tests type into controlled editors and debounce
    // autosave; allow enough headroom on slower CI machines.
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
