// Load TypeScript modules from src/ in Node scripts through Vite's SSR loader
// (Vite is already a dependency; no extra TS runtime needed).
import { createServer } from 'vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export async function withTs(paths, fn) {
  const server = await createServer({
    root, configFile: false, logLevel: 'error', appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const mods = [];
    for (const p of paths) mods.push(await server.ssrLoadModule(p));
    return await fn(...mods);
  } finally {
    await server.close();
  }
}
