import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { fileURLToPath } from 'node:url';

// E2E tests and headless scripts run over plain http on localhost (a secure
// context), so the self-signed certificate is only used for LAN/phone testing.
const plainHttp = process.env.ARBOMB_HTTP === '1';

export default defineConfig({
  base: './',
  // ARBOMB_VITE_CACHE: separate dep cache per worktree when node_modules is shared through a junction.
  ...(process.env.ARBOMB_VITE_CACHE ? { cacheDir: process.env.ARBOMB_VITE_CACHE } : {}),
  plugins: plainHttp ? [] : [basicSsl()],
  server: { port: 5173 },
  // MindAR's compiler references node-fetch on a Node-only path; never used in the browser.
  resolve: { alias: { 'node-fetch': fileURLToPath(new URL('./scripts/lib/empty-module.js', import.meta.url)) } },
  // Pre-bundle everything up front so the dev server never reloads mid-session (and mid-test).
  optimizeDeps: {
    // Only scan the real pages; tools/compile-targets.html pulls MindAR's compiler, which references node-fetch.
    entries: ['index.html', 'manual.html', 'print.html'],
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
