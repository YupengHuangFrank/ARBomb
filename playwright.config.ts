import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const chromePaths = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
];
const hasChrome = chromePaths.some((p) => existsSync(p));
const channel = hasChrome ? 'chrome' : undefined;
const PORT = Number(process.env.PW_PORT) || 5199; // PW_PORT lets parallel worktrees run e2e at once
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const fake = (file: string) => [
  ...gl,
  '--use-fake-ui-for-media-stream',
  '--use-fake-device-for-media-stream',
  `--use-file-for-fake-video-capture=${resolve('tests/fixtures', file)}`,
];

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}/`, channel, viewport: { width: 420, height: 860 } },
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    env: { ARBOMB_HTTP: '1' },
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    { name: 'sim', testMatch: /sim\.spec\.ts/, use: { launchOptions: { args: gl } } },
    { name: 'print', testMatch: /print\.spec\.ts/, use: { headless: true } },
    {
      name: 'track-plate',
      testMatch: /track-plate\.spec\.ts/,
      use: { permissions: ['camera'], launchOptions: { args: fake('fake-plate-a.y4m') } },
    },
    {
      name: 'track-card',
      testMatch: /track-card\.spec\.ts/,
      use: { permissions: ['camera'], launchOptions: { args: fake('fake-card-fuse.y4m') } },
    },
  ],
});
