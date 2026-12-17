// SPEC section 5: compile the 8 targets headless in Chrome and write public/targets/targets.mind.
import { chromium } from '@playwright/test';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { root } from './lib/load-ts.mjs';

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
].some((p) => existsSync(p));

const server = await createServer({ root, configFile: false, logLevel: 'error', server: { port: 5198, strictPort: false }, optimizeDeps: { noDiscovery: true, include: [] } });
await server.listen();
const url = `http://localhost:${server.config.server.port}/tools/compile-targets.html`;
const browser = await chromium.launch({
  channel: CHROME ? 'chrome' : undefined,
  headless: true,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
const started = Date.now();
try {
  const page = await browser.newPage();
  page.on('console', (m) => console.log('  [page]', m.text()));
  await page.goto(url);
  await page.waitForFunction(() => window.__compiled || window.__compileError, null, { timeout: 10 * 60_000, polling: 1000 });
  const err = await page.evaluate(() => window.__compileError);
  if (err) throw new Error(err);
  const b64 = await page.evaluate(() => window.__compiled);
  const out = join(root, 'public', 'targets', 'targets.mind');
  writeFileSync(out, Buffer.from(b64, 'base64'));
  console.log(`Wrote ${out} in ${((Date.now() - started) / 1000).toFixed(0)} s`);
} finally {
  await browser.close();
  await server.close();
}
