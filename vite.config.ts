import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// E2E tests and headless scripts run over plain http on localhost (a secure
// context), so the self-signed certificate is only used for LAN/phone testing.
const plainHttp = process.env.ARBOMB_HTTP === '1';

export default defineConfig({
  base: './',
  plugins: plainHttp ? [] : [basicSsl()],
  server: { port: 5173 },
  // Pre-bundle everything up front so the dev server never reloads mid-session (and mid-test).
  optimizeDeps: {
    include: [
      'three',
      'three/examples/jsm/geometries/RoundedBoxGeometry.js',
      'three/examples/jsm/controls/OrbitControls.js',
      'three/examples/jsm/loaders/GLTFLoader.js',
      'three/addons/renderers/CSS3DRenderer.js',
    ],
  },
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
