import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// E2E tests and headless scripts run over plain http on localhost (a secure
// context), so the self-signed certificate is only used for LAN/phone testing.
const plainHttp = process.env.ARBOMB_HTTP === '1';

export default defineConfig({
  base: './',
  plugins: plainHttp ? [] : [basicSsl()],
  server: { port: 5173 },
  preview: { port: 4173 },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      input: { main: 'index.html', manual: 'manual.html', print: 'print.html' },
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    testTimeout: 60000,
  },
});
